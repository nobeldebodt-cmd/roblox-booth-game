import express from "express";

const app = express();

const PORT = Number(process.env.PORT || 3000);
const SHARED_SECRET = process.env.SHARED_SECRET || "replace-me";
const MAX_PASSES = Number(process.env.MAX_PASSES || 6);

app.use(express.json());

function getSecret(req) {
	return req.header("x-booth-secret") || "";
}

async function fetchJson(url, options = {}) {
	const response = await fetch(url, options);

	if (!response.ok) {
		const bodyText = await response.text();
		throw new Error(`Request failed (${response.status}) for ${url}: ${bodyText}`);
	}

	return response.json();
}

async function resolveUserIdFromUsername(username) {
	const data = await fetchJson("https://users.roblox.com/v1/usernames/users", {
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({
			usernames: [username],
			excludeBannedUsers: false
		})
	});

	const firstUser = data?.data?.[0];
	return firstUser?.id || null;
}

async function getPublicUniverseIds(userId) {
	const data = await fetchJson(`https://games.roblox.com/v2/users/${userId}/games?accessFilter=Public&limit=50&sortOrder=Asc`);
	const universeIds = [];

	for (const gameInfo of data?.data || []) {
		if (gameInfo?.id) {
			universeIds.push(gameInfo.id);
		}
	}

	return universeIds;
}

async function getGamePassesForUniverse(universeId) {
	const data = await fetchJson(`https://games.roblox.com/v1/games/${universeId}/game-passes?limit=100&sortOrder=Asc`);
	return data?.data || [];
}

async function getPlayerGamePasses({ userId, username }) {
	let resolvedUserId = Number(userId) || 0;

	if (!resolvedUserId && username) {
		resolvedUserId = await resolveUserIdFromUsername(username);
	}

	if (!resolvedUserId) {
		throw new Error("Missing valid userId or username.");
	}

	const universeIds = await getPublicUniverseIds(resolvedUserId);
	const seenPassIds = new Set();
	const passes = [];

	for (const universeId of universeIds) {
		if (passes.length >= MAX_PASSES) {
			break;
		}

		const rawPasses = await getGamePassesForUniverse(universeId);
		for (const passInfo of rawPasses) {
			if (passes.length >= MAX_PASSES) {
				break;
			}

			const passId = Number(passInfo?.id);
			const price = Number(passInfo?.price ?? passInfo?.priceInRobux ?? 0);

			if (!passId || !price || price <= 0 || seenPassIds.has(passId)) {
				continue;
			}

			seenPassIds.add(passId);
			passes.push({
				id: passId,
				name: String(passInfo?.name || `Gamepass ${passId}`),
				price
			});
		}
	}

	passes.sort((a, b) => a.price - b.price);

	return {
		userId: resolvedUserId,
		passes
	};
}

app.get("/health", (_req, res) => {
	res.json({ ok: true });
});

app.get("/api/gamepasses", async (req, res) => {
	if (getSecret(req) !== SHARED_SECRET) {
		return res.status(401).json({ error: "Unauthorized" });
	}

	try {
		const username = typeof req.query.username === "string" ? req.query.username : "";
		const userId = typeof req.query.userId === "string" ? req.query.userId : "";

		const result = await getPlayerGamePasses({ username, userId });
		return res.json(result);
	} catch (error) {
		return res.status(500).json({
			error: error instanceof Error ? error.message : "Unknown error"
		});
	}
});

app.listen(PORT, () => {
	console.log(`Booth proxy listening on port ${PORT}`);
});
