const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const app = express();

/* =========================
   BASIC SETTINGS
========================= */
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

/* =========================
   ADMIN BASIC AUTH
========================= */
const ADMIN_USER = "kyraadmin";
const ADMIN_PASS = "KyraMongoPass";

/* =========================
   MONGODB CONNECTION
   (RENDER SAFE)
========================= */
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://kyraadmin:KyraMongoPass@cluster0.kshlktr.mongodb.net/kyra?retryWrites=true&w=majority";

mongoose
  .connect(MONGO_URI, {
    serverSelectionTimeoutMS: 15000
  })
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.error("Mongo error:", err));

/* =========================
   SCHEMA
========================= */
const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String, required: true }
  },
  { versionKey: false }
);

const Product = mongoose.model("Product", productSchema);

/* =========================
   BASIC AUTH MIDDLEWARE
========================= */
function adminAuth(req, res, next) {
  const auth = req.headers.authorization;

  if (!auth) {
    res.set("WWW-Authenticate", "Basic");
    return res.status(401).send("Auth required");
  }

  const [user, pass] = Buffer.from(auth.split(" ")[1], "base64")
    .toString()
    .split(":");

  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    return next();
  }

  return res.status(403).send("Access denied");
}

/* =========================
   ROUTES
========================= */

/* PUBLIC CATALOGUE */
app.get("/", async (req, res) => {
  const products = await Product.find().sort({ _id: -1 });
  res.render("index", { products });
});

/* ADMIN PAGE */
app.get("/admin", adminAuth, async (req, res) => {
  const products = await Product.find().sort({ _id: -1 });
  res.render("admin", { products });
});

/* ADD PRODUCT */
app.post("/admin/add", adminAuth, async (req, res) => {
  const { title, price, image } = req.body;

  if (!title || !price || !image) {
    return res.redirect("/admin");
  }

  await Product.create({ title, price, image });
  res.redirect("/admin");
});

/* DELETE PRODUCT */
app.post("/admin/delete/:id", adminAuth, async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.redirect("/admin");
});

/* =========================
   SERVER START (RENDER SAFE)
========================= */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server running on port", PORT);
});
