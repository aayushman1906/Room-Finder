const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const {
  getFavorites,
  toggleFavorite
} = require("../controllers/favoriteController");

router.get("/", auth, getFavorites);
router.post("/:propertyId", auth, toggleFavorite);

module.exports = router;
