const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const {
  createInquiry,
  getReceivedInquiries,
  getSentInquiries,
  updateInquiry
} = require("../controllers/inquiryController");

router.post("/", auth, createInquiry);
router.get("/received", auth, getReceivedInquiries);
router.get("/sent", auth, getSentInquiries);
router.put("/:id", auth, updateInquiry);

module.exports = router;
