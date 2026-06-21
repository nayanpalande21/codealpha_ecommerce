const express = require('express');
const router  = express.Router();
const Order   = require('../models/Order');
const { authMiddleware } = require('./authRoutes');

// POST /api/orders — place an order
router.post('/', authMiddleware, async (req, res) => {
  console.log('📦 Incoming order request body:', JSON.stringify(req.body, null, 2));
  try {
    const { items, address, paymentMethod } = req.body;
    if (!items || !items.length)
      return res.status(400).json({ message: 'Order must have at least one item' });

    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shipping = subtotal >= 999 ? 0 : 99;
    const total    = subtotal + shipping;

    const order = await Order.create({
      orderNumber:   'ORD-' + Date.now(),
      userId:        req.user._id,
      items,
      address:       address || 'Default Address',
      paymentMethod: paymentMethod || 'COD',
      subtotal,
      shipping,
      total,
      status: 'Confirmed',
    });

    res.status(201).json({ id: order.orderNumber, ...order.toObject(), placedAt: order.createdAt });
  } catch (err) {
    console.error('❌ POST /api/orders failed:', err.name, '-', err.message);
    if (err.errors) {
      for (const field in err.errors) {
        console.error('   →', field, ':', err.errors[field].message);
      }
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/orders — get logged-in user's orders
router.get('/', authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    const formatted = orders.map(o => ({ id: o.orderNumber, ...o.toObject(), placedAt: o.createdAt }));
    res.json(formatted);
  } catch (err) {
    console.error('❌ GET /api/orders failed:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/orders/:orderNumber
router.get('/:orderNumber', authMiddleware, async (req, res) => {
  const order = await Order.findOne({ orderNumber: req.params.orderNumber, userId: req.user._id });
  if (!order) return res.status(404).json({ message: 'Order not found' });
  res.json({ id: order.orderNumber, ...order.toObject(), placedAt: order.createdAt });
});

module.exports = router;