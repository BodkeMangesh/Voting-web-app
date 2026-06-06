const express = require('express');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data', 'voters.json');
const FEEDBACK_FILE = path.join(__dirname, 'data', 'feedback.json');
app.use(express.static('public'));        // Serve frontend
app.use(express.json());                  // Accept JSON requests

// Ensure data folder exists
fs.ensureFileSync(DATA_FILE);
fs.ensureFileSync(FEEDBACK_FILE);

// ==============================
// ✅ Register Voter (POST)
// ==============================
app.post('/api/register', async (req, res) => {
  const voter = req.body;

  // Basic validation
  if (!voter.name || !voter.age || !voter.aadhaar || !voter.mobile) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  voter.voterId = "VTR" + Math.floor(Math.random() * 10000);
  voter.dateTime = new Date().toLocaleString();
  voter.isEligible = parseInt(voter.age) >= 18;
  voter.isSenior = parseInt(voter.age) >= 60;

  let voters = [];
  if (fs.existsSync(DATA_FILE)) {
    voters = JSON.parse(fs.readFileSync(DATA_FILE));
  }

  voters.push(voter);
  fs.writeFileSync(DATA_FILE, JSON.stringify(voters, null, 2));

  res.json({ status: "success", voterId: voter.voterId });
});

// ==============================
// ✅ Cast Vote (POST)
// ==============================
app.post('/api/vote', async (req, res) => {
  const { voterId, candidate } = req.body;
  if (!voterId || !candidate) {
    return res.status(400).json({ error: "Voter ID and candidate required." });
  }

  let voters = JSON.parse(fs.readFileSync(DATA_FILE));
  const index = voters.findIndex(v => v.voterId === voterId);

  if (index === -1) return res.status(404).json({ error: "Voter not found" });
  if (voters[index].hasVoted) return res.status(400).json({ error: "Already voted" });

  voters[index].hasVoted = true;
  voters[index].votedFor = candidate;
  voters[index].voteTime = new Date().toLocaleString();

  fs.writeFileSync(DATA_FILE, JSON.stringify(voters, null, 2));
  res.json({ status: "success", message: "Vote recorded" });
});

// ==============================
// ✅ Search Voter (GET)
// ==============================
app.get('/api/search', async (req, res) => {
  const query = req.query.q?.toLowerCase();
  if (!query) return res.json([]);

  const voters = JSON.parse(fs.readFileSync(DATA_FILE));
  const result = voters.filter(v =>
    v.name?.toLowerCase().includes(query) ||
    v.aadhaar?.includes(query) ||
    v.voterId?.toLowerCase().includes(query)
  );

  res.json(result);
});

// ==============================
// ✅ Admin Dashboard Summary
// ==============================


app.get('/summary', (req, res) => {
  const token = req.headers.authorization;

  if (token !== 'Bearer secret-admin-key') {
    return res.status(403).json({ error: 'Access denied' });
  }

  const total = voters.length;
  const districtCount = {};
  voters.forEach(v => {
    districtCount[v.district] = (districtCount[v.district] || 0) + 1;
  });
  res.json({ totalVoters: total, districtCount });
});


app.get('/api/admin/summary', (req, res) => {
  const voters = JSON.parse(fs.readFileSync(DATA_FILE));
  const summary = {
    total: voters.length,
    eligible: voters.filter(v => v.isEligible).length,
    seniors: voters.filter(v => v.isSenior).length,
    districts: {}
  };

  for (const v of voters) {
    const d = v.district?.trim();
    if (!d) continue;
    summary.districts[d] = (summary.districts[d] || 0) + 1;
  }

  res.json(summary);
});

app.use(express.static(__dirname));
app.use(express.json());

// Submit Contact Form
app.post("/submit-contact", (req, res) => {
  const { name, email, message } = req.body;

  const newEntry = {
    name,
    email,
    message,
    date: new Date().toLocaleString()
  };

  const filePath = path.join(__dirname, "contacts.json");

  let existing = [];
  if (fs.existsSync(filePath)) {
    existing = JSON.parse(fs.readFileSync(filePath));
  }

  existing.push(newEntry);
  fs.writeFileSync(filePath, JSON.stringify(existing, null, 2));

  res.json({ message: "Thank you for contacting us!" });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

// Login System
const USERS_FILE = path.join(__dirname, "users.json");

app.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (!fs.existsSync(USERS_FILE)) {
    return res.json({ success: false, message: "User data missing." });
  }

  const users = JSON.parse(fs.readFileSync(USERS_FILE));

  const user = users.find(u => u.username === username && u.password === password);

  if (user) {
    res.json({ success: true, message: "Login successful!" });
  } else {
    res.json({ success: false, message: "Invalid credentials!" });
  }
});
// Admin Login
app.post("/admin-login", (req, res) => {
  const { username, password } = req.body;

  if (username === "admin" && password === "admin123") {
    res.json({ success: true, message: "Admin login successful!" });
  } else {
    res.json({ success: false, message: "Invalid admin credentials!" });
  }
});
// Feedback System
app.post("/feedback", (req, res) => {
  const feedback = req.body;

  let feedbacks = [];
  if (fs.existsSync(FEEDBACK_FILE)) {
    feedbacks = JSON.parse(fs.readFileSync(FEEDBACK_FILE));
  }
  if (!feedback.name || !feedback.message) {
    return res.status(400).json({ success: false, message: "Name and message are required." });
  }

  feedbacks.push({
    ...feedback,
    date: new Date().toLocaleString()
  });

  fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(feedbacks, null, 2));
  res.json({ success: true, message: "Thank you for your feedback!" });
});

app.post("/register", (req, res) => {
  // your registration logic here

  // If successful:
  res.redirect("/register-success.html");
});


// ==============================
// ✅ Start Server
// ==============================
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
