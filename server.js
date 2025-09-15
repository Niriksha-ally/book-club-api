const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'books.json');

async function ensureDataFile() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.access(DATA_FILE);
  } catch (err) {
    // If missing, create an empty array file
    await fs.writeFile(DATA_FILE, '[]', 'utf8');
  }
}

app.get('/api/books', async (req, res) => {
  try {
    await ensureDataFile();
    const json = await fs.readFile(DATA_FILE, 'utf8');
    const books = JSON.parse(json || '[]');
    res.json(books);
  } catch (err) {
    console.error('GET /api/books error:', err);
    res.status(500).json({ error: 'Could not read books data' });
  }
});

app.post('/api/books', async (req, res) => {
  try {
    const { title, author, genre, rating } = req.body || {};
    if (!title || !author || !String(title).trim() || !String(author).trim()) {
      return res.status(400).json({ error: 'title and author are required' });
    }

    const book = {
      id: Date.now().toString(),
      title: String(title).trim(),
      author: String(author).trim(),
      genre: (genre && String(genre).trim()) || 'General',
      rating: (typeof rating === 'number' && rating >= 1 && rating <= 5) ? rating : 3,
      createdAt: new Date().toISOString()
    };

    await ensureDataFile();
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const books = JSON.parse(raw || '[]');
    books.push(book);
    await fs.writeFile(DATA_FILE, JSON.stringify(books, null, 2), 'utf8');

    res.status(201).json(book);
  } catch (err) {
    console.error('POST /api/books error:', err);
    res.status(500).json({ error: 'Could not save the book' });
  }
});

// Health check (useful in Render)
app.get('/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Book Club API running on port ${PORT}`);
});
