const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const {
  upsertReview,
  deleteReview
} = require("../controllers/reviewController");

router.post("/:propertyId", auth, upsertReview);
router.delete("/:id", auth, deleteReview);

module.exports = router;
