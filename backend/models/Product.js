const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name:          { type: String, required: true },
  price:         { type: Number, required: true },
  originalPrice: { type: Number, required: true },
  category:      { type: String, required: true },
  rating:        { type: Number, default: 4.5 },
  reviews:       { type: Number, default: 0 },
  stock:         { type: Number, default: 10 },
  badge:         { type: String, default: null },
  description:   { type: String, default: '' },
  image:         { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);