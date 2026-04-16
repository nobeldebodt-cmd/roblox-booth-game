# Booth Proxy

Deze proxy haalt gamepasses op buiten Roblox, zodat je booth-script ze automatisch kan tonen.

## Published Game

Voor een published Roblox game moet deze proxy online staan op een publieke https URL.

Makkelijkste optie:

1. Zet deze map in een GitHub repo.
2. Maak een account op Render.
3. Maak een nieuwe Web Service vanaf je repo.
4. Render pakt automatisch `render.yaml`.
5. Na deploy krijg je een URL zoals:
   `https://roblox-booth-proxy.onrender.com`
6. Zet die URL in `BoothSystem.server.lua` bij `PROXY_BASE_URL`.
7. Kopieer de `SHARED_SECRET` uit Render en zet die ook in `BoothSystem.server.lua` bij `PROXY_SHARED_SECRET`.

## Lokaal testen

1. Open een terminal in deze map.
2. Run `npm install`
3. Zet een secret:
   Windows PowerShell:
   `$env:SHARED_SECRET="jouw-geheime-code"`
4. Start de server:
   `npm start`

## Endpoint

- `GET /health`
- `GET /api/gamepasses?username=SpelerNaam`

Headers:

- `x-booth-secret: jouw-geheime-code`

Voorbeeld response:

```json
{
  "userId": 123456789,
  "passes": [
    { "id": 11111111, "name": "Donate 5", "price": 5 },
    { "id": 22222222, "name": "Donate 10", "price": 10 }
  ]
}
```
