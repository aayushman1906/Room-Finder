const prisma = require("../config/prisma");

exports.upsertReview = async (req, res) => {
  try {
    const { propertyId } = req.params;
    const rating = Number(req.body.rating);
    const comment = (req.body.comment || "").trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5 stars."
      });
    }

    if (comment.length < 5) {
      return res.status(400).json({
        success: false,
        message: "Please write a brief review (at least 5 characters)."
      });
    }

    const property = await prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found."
      });
    }

    if (property.ownerId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "Owners cannot review their own property."
      });
    }

    const review = await prisma.review.upsert({
      where: {
        propertyId_userId: {
          propertyId,
          userId: req.user.id
        }
      },
      update: {
        rating,
        comment: comment.slice(0, 600)
      },
      create: {
        propertyId,
        userId: req.user.id,
        rating,
        comment: comment.slice(0, 600)
      },
      include: {
        user: { select: { id: true, name: true, avatar: true, role: true } }
      }
    });

    return res.status(201).json({
      success: true,
      message: "Thank you for your review!",
      review
    });
  } catch (error) {
    console.error("Upsert review error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save review."
    });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    const review = await prisma.review.findUnique({ where: { id } });

    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }

    if (review.userId !== req.user.id && req.user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own review."
      });
    }

    await prisma.review.delete({ where: { id } });
    return res.json({ success: true, message: "Review deleted." });
  } catch (error) {
    console.error("Delete review error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete review." });
  }
};
