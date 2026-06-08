const express = require('express');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = 3000;
const publicDir = path.join(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'voters.json');
const FEEDBACK_FILE = path.join(DATA_DIR, 'feedback.json');
const CONTACT_FILE = path.join(__dirname, 'contacts.json');
const USERS_FILE = path.join(__dirname, 'users.json');
const ADMIN_TOKEN = 'admin-secret-token';

const CANDIDATES = ['Candidate A', 'Candidate B', 'Candidate C'];

app.use(express.json());
app.use(express.static(publicDir));

function ensureJsonFile(filePath, defaultValue) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.outputJsonSync(filePath, defaultValue, { spaces: 2 });
      return;
    }
    const raw = fs.readFileSync(filePath, 'utf8').trim();
    if (!raw) {
      fs.outputJsonSync(filePath, defaultValue, { spaces: 2 });
      return;
    }
    JSON.parse(raw);
  } catch (error) {
    fs.outputJsonSync(filePath, defaultValue, { spaces: 2 });
  }
}

ensureJsonFile(DATA_FILE, []);
ensureJsonFile(FEEDBACK_FILE, []);
ensureJsonFile(CONTACT_FILE, []);
ensureJsonFile(USERS_FILE, [
  { username: 'admin', password: 'admin123', role: 'admin' }
]);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

app.get('/api/candidates', (req, res) => {
  res.json(CANDIDATES);
});

app.post('/api/register', (req, res) => {
  const voter = req.body;
  const required = ['name', 'age', 'aadhaar', 'mobile', 'district', 'gender'];
  const missing = required.filter(field => !voter[field] || String(voter[field]).trim() === '');
  if (missing.length) {
    return res.status(400).json({ error: `Missing fields: ${missing.join(', ')}` });
  }

  const voters = readJson(DATA_FILE);
  const voterId = `VTR${String(voters.length + 1).padStart(5, '0')}`;
  const stored = {
    ...voter,
    voterId,
    dateTime: new Date().toISOString(),
    isEligible: Number(voter.age) >= 18,
    isSenior: Number(voter.age) >= 60,
    hasVoted: false,
    votedFor: null,
    voteTime: null
  };

  voters.push(stored);
  writeJson(DATA_FILE, voters);
  res.json({ status: 'success', voterId });
});

app.post('/api/vote', (req, res) => {
  const { voterId, candidate } = req.body;
  if (!voterId || !candidate) {
    return res.status(400).json({ error: 'Voter ID and candidate are required.' });
  }

  const voters = readJson(DATA_FILE);
  const voter = voters.find(v => v.voterId === voterId);
  if (!voter) {
    return res.status(404).json({ error: 'Voter record not found.' });
  }
  if (!voter.isEligible) {
    return res.status(403).json({ error: 'Voter is not eligible to vote.' });
  }
  if (voter.hasVoted) {
    return res.status(400).json({ error: 'This voter has already voted.' });
  }
  if (!CANDIDATES.includes(candidate)) {
    return res.status(400).json({ error: 'Invalid candidate selected.' });
  }

  voter.hasVoted = true;
  voter.votedFor = candidate;
  voter.voteTime = new Date().toISOString();
  writeJson(DATA_FILE, voters);

  res.json({ status: 'success', message: 'Vote recorded successfully.' });
});

app.get('/api/search', (req, res) => {
  const query = String(req.query.q || '').trim().toLowerCase();
  if (!query) return res.json([]);

  const voters = readJson(DATA_FILE);
  const result = voters.filter(v =>
    String(v.name || '').toLowerCase().includes(query) ||
    String(v.surname || '').toLowerCase().includes(query) ||
    String(v.aadhaar || '').includes(query) ||
    String(v.voterId || '').toLowerCase().includes(query)
  );
  res.json(result);
});

app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'All contact fields are required.' });
  }

  const contacts = readJson(CONTACT_FILE);
  contacts.push({ name, email, message, date: new Date().toISOString() });
  writeJson(CONTACT_FILE, contacts);

  res.json({ success: true, message: 'Thank you for reaching out. We will contact you soon.' });
});

app.post('/api/feedback', (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !message) {
    return res.status(400).json({ success: false, message: 'Please provide your name and feedback.' });
  }

  const feedbacks = readJson(FEEDBACK_FILE);
  feedbacks.push({ name, email: email || null, message, date: new Date().toISOString() });
  writeJson(FEEDBACK_FILE, feedbacks);

  res.json({ success: true, message: 'Thank you for your feedback!' });
});

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  const users = readJson(USERS_FILE);
  const user = users.find(u => u.username === username && u.password === password && u.role === 'admin');
  if (!user) return res.status(401).json({ success: false, message: 'Invalid admin credentials.' });
  res.json({ success: true, token: ADMIN_TOKEN, message: 'Admin login successful.' });
});

app.get('/api/admin/summary', (req, res) => {
  const auth = String(req.headers.authorization || '');
  if (auth !== `Bearer ${ADMIN_TOKEN}`) {
    return res.status(403).json({ error: 'Unauthorized access.' });
  }

  const voters = readJson(DATA_FILE);
  const summary = {
    total: voters.length,
    eligible: voters.filter(v => v.isEligible).length,
    seniors: voters.filter(v => v.isSenior).length,
    districts: {}
  };

  voters.forEach(v => {
    const district = String(v.district || 'Unknown').trim();
    summary.districts[district] = (summary.districts[district] || 0) + 1;
  });

  res.json(summary);
});

app.get('/api/summary', (req, res) => {
  const voters = readJson(DATA_FILE);
  const votes = voters.filter(v => v.hasVoted).length;
  const voteCounts = CANDIDATES.reduce((acc, name) => ({ ...acc, [name]: voters.filter(v => v.votedFor === name).length }), {});

  res.json({ totalVoters: voters.length, votes, voteCounts });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
