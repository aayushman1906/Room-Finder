require("dotenv").config();
const bcrypt = require("bcrypt");
const prisma = require("../src/config/prisma");

async function main() {
  console.log("Seeding GharKhoji Nepal database...");

  const existingProps = await prisma.property.count();
  if (existingProps > 0) {
    console.log(`Database already has ${existingProps} properties. Skipping seed.`);
    return;
  }

  const passwordHash = await bcrypt.hash("Demo@1234", 10);

  const owner1 = await prisma.user.upsert({
    where: { email: "ram.owner@gharkhoji.np" },
    update: {},
    create: {
      name: "Ram Bahadur Sharma",
      email: "ram.owner@gharkhoji.np",
      phone: "9841223344",
      password: passwordHash,
      role: "OWNER",
      bio: "Verified property owner in Kathmandu & Lalitpur with clean, family-friendly homes and direct support.",
      verified: true
    }
  });

  const owner2 = await prisma.user.upsert({
    where: { email: "sita.owner@gharkhoji.np" },
    update: {},
    create: {
      name: "Sita Gurung",
      email: "sita.owner@gharkhoji.np",
      phone: "9856011223",
      password: passwordHash,
      role: "OWNER",
      bio: "Hosting cozy rooms and apartments across Pokhara Lakeside and New Baneshwor. No broker fees.",
      verified: true
    }
  });

  const renter1 = await prisma.user.upsert({
    where: { email: "aayush.renter@gharkhoji.np" },
    update: {},
    create: {
      name: "Aayush Thapa",
      email: "aayush.renter@gharkhoji.np",
      phone: "9813445566",
      password: passwordHash,
      role: "RENTER",
      bio: "Software engineering student looking for quiet rooms near IT hubs in Kathmandu."
    }
  });

  const listings = [
    {
      title: "Sunny 2BHK Apartment in New Baneshwor",
      description:
        "Spacious and sunlit 2BHK apartment located 3 minutes from Baneshwor Chowk. Comes with modular kitchen, 24/7 water supply (boring + Melamchi), solar backup, dedicated bike/car parking, and a private balcony facing the quiet inner street. Ideal for families or working professionals.",
      price: 26000,
      deposit: 26000,
      electricityNote: "Separate Sub-meter (Rs. 12/unit)",
      location: "New Baneshwor",
      city: "Kathmandu",
      district: "Kathmandu",
      address: "Shankhamul Road, Ward 31, New Baneshwor",
      latitude: 27.6881,
      longitude: 85.3352,
      type: "Apartment",
      bedrooms: 2,
      bathrooms: 2,
      floor: "3rd Floor",
      areaSqFt: 980,
      furnishing: "Semi-Furnished",
      tenantPref: "Family",
      status: "AVAILABLE",
      availableFrom: "Immediate",
      amenities: ["WiFi", "Parking", "Kitchen", "Hot Water", "Balcony", "Water Supply", "Solar Backup"],
      images: [
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&auto=format&fit=crop"
      ],
      image: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&auto=format&fit=crop",
      views: 184,
      featured: true,
      ownerId: owner1.id
    },
    {
      title: "Cozy Furnished Studio near Lakeside",
      description:
        "Peaceful fully furnished studio room just a 5-minute walk from Fewa Lake. Includes high-speed fiber WiFi, attached bathroom with geyser, study desk, queen bed, and rooftop access with mountain views. Electricity and drinking water included.",
      price: 13500,
      deposit: 10000,
      electricityNote: "Included in Rent",
      location: "Lakeside",
      city: "Pokhara",
      district: "Kaski",
      address: "Street 14, Baidam, Lakeside",
      latitude: 28.2096,
      longitude: 83.9596,
      type: "Single Room",
      bedrooms: 1,
      bathrooms: 1,
      floor: "2nd Floor",
      areaSqFt: 360,
      furnishing: "Fully Furnished",
      tenantPref: "Working Professionals",
      status: "AVAILABLE",
      availableFrom: "Immediate",
      amenities: ["WiFi", "Attached Bathroom", "Furnished", "Hot Water", "Balcony", "Laundry"],
      images: [
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&auto=format&fit=crop"
      ],
      image: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&auto=format&fit=crop",
      views: 142,
      featured: true,
      ownerId: owner2.id
    },
    {
      title: "Modern 1BHK Flat in Jawalakhel",
      description:
        "Clean and quiet 1BHK flat near Jawalakhel Zoo & St. Xavier's School. Features bright living space, granite kitchen counter, attached bath, scooter parking, and filtered drinking water. Walking distance to buses, cafés, and supermarkets.",
      price: 18500,
      deposit: 18500,
      electricityNote: "Separate Meter",
      location: "Jawalakhel",
      city: "Lalitpur",
      district: "Lalitpur",
      address: "Near Ekantakuna Rd, Jawalakhel",
      latitude: 27.6733,
      longitude: 85.3123,
      type: "Flat",
      bedrooms: 1,
      bathrooms: 1,
      floor: "1st Floor",
      areaSqFt: 620,
      furnishing: "Semi-Furnished",
      tenantPref: "Any",
      status: "AVAILABLE",
      availableFrom: "Immediate",
      amenities: ["WiFi", "Parking", "Kitchen", "Attached Bathroom", "Water Supply", "CCTV"],
      images: [
        "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=1200&auto=format&fit=crop"
      ],
      image: "https://images.unsplash.com/photo-1484154218962-a197022b5858?w=1200&auto=format&fit=crop",
      views: 129,
      featured: true,
      ownerId: owner1.id
    },
    {
      title: "Affordable Student Room & Kitchen in Kirtipur",
      description:
        "Budget-friendly room with separate kitchen slab right next to Tribhuvan University gate. Quiet study environment, reliable WiFi, morning sunlight, and rooftop terrace. Ideal for TU students or exam preparation.",
      price: 7500,
      deposit: 5000,
      electricityNote: "Separate Sub-meter",
      location: "Naya Bazar, Kirtipur",
      city: "Kathmandu",
      district: "Kathmandu",
      address: "Near TU Gate, Kirtipur Municipality",
      latitude: 27.6782,
      longitude: 85.2784,
      type: "Room & Kitchen",
      bedrooms: 1,
      bathrooms: 1,
      floor: "2nd Floor",
      areaSqFt: 300,
      furnishing: "Unfurnished",
      tenantPref: "Students",
      status: "AVAILABLE",
      availableFrom: "Immediate",
      amenities: ["WiFi", "Kitchen", "Water Supply", "Balcony"],
      images: [
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&auto=format&fit=crop"
      ],
      image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&auto=format&fit=crop",
      views: 96,
      featured: false,
      ownerId: owner2.id
    },
    {
      title: "Spacious Family House Floor in Bhaktapur",
      description:
        "Full 3-bedroom ground floor of a newly built earthquake-resistant house near Suryabinayak. Large courtyard, car parking for 1 SUV + bikes, lush garden, constant water supply, and peaceful neighborhood away from traffic.",
      price: 29000,
      deposit: 50000,
      electricityNote: "Separate NEA Meter",
      location: "Suryabinayak",
      city: "Bhaktapur",
      district: "Bhaktapur",
      address: "Ward 6, Near Suryabinayak Temple Road",
      latitude: 27.6656,
      longitude: 85.4278,
      type: "House",
      bedrooms: 3,
      bathrooms: 2,
      floor: "Ground Floor",
      areaSqFt: 1450,
      furnishing: "Unfurnished",
      tenantPref: "Family",
      status: "AVAILABLE",
      availableFrom: "Next Month",
      amenities: ["Parking", "Kitchen", "Water Supply", "CCTV", "Solar Backup", "Pet Friendly"],
      images: [
        "https://images.unsplash.com/photo-1494526585095-c41746248156?w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&auto=format&fit=crop"
      ],
      image: "https://images.unsplash.com/photo-1494526585095-c41746248156?w=1200&auto=format&fit=crop",
      views: 78,
      featured: false,
      ownerId: owner1.id
    },
    {
      title: "Bright Single Room in Bharatpur",
      description:
        "Clean tiled single room with big windows and attached bathroom in Narayangarh, Bharatpur. Close to hospitals, banks, and main highway bus stop. Ceiling fan, inverter backup, and RO drinking water provided.",
      price: 6500,
      deposit: 5000,
      electricityNote: "Separate Sub-meter",
      location: "Narayangarh",
      city: "Chitwan",
      district: "Chitwan",
      address: "Lions Chowk, Bharatpur-1",
      latitude: 27.6833,
      longitude: 84.4333,
      type: "Single Room",
      bedrooms: 1,
      bathrooms: 1,
      floor: "1st Floor",
      areaSqFt: 240,
      furnishing: "Unfurnished",
      tenantPref: "Any",
      status: "AVAILABLE",
      availableFrom: "Immediate",
      amenities: ["WiFi", "Attached Bathroom", "Water Supply", "Parking"],
      images: [
        "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&auto=format&fit=crop"
      ],
      image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&auto=format&fit=crop",
      views: 64,
      featured: false,
      ownerId: owner2.id
    },
    {
      title: "Girls-Only Safe Hostel Room in Putalisadak",
      description:
        "Well-managed girls hostel room with 24/7 security guard, CCTV, nutritious morning & evening meals available, high-speed WiFi, hot shower, and quiet reading hall. Walking distance to Padma Kanya Campus and coaching centers.",
      price: 11000,
      deposit: 5000,
      electricityNote: "Included in Rent",
      location: "Putalisadak",
      city: "Kathmandu",
      district: "Kathmandu",
      address: "Near Star Mall, Putalisadak",
      latitude: 27.7058,
      longitude: 85.3219,
      type: "Hostel",
      bedrooms: 1,
      bathrooms: 1,
      floor: "2nd Floor",
      areaSqFt: 280,
      furnishing: "Fully Furnished",
      tenantPref: "Female Only",
      status: "AVAILABLE",
      availableFrom: "Immediate",
      amenities: ["WiFi", "Furnished", "Hot Water", "CCTV", "Laundry", "Water Supply"],
      images: [
        "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1200&auto=format&fit=crop"
      ],
      image: "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=1200&auto=format&fit=crop",
      views: 118,
      featured: false,
      ownerId: owner2.id
    },
    {
      title: "Minimalist 2BHK Flat near Jhamsikhel",
      description:
        "Tastefully renovated 2BHK flat tucked in a calm lane near Jhamsikhel cafés. Wooden parquet bedrooms, modern bathroom fittings, spacious balcony, dedicated fiber line, and gated bike parking. Ready to move in.",
      price: 34000,
      deposit: 34000,
      electricityNote: "Separate Meter",
      location: "Jhamsikhel",
      city: "Lalitpur",
      district: "Lalitpur",
      address: "Sanepa Height Rd, Jhamsikhel",
      latitude: 27.6795,
      longitude: 85.3082,
      type: "Apartment",
      bedrooms: 2,
      bathrooms: 2,
      floor: "2nd Floor",
      areaSqFt: 1120,
      furnishing: "Fully Furnished",
      tenantPref: "Working Professionals",
      status: "AVAILABLE",
      availableFrom: "Immediate",
      amenities: ["WiFi", "Parking", "Kitchen", "Furnished", "Hot Water", "Balcony", "CCTV", "Laundry"],
      images: [
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&auto=format&fit=crop"
      ],
      image: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&auto=format&fit=crop",
      views: 156,
      featured: true,
      ownerId: owner1.id
    }
  ];

  const created = [];
  for (const data of listings) {
    created.push(await prisma.property.create({ data }));
  }

  // Seed one favorite, one inquiry, and two reviews
  await prisma.favorite.create({
    data: { userId: renter1.id, propertyId: created[0].id }
  });

  await prisma.inquiry.create({
    data: {
      propertyId: created[0].id,
      senderId: renter1.id,
      receiverId: owner1.id,
      type: "VISIT_REQUEST",
      message: "Namaste! I am interested in this 2BHK apartment. Could I visit this Saturday around 11 AM?",
      preferredVisitDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      status: "PENDING"
    }
  });

  await prisma.review.create({
    data: {
      propertyId: created[0].id,
      userId: renter1.id,
      rating: 5,
      comment: "Clean building, polite owner, and great natural light in the morning. Exactly as pictured!"
    }
  });

  await prisma.review.create({
    data: {
      propertyId: created[1].id,
      userId: renter1.id,
      rating: 5,
      comment: "Super quiet area near Lakeside with fast WiFi. Great value for remote workers."
    }
  });

  console.log(`Seeded ${created.length} properties, 3 demo accounts, inquiry, favorite, and reviews.`);
  console.log("Demo accounts (password for all: Demo@1234):");
  console.log("  Owner:  ram.owner@gharkhoji.np");
  console.log("  Owner:  sita.owner@gharkhoji.np");
  console.log("  Renter: aayush.renter@gharkhoji.np");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
