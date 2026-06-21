require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const connectDB = require('./db');

const authRoutes    = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes     = require('./routes/cartRoutes');
const orderRoutes    = require('./routes/orderRoutes');
const seedProducts   = require('./seed');

const app = express();

app.use(cors());
app.use(express.json());

// Serve frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

// Fallback to index.html for any other route (SPA behaviour)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Global error handler — catches anything that slips past individual route try/catch
// blocks, so errors are always printed to the terminal instead of failing silently.
app.use((err, req, res, next) => {
  console.error('❌ Unhandled server error:', err);
  res.status(500).json({ message: 'Server error', error: err.message });
});

const PORT = process.env.PORT || 3000;

connectDB().then(async () => {
  await seedProducts(); // inserts sample products only if the collection is empty
  app.listen(PORT, () => {
    console.log(`🚀 ShopNest running at http://localhost:${PORT}`);
  });
});