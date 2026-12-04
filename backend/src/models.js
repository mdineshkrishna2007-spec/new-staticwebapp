const mongoose = require("mongoose");
const { Schema, model } = mongoose;
const options = { timestamps: true };

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  phone: { type: String, trim: true },
  role: { type: String, enum: ["customer", "restaurant_owner", "admin"], default: "customer" },
  isDisabled: { type: Boolean, default: false },
  cart: [{ food: { type: Schema.Types.ObjectId, ref: "FoodItem" }, quantity: { type: Number, min: 1 } }]
}, options);
const restaurantSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true },
  description: String,
  cuisine: [String],
  image: String,
  address: { type: String, required: true },
  deliveryTime: { type: String, default: "25–35 min" },
  deliveryFee: { type: Number, default: 299, min: 0 },
  minOrder: { type: Number, default: 0, min: 0 },
  isApproved: { type: Boolean, default: false },
  isOpen: { type: Boolean, default: true },
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 }
}, options);
const foodSchema = new Schema({
  restaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true },
  name: { type: String, required: true, trim: true },
  description: String,
  category: { type: String, required: true },
  price: { type: Number, required: true, min: 1 },
  image: String,
  isVeg: { type: Boolean, default: true },
  isAvailable: { type: Boolean, default: true },
  rating: { type: Number, default: 4.5 }
}, options);
const categorySchema = new Schema({ name: { type: String, required: true, unique: true }, image: String }, options);
const addressSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  label: { type: String, default: "Home" },
  addressLine: { type: String, required: true },
  city: { type: String, required: true },
  postalCode: { type: String, required: true },
  phone: { type: String, required: true },
  isDefault: { type: Boolean, default: false }
}, options);
const couponSchema = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  description: String,
  discountType: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
  discountValue: { type: Number, required: true, min: 1 },
  minOrder: { type: Number, default: 0 },
  maxDiscount: { type: Number, default: 10000 },
  expiresAt: Date,
  isActive: { type: Boolean, default: true }
}, options);
const orderSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: "User", required: true },
  restaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true },
  items: [{ food: { type: Schema.Types.ObjectId, ref: "FoodItem" }, name: String, image: String, quantity: Number, price: Number }],
  address: { type: Schema.Types.ObjectId, ref: "Address" },
  deliveryAddress: { type: String, required: true },
  subtotal: Number,
  deliveryFee: Number,
  discount: { type: Number, default: 0 },
  total: Number,
  couponCode: String,
  paymentMethod: { type: String, enum: ["cod", "razorpay"], required: true },
  paymentStatus: { type: String, enum: ["pending", "paid", "failed"], default: "pending" },
  status: { type: String, enum: ["Order Placed", "Order Confirmed", "Food Preparing", "Ready for Pickup", "Out for Delivery", "Delivered", "Cancelled"], default: "Order Placed" }
}, options);
const paymentSchema = new Schema({
  order: { type: Schema.Types.ObjectId, ref: "Order", required: true },
  provider: { type: String, default: "razorpay" },
  providerOrderId: String,
  transactionId: String,
  amount: Number,
  currency: { type: String, default: "INR" },
  failureReason: String,
  status: { type: String, enum: ["created", "paid", "failed"], default: "created" }
}, options);
const reviewSchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: "User", required: true },
  restaurant: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true },
  order: { type: Schema.Types.ObjectId, ref: "Order", required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, trim: true, maxlength: 600 }
}, options);
reviewSchema.index({ customer: 1, order: 1 }, { unique: true });

module.exports = {
  User: model("User", userSchema),
  Restaurant: model("Restaurant", restaurantSchema),
  FoodItem: model("FoodItem", foodSchema),
  Category: model("Category", categorySchema),
  Address: model("Address", addressSchema),
  Coupon: model("Coupon", couponSchema),
  Order: model("Order", orderSchema),
  Payment: model("Payment", paymentSchema),
  Review: model("Review", reviewSchema)
};
