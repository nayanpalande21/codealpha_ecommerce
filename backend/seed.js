require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');

const sampleProducts = [
  { name: 'Premium Wireless Headphones', price: 2999, originalPrice: 4999, category: 'Electronics', rating: 4.8, reviews: 1240, stock: 15, badge: 'Best Seller', description: 'Immersive 360° sound, 40-hour battery, active noise cancellation. Built for audiophiles on the move.', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80' },
  { name: 'Minimalist Leather Watch', price: 4599, originalPrice: 6999, category: 'Accessories', rating: 4.6, reviews: 890, stock: 8, badge: 'Sale', description: 'Genuine Italian leather band, sapphire crystal glass, Swiss quartz movement. Timeless elegance.', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80' },
  { name: 'Ultra Slim Laptop Pro', price: 74999, originalPrice: 89999, category: 'Electronics', rating: 4.9, reviews: 2100, stock: 5, badge: 'New', description: '14" OLED display, 12-core processor, 32GB RAM, 1TB NVMe SSD. Power without compromise.', image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&q=80' },
  { name: 'Running Sneakers Elite', price: 3499, originalPrice: 4999, category: 'Footwear', rating: 4.7, reviews: 3400, stock: 22, badge: 'Sale', description: 'Carbon-fiber plate, adaptive foam cushioning, breathable mesh upper. Built for champions.', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80' },
  { name: 'Scented Soy Candle Set', price: 899, originalPrice: 1299, category: 'Home & Living', rating: 4.5, reviews: 670, stock: 40, badge: null, description: 'Hand-poured soy wax, 60-hour burn time, 6 seasonal fragrances. Transform your space.', image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=600&q=80' },
  { name: 'Stainless Steel Water Bottle', price: 699, originalPrice: 999, category: 'Sports', rating: 4.4, reviews: 510, stock: 60, badge: null, description: 'Double-wall insulation keeps drinks cold 24h, hot 12h. 750ml, BPA-free, leak-proof lid.', image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&q=80' },
  { name: 'Mechanical Keyboard RGB', price: 5499, originalPrice: 7499, category: 'Electronics', rating: 4.8, reviews: 1800, stock: 12, badge: 'Best Seller', description: 'Cherry MX switches, per-key RGB lighting, aircraft-grade aluminium body. Type in style.', image: 'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=600&q=80' },
  { name: 'Linen Tote Bag', price: 549, originalPrice: 799, category: 'Accessories', rating: 4.3, reviews: 290, stock: 35, badge: null, description: 'Organic linen, reinforced handles, inner zipper pocket. Sustainable everyday carry.', image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=600&q=80' },
];

async function seedProducts() {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany(sampleProducts);
    console.log(`🌱 Seeded ${sampleProducts.length} products into MongoDB`);
  } else {
    console.log(`📦 Products collection already has ${count} items — skipping seed`);
  }
}

module.exports = seedProducts;

// Allows running this file directly: `node seed.js` or `npm run seed`
// When required by server.js instead, this block is skipped because require.main !== module
if (require.main === module) {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/shopnest';
  mongoose.connect(uri)
    .then(async () => {
      console.log('✅ MongoDB connected:', uri);
      await seedProducts();
      await mongoose.disconnect();
      console.log('👋 Done — disconnected from MongoDB');
      process.exit(0);
    })
    .catch(err => {
      console.error('❌ MongoDB connection failed:', err.message);
      process.exit(1);
    });
}