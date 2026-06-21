const express = require('express');
const router  = express.Router();
const crypto  = require('crypto');
const User    = require('../models/User');

function hashPassword(pw) {
  return crypto.createHash('sha256').update(pw + 'sn_salt').digest('hex');
}
function generateToken(user) {
  // simple signed token: base64(userId) + signature, no extra packages needed
  const payload = Buffer.from(user._id.toString()).toString('base64');
  const sig = crypto.createHmac('sha256', process.env.JWT_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}
function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', process.env.JWT_SECRET).update(payload).digest('hex');
  if (sig !== expected) return null;
  return Buffer.from(payload, 'base64').toString('utf8'); // returns userId
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: 'All fields are required' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already registered' });

    const user = await User.create({ name, email: email.toLowerCase(), password: hashPassword(password) });
    const token = generateToken(user);
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.password !== hashPassword(password))
      return res.status(401).json({ message: 'Invalid credentials' });

    const token = generateToken(user);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Middleware: verify token + attach req.user
async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    const userId = verifyToken(token);
    if (!userId) return res.status(401).json({ message: 'Not authenticated' });

    const user = await User.findById(userId);
    if (!user) return res.status(401).json({ message: 'Not authenticated' });

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Not authenticated' });
  }
}

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  res.json({ id: req.user._id, name: req.user.name, email: req.user.email });
});

module.exports = router;
module.exports.authMiddleware = authMiddleware;