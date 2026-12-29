const prisma = require("../config/prisma");

const ALLOWED_TYPES = [
  "Single Room",
  "Room & Kitchen",
  "Flat",
  "Apartment",
  "House",
  "Hostel"
];

const ALLOWED_STATUS = ["AVAILABLE", "RESERVED", "RENTED"];
const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&auto=format&fit=crop";

const OWNER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  bio: true,
  avatar: true,
  verified: true,
  createdAt: true
};

const formatProperty = (prop, favSet = new Set()) => {
  const ratings = prop.reviews || [];
  const reviewCount = ratings.length;
  const avgRating =
    reviewCount > 0
      ? Number(
          (ratings.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1)
        )
      : null;

  const { reviews, ...rest } = prop;
  return {
    ...rest,
    image: rest.image || (rest.images && rest.images[0]) || DEFAULT_IMAGE,
    images:
      rest.images && rest.images.length > 0
        ? rest.images
        : [rest.image || DEFAULT_IMAGE],
    avgRating,
    reviewCount,
    isFavorited: favSet.has(prop.id)
  };
};

const sanitizeStringArray = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val
      .map((s) => String(s || "").trim())
      .filter(Boolean)
      .slice(0, 20);
  }
  if (typeof val === "string") {
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);
  }
  return [];
};

exports.createProperty = async (req, res) => {
  try {
    const {
      title,
      description,
      price,
      deposit,
      electricityNote,
      location,
      city,
      district,
      address,
      latitude,
      longitude,
      type,
      bedrooms,
      bathrooms,
      floor,
      areaSqFt,
      furnishing,
      tenantPref,
      availableFrom,
      amenities,
      images,
      image,
      phone
    } = req.body;

    if (!title || String(title).trim().length < 4) {
      return res.status(400).json({
        success: false,
        message: "Please provide a clear property title (at least 4 characters)."
      });
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid monthly rent in NPR."
      });
    }

    if (!location || !String(location).trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter the neighborhood / area location."
      });
    }

    if (!description || String(description).trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: "Please provide a helpful description (at least 10 characters)."
      });
    }

    const cleanImages = sanitizeStringArray(images);
    const coverImage =
      (image && String(image).trim()) || cleanImages[0] || DEFAULT_IMAGE;
    if (!cleanImages.includes(coverImage)) {
      cleanImages.unshift(coverImage);
    }

    // Update owner's phone if provided and currently blank
    if (phone && String(phone).trim() && !req.user.phone) {
      await prisma.user.update({
        where: { id: req.user.id },
        data: { phone: String(phone).trim() }
      });
    }

    const resolvedCity = String(city || location).trim();
    const cleanType = ALLOWED_TYPES.includes(type) ? type : "Single Room";

    const property = await prisma.property.create({
      data: {
        title: String(title).trim(),
        description: String(description).trim(),
        price: Math.round(numericPrice),
        deposit: Math.max(0, Math.round(Number(deposit) || 0)),
        electricityNote: String(electricityNote || "Separate Meter").trim(),
        location: String(location).trim(),
        city: resolvedCity,
        district: String(district || resolvedCity).trim(),
        address: address ? String(address).trim() : null,
        latitude: latitude ? Number(latitude) : null,
        longitude: longitude ? Number(longitude) : null,
        type: cleanType,
        bedrooms: Math.max(0, Number(bedrooms) || 1),
        bathrooms: Math.max(0, Number(bathrooms) || 1),
        floor: String(floor || "Ground").trim(),
        areaSqFt: areaSqFt ? Math.max(0, Number(areaSqFt)) : null,
        furnishing: String(furnishing || "Unfurnished").trim(),
        tenantPref: String(tenantPref || "Any").trim(),
        availableFrom: String(availableFrom || "Immediate").trim(),
        amenities: sanitizeStringArray(amenities),
        images: cleanImages,
        image: coverImage,
        ownerId: req.user.id
      },
      include: {
        owner: { select: OWNER_PUBLIC_SELECT },
        reviews: { select: { rating: true } }
      }
    });

    return res.status(201).json({
      success: true,
      message: "Property published successfully!",
      property: formatProperty(property)
    });
  } catch (error) {
    console.error("Create property error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to publish property."
    });
  }
};

exports.getAllProperties = async (req, res) => {
  try {
    const {
      q,
      city,
      district,
      type,
      minPrice,
      maxPrice,
      furnishing,
      tenantPref,
      amenities,
      status,
      featured,
      sort = "newest",
      page = "1",
      limit = "9"
    } = req.query;

    const where = {};

    if (q && q.trim()) {
      const term = q.trim();
      where.OR = [
        { title: { contains: term, mode: "insensitive" } },
        { description: { contains: term, mode: "insensitive" } },
        { location: { contains: term, mode: "insensitive" } },
        { city: { contains: term, mode: "insensitive" } },
        { district: { contains: term, mode: "insensitive" } },
        { address: { contains: term, mode: "insensitive" } }
      ];
    }

    if (city && city.trim() && city.toLowerCase() !== "all") {
      where.OR = [
        ...(where.OR || []),
        { city: { contains: city.trim(), mode: "insensitive" } },
        { location: { contains: city.trim(), mode: "insensitive" } },
        { district: { contains: city.trim(), mode: "insensitive" } }
      ];
      if (q && q.trim()) {
        const qTerm = q.trim();
        const cTerm = city.trim();
        delete where.OR;
        where.AND = [
          {
            OR: [
              { title: { contains: qTerm, mode: "insensitive" } },
              { description: { contains: qTerm, mode: "insensitive" } },
              { location: { contains: qTerm, mode: "insensitive" } },
              { city: { contains: qTerm, mode: "insensitive" } },
              { district: { contains: qTerm, mode: "insensitive" } }
            ]
          },
          {
            OR: [
              { city: { contains: cTerm, mode: "insensitive" } },
              { location: { contains: cTerm, mode: "insensitive" } },
              { district: { contains: cTerm, mode: "insensitive" } }
            ]
          }
        ];
      }
    }

    if (district && district.trim()) {
      where.district = { contains: district.trim(), mode: "insensitive" };
    }

    if (type && type.trim() && !["all", "room type"].includes(type.trim().toLowerCase())) {
      where.type = { equals: type.trim(), mode: "insensitive" };
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice && Number(minPrice) > 0) where.price.gte = Number(minPrice);
      if (maxPrice && Number(maxPrice) > 0) where.price.lte = Number(maxPrice);
    }

    if (furnishing && furnishing.trim() && furnishing.toLowerCase() !== "all") {
      where.furnishing = { equals: furnishing.trim(), mode: "insensitive" };
    }

    if (tenantPref && tenantPref.trim() && tenantPref.toLowerCase() !== "all") {
      where.tenantPref = {
        in: [tenantPref.trim(), "Any"]
      };
    }

    if (amenities && amenities.trim()) {
      const list = sanitizeStringArray(amenities);
      if (list.length > 0) {
        where.amenities = { hasEvery: list };
      }
    }

    if (status && ALLOWED_STATUS.includes(status.toUpperCase())) {
      where.status = status.toUpperCase();
    } else if (req.query.includeRented !== "true") {
      where.status = { in: ["AVAILABLE", "RESERVED"] };
    }

    if (featured === "true") {
      where.featured = true;
    }

    let orderBy = { createdAt: "desc" };
    if (sort === "price_asc") orderBy = { price: "asc" };
    else if (sort === "price_desc") orderBy = { price: "desc" };
    else if (sort === "popular") orderBy = { views: "desc" };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (pageNum - 1) * limitNum;

    const [total, properties, userFavs] = await Promise.all([
      prisma.property.count({ where }),
      prisma.property.findMany({
        where,
        include: {
          owner: { select: OWNER_PUBLIC_SELECT },
          reviews: { select: { rating: true } }
        },
        orderBy,
        skip,
        take: limitNum
      }),
      req.user
        ? prisma.favorite.findMany({
            where: { userId: req.user.id },
            select: { propertyId: true }
          })
        : Promise.resolve([])
    ]);

    const favSet = new Set(userFavs.map((f) => f.propertyId));

    return res.json({
      success: true,
      count: properties.length,
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      properties: properties.map((p) => formatProperty(p, favSet))
    });
  } catch (error) {
    console.error("Get properties error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch properties."
    });
  }
};

exports.getMyProperties = async (req, res) => {
  try {
    const properties = await prisma.property.findMany({
      where: { ownerId: req.user.id },
      include: {
        reviews: { select: { rating: true } },
        _count: {
          select: {
            favorites: true,
            inquiries: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    const stats = {
      total: properties.length,
      available: properties.filter((p) => p.status === "AVAILABLE").length,
      reserved: properties.filter((p) => p.status === "RESERVED").length,
      rented: properties.filter((p) => p.status === "RENTED").length,
      totalViews: properties.reduce((sum, p) => sum + (p.views || 0), 0),
      totalFavorites: properties.reduce((sum, p) => sum + (p._count?.favorites || 0), 0),
      totalInquiries: properties.reduce((sum, p) => sum + (p._count?.inquiries || 0), 0)
    };

    return res.json({
      success: true,
      stats,
      properties: properties.map((p) => ({
        ...formatProperty(p),
        favoritesCount: p._count?.favorites || 0,
        inquiriesCount: p._count?.inquiries || 0
      }))
    });
  } catch (error) {
    console.error("Get my properties error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load your listings."
    });
  }
};

exports.getPropertyById = async (req, res) => {
  try {
    const { id } = req.params;
    const shouldCountView = req.query.trackView !== "false";

    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Property not found."
      });
    }

    if (shouldCountView && (!req.user || req.user.id !== existing.ownerId)) {
      await prisma.property.update({
        where: { id },
        data: { views: { increment: 1 } }
      });
    }

    const [property, similar, fav] = await Promise.all([
      prisma.property.findUnique({
        where: { id },
        include: {
          owner: {
            select: {
              ...OWNER_PUBLIC_SELECT,
              _count: { select: { properties: true } }
            }
          },
          reviews: {
            include: {
              user: { select: { id: true, name: true, avatar: true, role: true } }
            },
            orderBy: { createdAt: "desc" }
          },
          _count: {
            select: { favorites: true, inquiries: true }
          }
        }
      }),
      prisma.property.findMany({
        where: {
          id: { not: id },
          status: "AVAILABLE",
          OR: [{ city: existing.city }, { type: existing.type }]
        },
        include: {
          owner: { select: { id: true, name: true, verified: true } },
          reviews: { select: { rating: true } }
        },
        take: 3,
        orderBy: { views: "desc" }
      }),
      req.user
        ? prisma.favorite.findUnique({
            where: { userId_propertyId: { userId: req.user.id, propertyId: id } }
          })
        : Promise.resolve(null)
    ]);

    const favSet = new Set(fav ? [id] : []);
    const formatted = formatProperty(property, favSet);
    formatted.reviews = property.reviews;
    formatted.favoritesCount = property._count?.favorites || 0;
    formatted.inquiriesCount = property._count?.inquiries || 0;

    return res.json({
      success: true,
      property: formatted,
      similar: similar.map((s) => formatProperty(s))
    });
  } catch (error) {
    console.error("Get property error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch property details."
    });
  }
};

exports.updateProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.property.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Property not found."
      });
    }

    if (existing.ownerId !== req.user.id && req.user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own listings."
      });
    }

    const data = {};
    const {
      title,
      description,
      price,
      deposit,
      electricityNote,
      location,
      city,
      district,
      address,
      latitude,
      longitude,
      type,
      bedrooms,
      bathrooms,
      floor,
      areaSqFt,
      furnishing,
      tenantPref,
      status,
      availableFrom,
      amenities,
      images,
      image
    } = req.body;

    if (title !== undefined) data.title = String(title).trim();
    if (description !== undefined) data.description = String(description).trim();
    if (price !== undefined && Number(price) > 0) data.price = Math.round(Number(price));
    if (deposit !== undefined) data.deposit = Math.max(0, Math.round(Number(deposit) || 0));
    if (electricityNote !== undefined) data.electricityNote = String(electricityNote).trim();
    if (location !== undefined) data.location = String(location).trim();
    if (city !== undefined) data.city = String(city).trim();
    if (district !== undefined) data.district = String(district).trim();
    if (address !== undefined) data.address = address ? String(address).trim() : null;
    if (latitude !== undefined) data.latitude = latitude ? Number(latitude) : null;
    if (longitude !== undefined) data.longitude = longitude ? Number(longitude) : null;
    if (type !== undefined && ALLOWED_TYPES.includes(type)) data.type = type;
    if (bedrooms !== undefined) data.bedrooms = Math.max(0, Number(bedrooms) || 1);
    if (bathrooms !== undefined) data.bathrooms = Math.max(0, Number(bathrooms) || 1);
    if (floor !== undefined) data.floor = String(floor).trim();
    if (areaSqFt !== undefined) data.areaSqFt = areaSqFt ? Math.max(0, Number(areaSqFt)) : null;
    if (furnishing !== undefined) data.furnishing = String(furnishing).trim();
    if (tenantPref !== undefined) data.tenantPref = String(tenantPref).trim();
    if (status !== undefined && ALLOWED_STATUS.includes(String(status).toUpperCase())) {
      data.status = String(status).toUpperCase();
    }
    if (availableFrom !== undefined) data.availableFrom = String(availableFrom).trim();
    if (amenities !== undefined) data.amenities = sanitizeStringArray(amenities);

    if (images !== undefined) {
      const cleanImages = sanitizeStringArray(images);
      if (cleanImages.length > 0) {
        data.images = cleanImages;
        data.image = image ? String(image).trim() : cleanImages[0];
      }
    } else if (image !== undefined && String(image).trim()) {
      data.image = String(image).trim();
    }

    const updated = await prisma.property.update({
      where: { id },
      data,
      include: {
        owner: { select: OWNER_PUBLIC_SELECT },
        reviews: { select: { rating: true } }
      }
    });

    return res.json({
      success: true,
      message: "Property updated successfully!",
      property: formatProperty(updated)
    });
  } catch (error) {
    console.error("Update property error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update property."
    });
  }
};

exports.deleteProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.property.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Property not found."
      });
    }

    if (existing.ownerId !== req.user.id && req.user.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own listings."
      });
    }

    await prisma.property.delete({ where: { id } });

    return res.json({
      success: true,
      message: "Property deleted successfully."
    });
  } catch (error) {
    console.error("Delete property error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete property."
    });
  }
};
