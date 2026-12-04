const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const Razorpay = require("razorpay");
const cloudinary = require("cloudinary").v2;
const { User, Restaurant, FoodItem, Category, Address, Coupon, Order, Payment, Review } = require("./models");
const { tokenFor, authenticate, allow } = require("./auth");

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const cleanUser = (user) => ({ id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role });
const orderStatuses = ["Order Placed", "Order Confirmed", "Food Preparing", "Ready for Pickup", "Out for Delivery", "Delivered", "Cancelled"];
const stepsIndex = (status) => orderStatuses.indexOf(status);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.post("/auth/register", wrap(async (req, res) => {
  const { name, email, password, phone, role } = req.body;
  if (!name?.trim() || !email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length < 8) {
    throw fail("Enter a name, valid email and password of at least 8 characters.");
  }
  if (!["customer", "restaurant_owner"].includes(role || "customer")) throw fail("Invalid account type.");
  if (await User.exists({ email: email.toLowerCase() })) throw fail("An account with that email already exists.", 409);
  const user = await User.create({ name: name.trim(), email, password: await bcrypt.hash(password, 12), phone, role: role || "customer" });
  res.status(201).json({ token: tokenFor(user), user: cleanUser(user) });
}));

router.post("/auth/login", wrap(async (req, res) => {
  const email = req.body.email?.toLowerCase();
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await bcrypt.compare(req.body.password || "", user.password))) throw fail("Email or password is incorrect.", 401);
  if (user.isDisabled) throw fail("This account has been disabled. Contact support for help.", 403);
  res.json({ token: tokenFor(user), user: cleanUser(user) });
}));
router.get("/auth/me", authenticate, (req, res) => res.json({ user: cleanUser(req.user) }));

router.get("/categories", wrap(async (_req, res) => res.json(await Category.find().sort({ name: 1 }))));
router.get("/restaurants", wrap(async (req, res) => {
  const query = { isApproved: true };
  const term = req.query.search ? escapeRegex(String(req.query.search).trim().slice(0, 80)) : "";
  if (req.query.rating) {
    const rating = Number(req.query.rating);
    if (!Number.isFinite(rating) || rating < 0 || rating > 5) throw fail("Rating filter must be between 0 and 5.");
    query.rating = { $gte: rating };
  }
  if (req.query.category) query.cuisine = { $regex: escapeRegex(String(req.query.category)), $options: "i" };
  if (req.query.city) query.address = { $regex: escapeRegex(String(req.query.city).trim().slice(0, 80)), $options: "i" };
  if (term) {
    const matchingFoods = await FoodItem.find({
      name: { $regex: term, $options: "i" }, isAvailable: true
    }).distinct("restaurant");
    const nameMatches = [{ name: { $regex: term, $options: "i" } }, { cuisine: { $regex: term, $options: "i" } }];
    if (matchingFoods.length) nameMatches.push({ _id: { $in: matchingFoods } });
    query.$or = nameMatches;
  }
  res.json(await Restaurant.find(query).sort({ rating: -1 }).limit(50));
}));
router.get("/restaurants/:id", wrap(async (req, res) => {
  const restaurant = await Restaurant.findOne({ _id: req.params.id, isApproved: true });
  if (!restaurant) throw fail("Restaurant not found.", 404);
  const foods = await FoodItem.find({ restaurant: restaurant.id, isAvailable: true }).sort({ category: 1, name: 1 });
  res.json({ restaurant, foods });
}));
router.get("/restaurants/:id/reviews", wrap(async (req, res) => {
  res.json(await Review.find({ restaurant: req.params.id }).populate("customer", "name").sort({ createdAt: -1 }).limit(50));
}));
router.get("/foods", wrap(async (req, res) => {
  const filter = { isAvailable: true };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.maxPrice) {
    const maxPrice = Number(req.query.maxPrice);
    if (!Number.isFinite(maxPrice) || maxPrice < 1) throw fail("Price filter must be a positive number.");
    filter.price = { $lte: maxPrice };
  }
  if (req.query.search) filter.name = { $regex: escapeRegex(String(req.query.search).trim().slice(0, 80)), $options: "i" };
  const foods = await FoodItem.find(filter).populate({ path: "restaurant", match: { isApproved: true }, select: "name rating deliveryTime deliveryFee" }).limit(60);
  res.json(foods.filter((food) => food.restaurant));
}));

router.use(authenticate);
router.get("/cart", wrap(async (req, res) => {
  const user = await User.findById(req.user.id).populate({ path: "cart.food", populate: { path: "restaurant", select: "name deliveryFee" } });
  res.json(user.cart.filter((line) => line.food));
}));
router.put("/cart", wrap(async (req, res) => {
  if (!Array.isArray(req.body.items) || req.body.items.length > 50) throw fail("Invalid cart items.");
  const cart = [];
  for (const line of req.body.items) {
    const quantity = Number(line.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw fail("Item quantities must be between 1 and 99.");
    const food = await FoodItem.findOne({ _id: line.foodId, isAvailable: true });
    if (!food) throw fail("One or more items are unavailable.", 409);
    cart.push({ food: food.id, quantity });
  }
  req.user.cart = cart;
  await req.user.save();
  res.json({ success: true });
}));

router.get("/addresses", wrap(async (req, res) => res.json(await Address.find({ user: req.user.id }).sort({ isDefault: -1, createdAt: -1 }))));
router.post("/addresses", wrap(async (req, res) => {
  const { label, addressLine, city, postalCode, phone } = req.body;
  if (![addressLine, city, postalCode, phone].every((v) => typeof v === "string" && v.trim())) throw fail("Complete all address fields.");
  const address = await Address.create({ user: req.user.id, label: label || "Home", addressLine, city, postalCode, phone });
  res.status(201).json(address);
}));
router.delete("/addresses/:id", wrap(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!address) throw fail("Address not found.", 404);
  res.json({ success: true });
}));

router.post("/coupons/validate", wrap(async (req, res) => {
  const coupon = await Coupon.findOne({ code: String(req.body.code || "").toUpperCase(), isActive: true });
  const subtotal = Number(req.body.subtotal);
  if (!coupon || (coupon.expiresAt && coupon.expiresAt < new Date())) throw fail("That coupon is invalid or expired.");
  if (!Number.isFinite(subtotal) || subtotal < coupon.minOrder) throw fail(`Minimum order is ₹${coupon.minOrder}.`);
  const discount = Math.min(coupon.discountType === "percentage" ? subtotal * coupon.discountValue / 100 : coupon.discountValue, coupon.maxDiscount, subtotal);
  res.json({ code: coupon.code, discount: Math.round(discount), description: coupon.description });
}));

async function buildOrder(req, paymentMethod) {
  const { restaurantId, items, addressId, couponCode } = req.body;
  if (!Array.isArray(items) || !items.length || items.length > 30) throw fail("Your cart is empty.");
  const restaurant = await Restaurant.findOne({ _id: restaurantId, isApproved: true, isOpen: true });
  if (!restaurant) throw fail("This restaurant is not taking orders.", 409);
  const address = await Address.findOne({ _id: addressId, user: req.user.id });
  if (!address) throw fail("Choose a valid delivery address.");
  let subtotal = 0;
  const orderItems = [];
  for (const line of items) {
    const quantity = Number(line.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) throw fail("Invalid item quantity.");
    const food = await FoodItem.findOne({ _id: line.foodId, restaurant: restaurant.id, isAvailable: true });
    if (!food) throw fail("An item is unavailable. Please refresh your cart.", 409);
    subtotal += food.price * quantity;
    orderItems.push({ food: food.id, name: food.name, image: food.image, quantity, price: food.price });
  }
  if (subtotal < restaurant.minOrder) throw fail(`This restaurant has a ₹${restaurant.minOrder} minimum order.`);
  let discount = 0;
  let code;
  if (couponCode) {
    const coupon = await Coupon.findOne({ code: String(couponCode).toUpperCase(), isActive: true });
    if (!coupon || (coupon.expiresAt && coupon.expiresAt < new Date()) || subtotal < coupon.minOrder) throw fail("The applied coupon is no longer valid.");
    discount = Math.round(Math.min(coupon.discountType === "percentage" ? subtotal * coupon.discountValue / 100 : coupon.discountValue, coupon.maxDiscount, subtotal));
    code = coupon.code;
  }
  const deliveryAddress = `${address.label}: ${address.addressLine}, ${address.city}, ${address.postalCode} · ${address.phone}`;
  const order = new Order({
    customer: req.user.id, restaurant: restaurant.id, items: orderItems, address: address.id,
    deliveryAddress, subtotal, deliveryFee: restaurant.deliveryFee, discount, total: subtotal + restaurant.deliveryFee - discount,
    couponCode: code, paymentMethod, paymentStatus: paymentMethod === "cod" ? "pending" : "pending"
  });
  return { order, restaurant };
}

router.post("/orders", allow("customer"), wrap(async (req, res) => {
  if (req.body.paymentMethod !== "cod") throw fail("Use the online payment endpoint for card and UPI payments.");
  const { order } = await buildOrder(req, "cod");
  await order.save();
  await User.updateOne({ _id: req.user.id }, { $set: { cart: [] } });
  res.status(201).json(order);
}));

router.post("/payments/create", allow("customer"), wrap(async (req, res) => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) throw fail("Online payments are not configured. Choose cash on delivery.", 503);
  const { order } = await buildOrder(req, "razorpay");
  const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  const paymentOrder = await razorpay.orders.create({ amount: Math.round(order.total * 100), currency: "INR", receipt: `order_${order.id}` });
  await order.save();
  await Payment.create({ order: order.id, providerOrderId: paymentOrder.id, amount: order.total });
  res.status(201).json({ orderId: order.id, razorpayOrderId: paymentOrder.id, amount: paymentOrder.amount, currency: paymentOrder.currency, key: process.env.RAZORPAY_KEY_ID });
}));

router.post("/payments/verify", allow("customer"), wrap(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
  if (![razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId].every((v) => typeof v === "string")) throw fail("Payment verification details are incomplete.");
  const payment = await Payment.findOne({ order: orderId, providerOrderId: razorpay_order_id });
  const order = await Order.findOne({ _id: orderId, customer: req.user.id, paymentMethod: "razorpay" });
  if (!payment || !order) throw fail("Payment order not found.", 404);
  const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest();
  const supplied = Buffer.from(razorpay_signature, "hex");
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
    payment.status = "failed";
    order.paymentStatus = "failed";
    await Promise.all([payment.save(), order.save()]);
    throw fail("Payment could not be verified.", 400);
  }
  payment.transactionId = razorpay_payment_id;
  payment.status = "paid";
  order.paymentStatus = "paid";
  await Promise.all([payment.save(), order.save(), User.updateOne({ _id: req.user.id }, { $set: { cart: [] } })]);
  res.json(order);
}));
router.post("/payments/fail", allow("customer"), wrap(async (req, res) => {
  const { orderId, razorpayOrderId, reason } = req.body;
  const [payment, order] = await Promise.all([
    Payment.findOne({ order: orderId, providerOrderId: razorpayOrderId }),
    Order.findOne({ _id: orderId, customer: req.user.id, paymentMethod: "razorpay", paymentStatus: "pending" })
  ]);
  if (!payment || !order) throw fail("Payment order not found.", 404);
  payment.status = "failed";
  payment.failureReason = typeof reason === "string" ? reason.slice(0, 160) : undefined;
  order.paymentStatus = "failed";
  await Promise.all([payment.save(), order.save()]);
  res.json({ success: true });
}));

router.get("/orders/mine", allow("customer"), wrap(async (req, res) => {
  res.json(await Order.find({ customer: req.user.id }).populate("restaurant", "name image").sort({ createdAt: -1 }));
}));
router.post("/orders/:id/reviews", allow("customer"), wrap(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, customer: req.user.id, status: "Delivered" });
  if (!order) throw fail("Only delivered orders can be reviewed.", 403);
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw fail("Rating must be between 1 and 5.");
  const review = await Review.create({ customer: req.user.id, restaurant: order.restaurant, order: order.id, rating, comment: req.body.comment });
  const reviews = await Review.find({ restaurant: order.restaurant });
  await Restaurant.findByIdAndUpdate(order.restaurant, { rating: reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length, reviewCount: reviews.length });
  res.status(201).json(review);
}));

router.get("/owner/restaurant", allow("restaurant_owner"), wrap(async (req, res) => res.json(await Restaurant.findOne({ owner: req.user.id }))));
router.post("/owner/restaurant", allow("restaurant_owner"), wrap(async (req, res) => {
  if (await Restaurant.exists({ owner: req.user.id })) throw fail("You already have a restaurant profile.", 409);
  const { name, address, description, cuisine, image, deliveryFee } = req.body;
  if (!name?.trim() || !address?.trim()) throw fail("Restaurant name and address are required.");
  const restaurant = await Restaurant.create({ owner: req.user.id, name, address, description, cuisine: Array.isArray(cuisine) ? cuisine : String(cuisine || "").split(",").map((s) => s.trim()).filter(Boolean), image, deliveryTime: req.body.deliveryTime || "25–35 min", deliveryFee: Number(deliveryFee) || 0 });
  res.status(201).json(restaurant);
}));
router.patch("/owner/restaurant", allow("restaurant_owner"), wrap(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user.id });
  if (!restaurant) throw fail("Create your restaurant profile first.", 404);
  for (const key of ["name", "description", "image", "address", "deliveryTime", "deliveryFee"]) if (req.body[key] !== undefined) restaurant[key] = req.body[key];
  if (req.body.isOpen !== undefined) restaurant.isOpen = req.body.isOpen === true || req.body.isOpen === "true";
  if (req.body.cuisine !== undefined) restaurant.cuisine = Array.isArray(req.body.cuisine) ? req.body.cuisine : String(req.body.cuisine).split(",").map((s) => s.trim());
  await restaurant.save();
  res.json(restaurant);
}));
router.get("/owner/foods", allow("restaurant_owner"), wrap(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user.id });
  if (!restaurant) return res.json([]);
  res.json(await FoodItem.find({ restaurant: restaurant.id }).sort({ createdAt: -1 }));
}));
router.post("/owner/foods", allow("restaurant_owner"), wrap(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user.id });
  if (!restaurant) throw fail("Create your restaurant profile first.", 404);
  const { name, category, price } = req.body;
  if (!name?.trim() || !category?.trim() || !Number.isFinite(Number(price)) || Number(price) < 1) throw fail("Enter a valid item name, category and price.");
  res.status(201).json(await FoodItem.create({ ...req.body, restaurant: restaurant.id, price: Number(price) }));
}));
router.patch("/owner/foods/:id", allow("restaurant_owner"), wrap(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user.id });
  const food = await FoodItem.findOne({ _id: req.params.id, restaurant: restaurant?.id });
  if (!food) throw fail("Food item not found.", 404);
  for (const key of ["name", "description", "category", "image", "isVeg", "isAvailable", "price"]) if (req.body[key] !== undefined) food[key] = req.body[key];
  await food.save();
  res.json(food);
}));
router.delete("/owner/foods/:id", allow("restaurant_owner"), wrap(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user.id });
  const food = await FoodItem.findOneAndDelete({ _id: req.params.id, restaurant: restaurant?.id });
  if (!food) throw fail("Food item not found.", 404);
  res.json({ success: true });
}));
router.get("/owner/orders", allow("restaurant_owner"), wrap(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user.id });
  res.json(restaurant ? await Order.find({ restaurant: restaurant.id, $or: [{ paymentMethod: "cod" }, { paymentStatus: "paid" }] }).populate("customer", "name phone").sort({ createdAt: -1 }) : []);
}));
router.patch("/owner/orders/:id", allow("restaurant_owner"), wrap(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user.id });
  if (!orderStatuses.includes(req.body.status) || req.body.status === "Cancelled") throw fail("Invalid order status.");
  const order = await Order.findOne({ _id: req.params.id, restaurant: restaurant?.id });
  if (!order) throw fail("Order not found.", 404);
  if (order.paymentMethod === "razorpay" && order.paymentStatus !== "paid") throw fail("This order has not been paid yet.", 409);
  if (order.status === "Delivered" || order.status === "Cancelled" || stepsIndex(req.body.status) !== stepsIndex(order.status) + 1) throw fail("Orders must move forward one status at a time.", 409);
  order.status = req.body.status;
  await order.save();
  res.json(order);
}));
router.get("/owner/dashboard", allow("restaurant_owner"), wrap(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user.id });
  if (!restaurant) return res.json({ revenue: 0, orders: 0, pending: 0, topItems: [] });
  const orders = await Order.find({ restaurant: restaurant.id, $or: [{ paymentMethod: "cod" }, { paymentStatus: "paid" }] });
  const delivered = orders.filter((order) => order.status === "Delivered");
  const counts = {};
  for (const order of orders) for (const item of order.items) counts[item.name] = (counts[item.name] || 0) + item.quantity;
  res.json({ revenue: delivered.reduce((sum, order) => sum + order.total, 0), orders: orders.length, pending: orders.filter((order) => !["Delivered", "Cancelled"].includes(order.status)).length, topItems: Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5) });
}));

router.get("/admin/stats", allow("admin"), wrap(async (_req, res) => {
  const [customers, restaurants, orders, revenue] = await Promise.all([
    User.countDocuments({ role: "customer" }), Restaurant.countDocuments(), Order.countDocuments(),
    Order.aggregate([{ $match: { $or: [{ paymentStatus: "paid" }, { paymentMethod: "cod", status: "Delivered" }] } }, { $group: { _id: null, total: { $sum: "$total" } } }])
  ]);
  res.json({ customers, restaurants, orders, revenue: revenue[0]?.total || 0, pendingRestaurants: await Restaurant.countDocuments({ isApproved: false }) });
}));
router.get("/admin/users", allow("admin"), wrap(async (_req, res) => res.json(await User.find().select("-password -cart").sort({ createdAt: -1 }).limit(200))));
router.patch("/admin/users/:id", allow("admin"), wrap(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw fail("User not found.", 404);
  if (user.role === "admin") throw fail("Admin accounts cannot be changed here.", 403);
  user.isDisabled = Boolean(req.body.isDisabled);
  await user.save();
  res.json({ id: user.id, isDisabled: user.isDisabled });
}));
router.get("/admin/restaurants", allow("admin"), wrap(async (_req, res) => res.json(await Restaurant.find().populate("owner", "name email").sort({ createdAt: -1 }))));
router.patch("/admin/restaurants/:id", allow("admin"), wrap(async (req, res) => {
  const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, { isApproved: Boolean(req.body.isApproved) }, { new: true });
  if (!restaurant) throw fail("Restaurant not found.", 404);
  res.json(restaurant);
}));
router.get("/admin/orders", allow("admin"), wrap(async (_req, res) => res.json(await Order.find().populate("customer", "name email").populate("restaurant", "name").sort({ createdAt: -1 }).limit(300))));
router.patch("/admin/orders/:id", allow("admin"), wrap(async (req, res) => {
  if (!orderStatuses.includes(req.body.status)) throw fail("Invalid order status.");
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!order) throw fail("Order not found.", 404);
  res.json(order);
}));
router.get("/admin/categories", allow("admin"), wrap(async (_req, res) => res.json(await Category.find().sort({ name: 1 }))));
router.post("/admin/categories", allow("admin"), wrap(async (req, res) => {
  if (!req.body.name?.trim()) throw fail("Category name is required.");
  res.status(201).json(await Category.create({ name: req.body.name.trim(), image: req.body.image }));
}));
router.delete("/admin/categories/:id", allow("admin"), wrap(async (req, res) => {
  if (!await Category.findByIdAndDelete(req.params.id)) throw fail("Category not found.", 404);
  res.json({ success: true });
}));
router.get("/admin/coupons", allow("admin"), wrap(async (_req, res) => res.json(await Coupon.find().sort({ createdAt: -1 }))));
router.post("/admin/coupons", allow("admin"), wrap(async (req, res) => {
  const { code, discountValue, discountType, minOrder, maxDiscount, expiresAt, description } = req.body;
  if (!code?.trim() || !Number.isFinite(Number(discountValue)) || Number(discountValue) < 1) throw fail("Enter a coupon code and valid discount.");
  res.status(201).json(await Coupon.create({ code: code.trim().toUpperCase(), discountValue: Number(discountValue), discountType, minOrder: Number(minOrder) || 0, maxDiscount: Number(maxDiscount) || 10000, expiresAt: expiresAt || undefined, description }));
}));
router.patch("/admin/coupons/:id", allow("admin"), wrap(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, { isActive: Boolean(req.body.isActive) }, { new: true });
  if (!coupon) throw fail("Coupon not found.", 404);
  res.json(coupon);
}));

router.post("/uploads/image", allow("restaurant_owner", "admin"), wrap(async (req, res) => {
  const { image } = req.body;
  if (typeof image !== "string" || !/^data:image\/(png|jpe?g|webp);base64,/.test(image) || image.length > 5_500_000) throw fail("Choose a PNG, JPEG or WebP image smaller than 4 MB.");
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) throw fail("Image uploads are not configured. Set up Cloudinary or provide an image URL.", 503);
  cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
  const result = await cloudinary.uploader.upload(image, { folder: "bite-express", resource_type: "image" });
  res.status(201).json({ url: result.secure_url });
}));

module.exports = router;
