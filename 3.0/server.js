require('dotenv').config();
const express = require('express');
const session = require('express-session');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const db = new Database('votes.db');

// --- Database Initialization ---
db.exec(`
  CREATE TABLE IF NOT EXISTS votes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mood TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nickname TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Session Setup ---
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// --- Auth Middleware ---
const checkAuth = (req, res, next) => {
  if (req.session.authenticated) {
    next();
  } else {
    res.redirect('/login');
  }
};

// --- Routes ---

// Login Page
app.get('/login', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="ja">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Login | Mood 3.0</title>
        <style>
            body { font-family: sans-serif; background: #0f172a; color: white; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
            form { background: #1e293b; padding: 2rem; border-radius: 1rem; box-shadow: 0 10px 25px rgba(0,0,0,0.5); width: 300px; }
            h1 { text-align: center; margin-bottom: 1.5rem; font-size: 1.5rem; }
            .field { margin-bottom: 1rem; }
            label { display: block; margin-bottom: 0.5rem; font-size: 0.9rem; color: #94a3b8; }
            input { width: 100%; padding: 0.75rem; border-radius: 0.5rem; border: 1px solid #334155; background: #0f172a; color: white; box-sizing: border-box; }
            button { width: 100%; padding: 0.75rem; border-radius: 0.5rem; border: none; background: linear-gradient(to right, #60a5fa, #a855f7); color: white; font-weight: bold; cursor: pointer; margin-top: 1rem; }
            .error { color: #ef4444; font-size: 0.8rem; margin-top: 0.5rem; text-align: center; }
        </style>
    </head>
    <body>
        <form action="/login" method="POST">
            <h1>Mood 3.0 Login</h1>
            <div class="field">
                <label>User</label>
                <input type="text" name="user" required>
            </div>
            <div class="field">
                <label>Password</label>
                <input type="password" name="password" required>
            </div>
            <button type="submit">Login</button>
            ${req.query.error ? '<div class="error">認証に失敗しました</div>' : ''}
        </form>
    </body>
    </html>
  `);
});

// Login POST
app.post('/login', (req, res) => {
  const { user, password } = req.body;
  if (user === process.env.ADMIN_USER && password === process.env.ADMIN_PASS) {
    req.session.authenticated = true;
    res.redirect('/');
  } else {
    res.redirect('/login?error=1');
  }
});

// Logout
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/login');
});

// --- Protected Static Files ---
app.use('/', checkAuth, express.static(path.join(__dirname)));

// --- API Endpoints (Protected) ---

app.get('/messages', checkAuth, (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM messages ORDER BY created_at DESC LIMIT 20').all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/messages', checkAuth, (req, res) => {
  const { nickname, content } = req.body;
  if (!nickname || !content) return res.status(400).json({ error: 'Required' });
  try {
    const info = db.prepare('INSERT INTO messages (nickname, content) VALUES (?, ?)').run(nickname, content);
    res.json({ success: true, id: info.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/votes', checkAuth, (req, res) => {
  try {
    const rows = db.prepare('SELECT mood as option, COUNT(*) as count FROM votes GROUP BY mood').all();
    const moods = ['sleepy', 'hungry', 'happy', 'punk'];
    const results = moods.map(m => {
      const match = rows.find(r => r.option === m);
      return { option: m, count: match ? match.count : 0 };
    });
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/vote', checkAuth, (req, res) => {
  const { mood } = req.body;
  if (!['sleepy', 'hungry', 'happy', 'punk'].includes(mood)) return res.status(400).json({ error: 'Invalid' });
  try {
    const info = db.prepare('INSERT INTO votes (mood) VALUES (?)').run(mood);
    res.json({ success: true, id: info.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Server Start ---
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
