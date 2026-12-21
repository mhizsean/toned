# Toned

Private workout app. This repo is the Expo client. The API is the sibling `Toned-backend` repo.

## Prerequisites

- Node.js LTS and npm
- Xcode with an iOS Simulator, for the iOS development build
- Android Studio, only if you run Android
- The backend running locally, or the Railway URL in `.env`

This app uses a development build (`expo-dev-client`). Expo Go will not load it.

## App setup

```bash
cd Toned
npm install
```

`.env` is the only env file. Metro reads it at startup.

```env
EXPO_PUBLIC_API_URL_LOCAL=http://localhost:8000/api/v1
EXPO_PUBLIC_API_URL=https://toned-backend-production.up.railway.app/api/v1
EXPO_PUBLIC_API_USE_LOCAL=false
```

`EXPO_PUBLIC_API_USE_LOCAL=true` talks to the API on your machine. `false` talks to Railway. After changing `.env`, restart with a clean cache:

```bash
npx expo start -c
```

## Run the app

Terminal A, Metro:

```bash
npm start
```

Terminal B, install the native app the first time, and again after native dependency changes:

```bash
npx expo run:ios
```

Android:

```bash
npx expo run:android
```

`npm run ios` and `npm run android` do the same thing.

## Run the backend

From `Toned-backend`. Python 3.12 or newer.

```bash
cd Toned-backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Create `.env` in that repo. Required keys:

```env
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST/neondb?sslmode=require
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_JWT_SECRET=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

`DATABASE_URL` must use the `postgresql+psycopg://` scheme. Neon’s console string starts with `postgresql://`; change that prefix. Leave `AUTH_DEV_OTP` empty when this file is copied to Railway.

Then:

```bash
alembic upgrade head
python -m app.scripts.download_exercises_dataset
python -m app.scripts.seed_internal_exercises
python -m app.scripts.seed_curated_exercises
python -m app.scripts.seed_session_templates
uvicorn app.main:app --reload --port 8000
```

Health check: `GET http://localhost:8000/health` returns `{"status":"ok"}` when the database answers. API base: `http://localhost:8000/api/v1`.

Point the app at it with `EXPO_PUBLIC_API_USE_LOCAL=true`, then `npx expo start -c`.

## Tests

```bash
npm test
```

Maestro flows live in `.maestro/`. `npm run e2e:smoke` and `npm run e2e` target the iPhone 17 Pro simulator and expect Metro to be running.
