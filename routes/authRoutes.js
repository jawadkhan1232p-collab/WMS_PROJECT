const express = require('express');
const router  = express.Router();
const jwt     = require('jsonwebtoken');

const SECRET = 'wms_secret_key_2024';

// ── Single hardcoded admin ──────────────────
const ADMIN = {
  username: 'admin',
  password: 'admin123',   // ← change this to your password
  role:     'admin'
};

// LOGIN
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password)
    return res.status(400).json({ error: 'Username and password required' });

  if (username !== ADMIN.username || password !== ADMIN.password)
    return res.status(401).json({ error: 'Invalid username or password' });

  const token = jwt.sign(
    { username: ADMIN.username, role: ADMIN.role },
    SECRET,
    { expiresIn: '8h' }
  );

  res.json({
    message: 'Login successful',
    token,
    user: { username: ADMIN.username, role: ADMIN.role }
  });
});

// VERIFY TOKEN
router.get('/verify', (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });

  try {
    const decoded = jwt.verify(token, SECRET);
    res.json({ valid: true, user: decoded });
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
});

module.exports = router;