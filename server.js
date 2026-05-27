const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, "db.json");

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// --- JSON file helpers ---

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return { users: [] };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
}

// --- Routes ---

// GET /api/users
app.get("/api/users", (req, res) => {
  const db = readDB();
  res.json(db.users.map((u) => u.name));
});

// POST /api/users
app.post("/api/users", (req, res) => {
  const name = (req.body.name || "").trim();
  if (!name) return res.status(400).json({ error: "Name is required" });

  const db = readDB();
  if (db.users.some((u) => u.name.toLowerCase() === name.toLowerCase())) {
    return res.status(409).json({ error: "Name already exists" });
  }

  db.users.push({ name, transactions: [] });
  writeDB(db);
  res.status(201).json({ name });
});

// GET /api/users/:name/transactions
app.get("/api/users/:name/transactions", (req, res) => {
  const db = readDB();
  const user = db.users.find((u) => u.name === req.params.name);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user.transactions);
});

// POST /api/users/:name/transactions
app.post("/api/users/:name/transactions", (req, res) => {
  const db = readDB();
  const user = db.users.find((u) => u.name === req.params.name);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.transactions.push(req.body);
  writeDB(db);
  res.status(201).json(req.body);
});

// DELETE /api/users/:name/transactions/:id
app.delete("/api/users/:name/transactions/:id", (req, res) => {
  const db = readDB();
  const user = db.users.find((u) => u.name === req.params.name);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.transactions = user.transactions.filter((t) => t.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

// DELETE /api/users/:name/transactions
app.delete("/api/users/:name/transactions", (req, res) => {
  const db = readDB();
  const user = db.users.find((u) => u.name === req.params.name);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.transactions = [];
  writeDB(db);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Budget Buddy running at http://localhost:${PORT}`);
});
