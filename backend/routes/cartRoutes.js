const express = require('express');
const router  = express.Router();
const Cart    = require('../models/Cart');
const { authMiddleware } = require('./authRoutes');

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ userId });
  if (!cart) cart = await Cart.create({ userId, items: [] });
  return cart;
}

// GET /api/cart
router.get('/', authMiddleware, async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    res.json(cart.items);
  } catch (err) {
    console.error('❌ GET /api/cart failed:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/cart — add item (or increase quantity if it already exists)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { productId, quantity = 1, name, price, image } = req.body;
    if (!productId) return res.status(400).json({ message: 'productId required' });

    const cart = await getOrCreateCart(req.user._id);
    const existing = cart.items.find(i => i.productId === productId);

    if (existing) existing.quantity += quantity;
    else cart.items.push({ productId, quantity, name, price, image });

    await cart.save();
    res.json(cart.items);
  } catch (err) {
    console.error('❌ POST /api/cart failed:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /api/cart/:productId — set exact quantity
router.put('/:productId', authMiddleware, async (req, res) => {
  try {
    const { quantity } = req.body;
    const cart = await getOrCreateCart(req.user._id);
    const idx  = cart.items.findIndex(i => i.productId === req.params.productId);

    if (idx === -1) return res.status(404).json({ message: 'Item not in cart' });

    if (quantity <= 0) cart.items.splice(idx, 1);
    else cart.items[idx].quantity = quantity;

    await cart.save();
    res.json(cart.items);
  } catch (err) {
    console.error('❌ PUT /api/cart/:productId failed:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE /api/cart/:productId — remove one item
router.delete('/:productId', authMiddleware, async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = cart.items.filter(i => i.productId !== req.params.productId);
    await cart.save();
    res.json(cart.items);
  } catch (err) {
    console.error('❌ DELETE /api/cart/:productId failed:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE /api/cart — clear entire cart
router.delete('/', authMiddleware, async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = [];
    await cart.save();
    res.json([]);
  } catch (err) {
    console.error('❌ DELETE /api/cart failed:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;