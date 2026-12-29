const prisma = require("../config/prisma");

exports.getPlatformStats = async (_req, res) => {
  try {
    const [totalProperties, availableProperties, totalOwners, totalUsers, citiesRaw] =
      await Promise.all([
        prisma.property.count(),
        prisma.property.count({ where: { status: "AVAILABLE" } }),
        prisma.user.count({ where: { role: "OWNER" } }),
        prisma.user.count(),
        prisma.property.groupBy({
          by: ["city"],
          _count: { city: true },
          orderBy: { _count: { city: "desc" } },
          take: 8
        })
      ]);

    return res.json({
      success: true,
      stats: {
        totalProperties,
        availableProperties,
        totalOwners,
        totalUsers,
        citiesCovered: citiesRaw.length,
        popularCities: citiesRaw.map((c) => ({
          city: c.city,
          count: c._count.city
        }))
      }
    });
  } catch (error) {
    console.error("Stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load platform stats."
    });
  }
};
