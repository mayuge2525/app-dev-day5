const express = require('express');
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
  )
`);

app.use(express.json());

// --- Static Files ---
app.use(express.static(path.join(__dirname)));

// --- API Endpoints ---

// GET /votes: Get aggregate results
app.get('/votes', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT mood as option, COUNT(*) as count 
      FROM votes 
      GROUP BY mood
    `).all();
    
    // Ensure all 4 moods are present in the response even if 0 votes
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

// POST /vote: Cast a vote
app.post('/vote', (req, res) => {
  const { mood } = req.body;
  
  if (!['sleepy', 'hungry', 'happy', 'punk'].includes(mood)) {
    return res.status(400).json({ error: 'Invalid mood' });
  }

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
