require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const rateLimit = require("express-rate-limit");
const routes = require("./src/routes");

const app = express();
if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is required. Add a long random secret to backend/.env.");
  process.exit(1);
}
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "6mb" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }));
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api", routes);
app.use((err, _req, res, _next) => {
  const status = err.status || (err.name === "ValidationError" || err.name === "CastError" ? 400 : err.code === 11000 ? 409 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ message: err.message || "Something went wrong." });
});

const port = process.env.PORT || 4000;
mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bite-express")
  .then(() => app.listen(port, () => console.log(`Bite Express API listening on ${port}`)))
  .catch((error) => {
    console.error("Could not connect to MongoDB:", error.message);
    process.exit(1);
  });
