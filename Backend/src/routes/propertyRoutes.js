const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const { optionalAuth } = require("../middleware/authMiddleware");
const {
  createProperty,
  getAllProperties,
  getMyProperties,
  getPropertyById,
  updateProperty,
  deleteProperty
} = require("../controllers/propertyController");

router.get("/owner/my", auth, getMyProperties);
router.get("/", optionalAuth, getAllProperties);
router.get("/:id", optionalAuth, getPropertyById);
router.post("/", auth, createProperty);
router.put("/:id", auth, updateProperty);
router.delete("/:id", auth, deleteProperty);

module.exports = router;
