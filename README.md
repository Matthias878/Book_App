# Book_App

Track your books in libraries and shelves. Built with [Expo](https://docs.expo.dev/).

```bash
npm install
cp .env.example .env     # then fill in the values of the Supabase project
npx expo run:android   # build and install the app, needed again after native packages change
npx expo start         # start the dev server for an installed build
npm test               # unit tests, next to the code they test
```

## Standalone app

The profile `preview` in `eas.json` is the app for the phone. It runs without the dev server and loads updates over the internet.

```bash
npx eas-cli@latest login
npx eas-cli@latest env:push preview --path .env   # once, and again after .env changes
npm run build:preview    # build the APK, then open its link on the phone
npm run update:preview   # send the current code to the installed app
```

An update is loaded when the app starts and shows up at the next start. It only reaches APKs with the same native code, so build a new one after changes to native packages, `app.json` or the scripts in `package.json`.

## Data

Accounts, libraries, reading journals, reading days and the catalogue of works and editions are in [Supabase](https://supabase.com/docs). Every change of the database is a file in `supabase/migrations/`.

The book search adds what the database doesn't have yet from the [German National Library](https://www.dnb.de/EN/sru) and [Open Library](https://openlibrary.org/developers/api). Each source is a file in `src/backend/sources/`.
