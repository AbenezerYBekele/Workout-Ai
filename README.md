# Workout Ai: AI Fitness & Nutrition Coach

[![CI](https://github.com/AbenezerYBekele/Workout-Ai/actions/workflows/ci.yml/badge.svg)](https://github.com/AbenezerYBekele/Workout-Ai/actions/workflows/ci.yml)

A cross-platform mobile app (iOS, Android, web) built with **React Native / Expo**, **Firebase** and **Google Gemini**. After a short onboarding it generates a personalized weekly workout plan and a daily meal plan with a grocery list, tracks weight and progress photos over time, and includes "Coach Max", an AI chat coach that remembers the conversation.

<p align="center">
  <img width="260" alt="Profile screen" src="https://github.com/user-attachments/assets/a2aed9d1-c813-465d-995a-b6026fc05d20" />
  <img width="260" alt="Home screen" src="https://github.com/user-attachments/assets/7a2bd968-d37e-4c52-a2a2-dd6c484aa7fe" />
</p>
<p align="center">
  <img width="260" alt="Progress screen" src="https://github.com/user-attachments/assets/b2c65d58-846e-48c6-8f1a-cc39f18356d9" />
  <img width="260" alt="Workout screen" src="https://github.com/user-attachments/assets/f2b7da64-d02b-4b3e-922c-ee4b39694159" />
</p>

## Features

| Area | What it does |
| --- | --- |
| **Auth & onboarding** | Email/password, guest (anonymous) and optional Google sign-in. A 3-step onboarding collects body metrics (imperial input, also stored as metric), goal, fitness level, diet and equipment. |
| **AI workout plans** | Weekly plan for the user's training days and equipment, with sets, reps, rest, form cues and an easier alternative per exercise. Built-in rest timer; completion is saved per exercise. |
| **AI meal plans** | Daily calorie and macro targets, meals with recipes, and a de-duplicated grocery checklist. |
| **Progress tracking** | Weight log with a trend chart and optional progress photos stored in Cloud Storage. |
| **AI coach** | Chat with conversation memory (last 12 messages), scoped to fitness topics. |

## Architecture

```mermaid
flowchart LR
  subgraph App["Expo app (React Native)"]
    Router["Expo Router<br/>route guard (_layout.jsx)"]
    Screens["Screens<br/>(tabs)/workout, nutrition, progress, coach"]
    Store["Zustand<br/>profile cache"]
    AI["services/aiService.js"]
    Parse["ai/schemas · ai/prompts · ai/parse"]
  end

  Auth[(Firebase Auth)]
  FS[(Cloud Firestore)]
  ST[(Cloud Storage)]
  Logic["Firebase AI Logic proxy"]
  Gemini["Gemini API"]

  Router --> Auth
  Router -->|load profile once per user| FS
  Router --> Store
  Screens --> AI --> Parse
  AI -->|structured-output request| Logic --> Gemini
  AI -->|save validated plan| FS
  Screens --> ST
```

**How an AI plan is generated**

1. `prompts.js` builds the prompt from the user's profile. Profile values are sanitized (newlines, quotes and braces stripped; length capped) and numbers clamped to sane ranges.
2. The request goes through **Firebase AI Logic** with `responseMimeType: "application/json"` and a `responseSchema` (`schemas.js`), so Gemini is constrained to return JSON of the expected shape. The Gemini API key lives on Firebase's proxy, not in the app bundle.
3. `parse.js` validates the response before the UI sees it. A schema guarantees structure but not sensible values (it can't reject `sets: 0`, empty plans or bad numbers), so invalid output raises an `AIResponseError` and the user gets a retry message instead of a broken screen.
4. The validated plan is saved to `users/{uid}/workouts/current_plan` (or `meals/current_plan`), so it survives app restarts.

**Coach chat.** The user's messages are sent as real chat turns (`startChat({ history })`) with the coach persona in a `systemInstruction`, rather than being pasted into one prompt string. This keeps the conversation in context and makes prompt injection harder.

**Routing.** The root layout loads the Firestore profile **once per signed-in user** and caches it in Zustand. A separate effect redirects between `/login`, `/onboarding` and `/(tabs)` based on auth and `onboardingCompleted`, so switching tabs never re-reads Firestore.

## Security

- **Firestore rules** (`firestore.rules`): every document lives under `users/{uid}` and only that user can read or write it. Progress logs are append-only and their weight is validated. Everything else is denied.
- **Storage rules** (`storage.rules`): progress photos are private to their owner, images only, under 5 MB.
- **No AI key in the client.** Gemini is reached through Firebase AI Logic.
- Firebase web config values identify the project and are not secrets. They are still kept out of git (`.env` is ignored; see `.env.example`).

## Tech stack

| Layer | Technology |
| --- | --- |
| App | React Native 0.81, Expo SDK 54, React 19 |
| Navigation | Expo Router (file-based, typed routes) |
| State | Zustand |
| Backend | Firebase Auth, Cloud Firestore, Cloud Storage |
| AI | Gemini (`gemini-3.1-flash-lite`) via Firebase AI Logic |
| Charts / icons | react-native-chart-kit, lucide-react-native |
| Quality | Jest (`jest-expo`), ESLint (`eslint-config-expo`), GitHub Actions |

## Project structure

```
src/
  app/                 Expo Router screens (_layout.jsx = auth/onboarding guard)
    (tabs)/            Home, Workout, Nutrition, Progress, Coach
  services/
    firebase.js        Firebase app, auth persistence, Firestore, Storage, AI
    aiService.js       Plan generation + persistence, coach chat
    ai/                schemas.js, prompts.js, parse.js (+ __tests__)
  utils/units.js       Imperial ↔ metric conversion (+ __tests__)
  context/             AuthContext (onAuthStateChanged)
  store/               Zustand profile store
  styles/              Per-screen StyleSheets
firestore.rules, storage.rules
```

## Getting started

Prerequisites: Node 20+ and a Firebase project with Authentication (Email/Password and Anonymous), Firestore, Storage and **AI Logic** (Gemini Developer API) enabled.

```bash
npm install
cp .env.example .env   # fill in your Firebase web app config
npm start              # then press a / i / w, or scan the QR code
```

Deploy the security rules:

```bash
firebase deploy --only firestore:rules,storage
```

Google sign-in is optional: set the `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID` values in `.env` and the button appears.

## Testing

```bash
npm test        # unit tests: AI response validation, prompt building, chat history, unit conversion
npm run lint
```

CI runs lint, tests with coverage, and an Android bundle on every push and pull request.

## Trade-offs and next steps

- **Client-side AI calls vs. Cloud Functions.** Firebase AI Logic keeps the key off-device and needs no backend to deploy. The trade-off is that per-user rate limiting and server-side validation would need a Cloud Function. Next step: enable **App Check** so only the genuine app can call the AI endpoint.
- **TypeScript.** Screens are JavaScript today. Migrating `services/` and `store/` first would give the most type safety for the effort.
- **Component tests.** Add React Native Testing Library tests for onboarding validation and the workout completion toggle.
- **Offline support.** Enable Firestore offline persistence so plans load without a network connection.
