const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Required health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// In-memory store for our always-live demo match (we'll add auth, DB, predictions & AI next)
const balls = [];
let seq = 0;

// Required matches list endpoint
app.get('/api/matches', (req, res) => {
  res.json({
    matches: [
      { id: 'demo', title: 'IND vs AUS - Demo Live Match', status: 'live', totalBalls: balls.length }
    ]
  });
});

// Required balls catch-up endpoint
app.get('/api/matches/:id/balls', (req, res) => {
  const since = Number(req.query.since || 0);
  const missed = balls.filter((b) => b.seq > since);
  res.json({ balls: missed });
});

const path = require('path');
app.use(express.static(path.join(__dirname, '../web')));
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const since = Number(url.searchParams.get('since') || 0);

  // Replay any missed balls in order first
  balls
    .filter((b) => b.seq > since)
    .forEach((b) => ws.send(JSON.stringify(b)));
});

// Simple ball simulator: sends 1 ball every 3 seconds to all connected fans
setInterval(() => {
  seq += 1;
  const outcomes = [0, 1, 2, 4, 6, 'W'];
  const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
  const ball = {
    type: 'ball',
    seq,
    matchId: 'demo',
    runs: outcome === 'W' ? 0 : outcome,
    isWicket: outcome === 'W',
    over: `${Math.floor((seq - 1) / 6)}.${((seq - 1) % 6) + 1}`,
    commentary: outcome === 'W' ? 'OUT! Big wicket falls!' : `${outcome} run(s) scored.`,
    timestamp: new Date().toISOString()
  };

  balls.push(ball);
  const payload = JSON.stringify(ball);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(payload);
    }
  });
}, 3000);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Krikbuzz Live server running on http://localhost:${PORT}`);
});