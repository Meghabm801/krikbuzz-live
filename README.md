# Krikbuzz Live

Real-time full-stack cricket commentary and fan engagement app with live ball-by-ball updates, over predictions, a leaderboard, fan chat, and an "Ask the Match" Q&A endpoint.

## Live Demo
- App: https://krikbuzz-live-sv64.onrender.com/
- Repository: https://github.com/Meghabm801/krikbuzz-live

## Setup (Local)
1. Clone the repository:
   git clone https://github.com/Meghabm801/krikbuzz-live.git
   cd krikbuzz-live
2. Install server dependencies:
   cd server
   npm install
3. Start the server:
   node index.js
4. Open http://localhost:4000 in your browser.

## Environment Variables (.env.example)
No external secrets or API keys are required for the demo build.
PORT=4000

## Test Logins
- Admin: Log in using the configured Admin account in the app, or create any new fan account using the Signup form.

## Feature Status
- Live Ball-by-Ball Feed (WebSocket /ws): Working
- Over Predictions & Leaderboard: Working
- Fan Chat (REST + WebSocket broadcast): Working
- Ask the Match (/api/matches/:id/ask): Working
- Auth (Signup / Login): Working

Note: All data is stored in memory, so users, predictions, leaderboard points, and chat reset when the Render server restarts.

## AI Usage Log
- Used an AI coding assistant to debug route ordering (wss scope), implement the Fan Chat REST/WebSocket broadcast route, verify Git/Render deployment, and draft documentation.