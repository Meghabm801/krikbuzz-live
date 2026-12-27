# Architecture — Krikbuzz Live

## Overview
Krikbuzz Live is a monolithic Node.js + Express application serving both the static frontend (web/index.html) and the backend REST + WebSocket APIs (server/index.js).

Browser Client (web/index.html)
  <--> HTTP / REST      <--> Express Server (server/index.js)
  <--> WebSocket (/ws)  <--> In-Memory Store (Maps / Arrays)

## Data Model (In-Memory)
- Balls (balls Array): Sequence number (seq), matchId, runs, isWicket, over, commentary, timestamp.
- Users & Auth: In-memory user records and session/token helper (getAuthUser).
- Predictions & Leaderboard: Submitted over predictions mapped to user points for leaderboard sorting.
- Chat Messages: Broadcast live over WebSocket (type: 'chat') to all connected clients.

## Key Endpoints
- WS /ws: Replays missed balls (?since=<seq>) and streams new balls every 3 seconds plus live chat broadcasts.
- POST /api/matches/:id/chat: Authenticated REST fallback that broadcasts chat messages to all WebSocket clients.
- POST /api/matches/:id/ask: Returns a quick answer using the latest match ball state.
- Prediction & Leaderboard routes: Record user over predictions and return ranked leaderboard JSON.

## Trade-offs & Next Steps
- In-memory storage: Fast and zero-setup for deployment on Render, but volatile (data resets on restarts). Next step: Replace with PostgreSQL or MongoDB.
- Single-process WebSocket server: Simple to operate for a demo, though horizontal scaling would require a pub/sub layer like Redis.