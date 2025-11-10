# Audio Reminder Assistant

Transform quick text prompts into lifelike audio reminders powered by ElevenLabs voices and have them play automatically in the browser on schedule.

## ✨ What you get

- **Express backend** that wraps the ElevenLabs Text-to-Speech API and returns ready-to-play audio URLs.
- **Vite + React frontend** for creating, tracking, and previewing scheduled reminders.
- **In-browser scheduler** that keeps timers locally and automatically plays reminders when they’re due.
- **Voice presets** with friendly descriptions (Rachel, Elli, Charlotte) plus support for any custom ElevenLabs voice ID.

## 🏗 Architecture

```text
aiatl/
 ├── backend/        # Express server with ElevenLabs integration
 │   ├── src/server.js
 │   ├── .env.example
 │   └── package.json
 ├── frontend/       # Vite + React single-page app
 │   ├── src/App.tsx
 │   ├── src/components/
 │   └── package.json
 ├── README.md
 └── .gitignore
```

The browser never exposes your ElevenLabs key. The frontend talks to the backend, which calls ElevenLabs, base64-encodes the resulting MP3, and returns it as a data URL to be played by the web app.

## ✅ Prerequisites

- **Node.js 18+** (fetch API support is required for the backend)
- **npm 9+** (comes with recent Node releases)
- An **ElevenLabs API key** with access to Text-to-Speech. You can grab one from the [ElevenLabs dashboard](https://elevenlabs.io/).

## ⚙️ Setup

1. **Clone the repo (or unzip the workspace).**
2. **Configure environment variables for the backend.**

   ```bash
   cd backend
   cp .env.example .env
   ```

   Edit `.env` and provide your `ELEVENLABS_API_KEY`. You can also override the default voice or model if desired. Set `CORS_ORIGIN` to the URL(s) that should be allowed to hit the backend (defaults to the Vite dev server at `http://localhost:5173`).

3. **Install dependencies in both projects.**

   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

## 🧪 Running locally

Open two terminals so you can run the backend and frontend side by side.

### Backend (API)

```bash
cd backend
npm run dev
```

This launches the Express server on port `4000`. Health check: `GET http://localhost:4000/health` should return `{ "status": "ok" }`.

### Frontend (Vite dev server)

```bash
cd frontend
npm run dev
```

Vite serves the UI (default port `5173`). The dev server proxies any request that starts with `/api` to the backend, so the React app can call `POST /api/reminders/audio` without extra configuration.

Visit **http://localhost:5173** and start creating reminders. Keep the tab open for timers to fire; the browser plays audio right on schedule.

## 🏁 Production build commands

```bash
# Backend
cd backend
npm run start    # Runs the server without nodemon

# Frontend
cd frontend
npm run build    # Produces static assets in frontend/dist
npm run preview  # Optional: serve the production build locally
```

## 🔊 Working with voices

- The UI ships with three curated ElevenLabs voices. Pick the one you like, or paste a different voice ID directly into `backend/.env` to change the default.
- Advanced users can add more presets by editing the `VOICES` array near the top of `frontend/src/App.tsx`.
- For fine-grained voice tuning, the backend also honors optional `stability` and `similarityBoost` values if you decide to extend the UI.

## ⏱ Scheduling behavior

- Reminders are stored in the browser state. Closing the tab clears active timers.
- Previewing a reminder plays the audio immediately **without** cancelling its scheduled playback; once preview finishes, the reminder stays in the “Scheduled” state until it fires on time.
- Cancelling removes the reminder, clears any pending timer, and stops in-progress audio.

## 🧹 Quality gates executed

- `backend`: `npm install`, `npm run start` (smoke test)
- `frontend`: `npm install`, `npm run build`
- npm audit: resolved all reported vulnerabilities by upgrading to Vite 7.

## 🚀 Next steps & ideas

- Persist reminders to localStorage so they survive refreshes.
- Add push notifications or system alerts for background reminders.
- Support recurring reminders or quick-snooze actions after playback.
- Stream audio from the backend instead of base64 encoding for lower memory usage on long reminders.

Enjoy building with it! 🎧
