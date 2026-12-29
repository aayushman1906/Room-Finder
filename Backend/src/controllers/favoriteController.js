const prisma = require("../config/prisma");

exports.getFavorites = async (req, res) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user.id },
      include: {
        property: {
          include: {
            owner: { select: { id: true, name: true, phone: true, verified: true } },
            reviews: { select: { rating: true } }
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    const properties = favorites.map((f) => {
      const ratings = f.property.reviews || [];
      const avgRating =
        ratings.length > 0
          ? Number(
              (ratings.reduce((s, r) => s + r.rating, 0) / ratings.length).toFixed(1)
            )
          : null;
      const { reviews, ...rest } = f.property;
      return {
        ...rest,
        avgRating,
        reviewCount: ratings.length,
        isFavorited: true,
        savedAt: f.createdAt
      };
    });

    return res.json({
      success: true,
      count: properties.length,
      properties
    });
  } catch (error) {
    console.error("Get favorites error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load saved rooms."
    });
  }
};

exports.toggleFavorite = async (req, res) => {
  try {
    const { propertyId } = req.params;

    const property = await prisma.property.findUnique({ where: { id: propertyId } });
    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found."
      });
    }

    const existing = await prisma.favorite.findUnique({
      where: {
        userId_propertyId: {
          userId: req.user.id,
          propertyId
        }
      }
    });

    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      return res.json({
        success: true,
        saved: false,
        message: "Removed from saved rooms."
      });
    }

    await prisma.favorite.create({
      data: {
        userId: req.user.id,
        propertyId
      }
    });

    return res.status(201).json({
      success: true,
      saved: true,
      message: "Saved to your favorites!"
    });
  } catch (error) {
    console.error("Toggle favorite error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update favorites."
    });
  }
};
