# Book_App

Track your books in libraries and shelves. Built with [Expo](https://docs.expo.dev/).

```bash
npm install
cp .env.example .env     # then fill in the values of the Supabase project
npx expo run:android   # build and install the app, needed again after native packages change
npx expo start         # start the dev server for an installed build
npm test               # unit tests, next to the code they test
```

Accounts, libraries, reading days and the catalogue of works and editions are in [Supabase](https://supabase.com/docs). Every change of the database is a file in `supabase/migrations/`.

The book search adds what the database doesn't have yet from the [German National Library](https://www.dnb.de/EN/sru) and [Open Library](https://openlibrary.org/developers/api). Each source is a file in `src/backend/sources/`.
