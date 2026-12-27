const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Simple in-memory users & tokens store
const users = new Map();
const tokens = new Map();

// Pre-seed default admin user matching web/index.html
users.set('admin@krikbuzz.local', {
  email: 'admin@krikbuzz.local',
  password: 'password', // matches the prefilled input; update if yours differs
  name: 'Admin',
  role: 'admin'
});

app.post('/api/auth/signup', (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }
  if (users.has(email)) {
    return res.status(409).json({ error: 'User already exists' });
  }
  const user = { email, password, name: name || 'Fan', role: 'fan' };
  users.set(email, user);
  const token = `tok_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  tokens.set(token, { email: user.email, name: user.name, role: user.role });
  res.json({ token, user: { email: user.email, name: user.name, role: user.role } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = users.get(email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = `tok_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  tokens.set(token, { email: user.email, name: user.name, role: user.role });
  res.json({ token, user: { email: user.email, name: user.name, role: user.role } });
});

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
const predictions = [];
const leaderboard = new Map();

function getAuthUser(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  return tokens.get(token) || null;
}

// Over Prediction
app.post('/api/matches/:id/predictions', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const { over, runs } = req.body || {};
  predictions.push({ email: user.email, name: user.name, over, runs });
  const prev = leaderboard.get(user.email) || { name: user.name, points: 0 };
  prev.points += 10;
  leaderboard.set(user.email, prev);

  res.json({ ok: true, prediction: { over, runs } });
});

// Leaderboard
app.get('/api/matches/:id/leaderboard', (req, res) => {
  const rows = Array.from(leaderboard.values()).sort((a, b) => b.points - a.points);
  res.json({ leaderboard: rows });
});

// Ask the Match
app.post('/api/matches/:id/ask', (req, res) => {
  const question = (req.body && req.body.question || '').trim();
  const lastBall = typeof balls !== 'undefined' && Array.isArray(balls) ? balls[balls.length - 1] : null;
  const answer = lastBall
    ? `Latest ball #${lastBall.seq} (${lastBall.over}): ${lastBall.commentary}`
    : `Match is live — latest ball #${typeof seq !== 'undefined' ? seq : 0}.`;

  res.json({ question, answer });
});

const path = require('path');
app.use(express.static(path.join(__dirname, '../web')));
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
// Fan Chat (REST fallback + WebSocket broadcast)
app.post('/api/matches/:id/chat', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first' });

  const text = (req.body && req.body.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Message required' });

  const message = { userName: user.name, text, at: Date.now() };
  const payload = JSON.stringify({ type: 'chat', message });
  wss.clients.forEach((client) => {
    if (client.readyState === 1) client.send(payload);
  });

  res.json({ ok: true, message });
});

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