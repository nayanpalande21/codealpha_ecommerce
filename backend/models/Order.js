const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  name:      { type: String, required: true },
  price:     { type: Number, required: true },
  image:     { type: String },
  quantity:  { type: Number, required: true },
});

const orderSchema = new mongoose.Schema({
  orderNumber:   { type: String, required: true, unique: true },
  userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items:         [orderItemSchema],
  address:       { type: String, default: 'Default Address' },
  paymentMethod: { type: String, default: 'COD' },
  subtotal:      { type: Number, required: true },
  shipping:      { type: Number, required: true },
  total:         { type: Number, required: true },
  status:        { type: String, default: 'Confirmed' },
}, { timestamps: true }); // createdAt acts as "placedAt"

module.exports = mongoose.model('Order', orderSchema);