require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { User, Restaurant, FoodItem, Category, Coupon } = require("./src/models");

const categoryNames = ["Pizza", "Burgers", "Biryani", "Indian meals", "Chinese food", "Desserts", "Beverages", "Fast food"];
const sampleRestaurants = [
  {
    name: "The Saffron Table", description: "Comforting Indian classics, slow-cooked with a little extra love.",
    cuisine: ["Indian meals", "Biryani"], address: "12 Indiranagar Main Road, Bengaluru", deliveryTime: "25–35 min", deliveryFee: 299,
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",
    foods: [
      ["Hyderabadi Dum Biryani", "Fragrant basmati rice, slow-cooked spices and a crisp onion finish.", "Biryani", 329, "photo-1563379091339-03246963d51a", false],
      ["Paneer Tikka Masala", "Smoky paneer in a buttery tomato and cashew gravy.", "Indian meals", 279, "photo-1631452180519-c014fe946bc7", true],
      ["Dal Makhani", "Black lentils simmered overnight, finished with cream.", "Indian meals", 229, "photo-1546833999-b9f581a1996d", true]
    ]
  },
  {
    name: "Little Italy Social", description: "Hand-stretched dough, happy little bubbles and generous toppings.",
    cuisine: ["Pizza", "Fast food"], address: "44 Church Street, Bengaluru", deliveryTime: "20–30 min", deliveryFee: 199,
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",
    foods: [
      ["Margherita, the Classic", "Basil, mozzarella and slow-simmered tomato on a hand-stretched base.", "Pizza", 349, "photo-1513104890138-7c749659a591", true],
      ["Truffle Mushroom Pizza", "Roasted mushrooms, mozzarella and a whisper of truffle oil.", "Pizza", 429, "photo-1571407970349-bc81e7e96d47", true],
      ["Garlic Knots", "Golden, buttery knots with fresh herbs and parmesan.", "Fast food", 159, "photo-1619531040576-f9416740661c", true]
    ]
  },
  {
    name: "Bao & Beyond", description: "Big wok energy, small-batch sauces and seriously good noodles.",
    cuisine: ["Chinese food", "Fast food"], address: "8 Koramangala 5th Block, Bengaluru", deliveryTime: "30–40 min", deliveryFee: 249,
    image: "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80",
    foods: [
      ["Chilli Garlic Noodles", "Wok-tossed noodles, crunchy vegetables and a garlic-chilli kick.", "Chinese food", 259, "photo-1585032226651-759b368d7246", true],
      ["Crispy Chilli Chicken", "Crisp, sticky, a little spicy, with just enough sesame.", "Chinese food", 319, "photo-1525755662778-989d0524087e", false],
      ["Veg Spring Rolls", "Golden little parcels with a sweet chilli dip.", "Fast food", 179, "photo-1544025162-d76694265947", true]
    ]
  },
  {
    name: "Buttercup Bakehouse", description: "Small-batch bakes, big celebration energy. Every day deserves cake.",
    cuisine: ["Desserts", "Beverages"], address: "21 Jayanagar 4th Block, Bengaluru", deliveryTime: "20–30 min", deliveryFee: 149,
    image: "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=900&q=80",
    foods: [
      ["Chocolate Fudge Cake", "Dark chocolate, soft crumb and a little ganache on top.", "Desserts", 229, "photo-1578985545062-69928b1d9587", true],
      ["Strawberry Cheesecake", "Creamy baked cheesecake with a bright berry swirl.", "Desserts", 249, "photo-1533134242443-d4fd215305ad", true],
      ["Cold Coffee", "Slow-brewed coffee, chilled milk and a cloud of foam.", "Beverages", 149, "photo-1461023058943-07fcbe16d735", true]
    ]
  },
  {
    name: "Sunday Smash", description: "Juicy, griddled-to-order burgers and golden, crispy fries.",
    cuisine: ["Burgers", "Fast food"], address: "17 HSR Layout Sector 2, Bengaluru", deliveryTime: "20–30 min", deliveryFee: 199,
    image: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80",
    foods: [
      ["Double Smash Cheeseburger", "Two juicy patties, melty cheddar, pickles and our house sauce.", "Burgers", 329, "photo-1568901346375-23c9450c58cd", false],
      ["Crispy Chickpea Burger", "A crunchy chickpea patty, bright slaw and creamy herb dressing.", "Burgers", 249, "photo-1520072959219-c595dc870360", true]
    ]
  }
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bite-express");
  await Category.bulkWrite(categoryNames.map((name) => ({ updateOne: { filter: { name }, update: { $setOnInsert: { name } }, upsert: true } })));

  let admin = await User.findOne({ role: "admin" });
  if (!admin && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    if (process.env.ADMIN_PASSWORD.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
    admin = await User.create({
      name: "Bite Express Admin", email: process.env.ADMIN_EMAIL.toLowerCase(),
      password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12), role: "admin"
    });
    console.log(`Created admin account: ${admin.email}`);
  }
  if (!admin) console.log("Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env to create the first admin account.");

  if (admin && !await Restaurant.exists({ name: "The Saffron Table" })) {
    for (const sample of sampleRestaurants) {
      const { foods, ...details } = sample;
      const restaurant = await Restaurant.create({ ...details, owner: admin.id, isApproved: true, rating: 4.7, reviewCount: 86 });
      await FoodItem.insertMany(foods.map(([name, description, category, price, photo, isVeg]) => ({
        restaurant: restaurant.id, name, description, category, price, isVeg, isAvailable: true,
        image: `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=700&q=80`
      })));
    }
    console.log("Added five sample restaurants and fourteen menu items.");
  }

  await Coupon.updateOne(
    { code: "WELCOME" },
    { $setOnInsert: { code: "WELCOME", description: "A warm welcome to your first order", discountType: "percentage", discountValue: 15, minOrder: 399, maxDiscount: 150, isActive: true } },
    { upsert: true }
  );
  console.log("Categories and WELCOME coupon are ready.");
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Seed failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
