# Babylog

Babylog gives caregivers one shared diary on phones, tablets, and computers.
Check the last feed, start a sleep timer, or leave a note for the next caregiver.

| Time log | Start a feed | Weekly view |
| :---: | :---: | :---: |
| ![Daily checks and the latest note, nappy change, and feed](docs/screenshots/diary.png) | ![The feeding form with the right breast selected and the start time set to 17:40](docs/screenshots/feeding.png) | ![The dashboard in dark mode with weekly totals and a daily timeline](docs/screenshots/week.png) |

All screenshots use synthetic records.

## What you can track

- Record feeds, sleep, nappy changes, baths, notes, and custom activities.
- Track the breast side and duration of each feed.
- Set daily tasks and see gaps of two days or more since the last check.
- Keep a draft while you edit another entry. Undo the last manual edit.
- Export the diary as JSON.

## Compare days

The dashboard lines up each day on the same 24-hour scale.
In this example, the purple bars show sleep. The pink marks show feeds.
Select a day to inspect its entries or edit a record.

![Seven days of sleep, feeds, nappy changes, and baths with totals beside each day](docs/screenshots/dashboard.png)

Babylog uses one household login. Each device gets its own session.
Dates and times use the Europe/Berlin time zone.

## Run locally

The client uses React, TypeScript, and Vite. The server uses Bun, Express, and Postgres.
Install Node.js 24, Bun, and Postgres.

```sh
npm ci
cp .env.example .env
```

Set `DEV_DATABASE_URL`, `AUTH_USERNAME`, and `AUTH_PASSWORD` in `.env`.
Use a development database with synthetic records. Choose a password with 12 to 128 characters.

Start the API.

```sh
npm run dev
```

Start Vite in another terminal.

```sh
npm run dev:ui
```

Open the local URL that Vite prints. Vite sends API requests to `http://127.0.0.1:3005`.
The development command loads `.env`. Tests and production do not.

## Optional Assistant

You can enter records manually without an API key.
Assistant sends your instructions and relevant diary records to the selected provider.
Review and confirm each proposed change before Babylog saves it.

Set `DEEPSEEK_API_KEY` for direct text chat. `DEEPSEEK_MODEL` defaults to `deepseek-flash`.
For OpenRouter, leave the DeepSeek key blank and set `OPENROUTER_API_KEY`.
Use `OPENROUTER_MODEL` for chat and `OPENROUTER_STT_MODEL` for recording. A blank transcription model disables recording.
See [.env.example](.env.example) for defaults.

The server keeps both keys private. DeepSeek takes priority when both keys exist.
Babylog does not switch providers after a failed request.
Only OpenRouter mode sends recordings for transcription.

## Tests

Export `TEST_DATABASE_URL` for a separate Postgres database that permits schema creation.
Tests create and remove isolated schemas. They never fall back to `DATABASE_URL`.

```sh
npm test
npm run test:browser
python3 scripts/test-stt-benchmark.py
npm run build:compute
```

Browser tests cover Chrome and WebKit. They do not replace physical device checks.

## Documentation

- [Product scope](PRODUCT.md)
- [Interface behavior](docs/design.md)
- [Architecture](docs/architecture.md)
- [Prisma deployment](docs/prisma-deployment.md)
