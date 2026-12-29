const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const authRoutes = require("./routes/authRoutes");
const propertyRoutes = require("./routes/propertyRoutes");
const favoriteRoutes = require("./routes/favoriteRoutes");
const inquiryRoutes = require("./routes/inquiryRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const { getPlatformStats } = require("./controllers/statsController");

const app = express();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ extended: true, limit: "12mb" }));

// Serve uploaded images
app.use("/uploads", express.static(uploadsDir));

// Serve Frontend static files so everything runs smoothly from one server
const frontendDir = path.join(__dirname, "../../Frontend");
if (fs.existsSync(frontendDir)) {
  app.use(express.static(frontendDir));
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "GharKhoji Nepal API is running"
  });
});

// Image upload endpoint (accepts base64 data URLs safely without extra dependencies)
app.post("/api/upload", (req, res) => {
  try {
    const { dataUrl, filename } = req.body || {};
    if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
      return res.status(400).json({
        success: false,
        message: "Please upload a valid image file (PNG, JPG, WebP)."
      });
    }

    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({
        success: false,
        message: "Unsupported image format. Use PNG, JPG, or WebP."
      });
    }

    const ext = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
    const buffer = Buffer.from(match[2], "base64");

    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: "Image size must be under 5 MB."
      });
    }

    const safeBase = String(filename || "room")
      .replace(/[^a-z0-9-_]/gi, "")
      .slice(0, 24) || "room";
    const storedName = `${Date.now()}-${safeBase}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    fs.writeFileSync(path.join(uploadsDir, storedName), buffer);

    return res.status(201).json({
      success: true,
      url: `/uploads/${storedName}`
    });
  } catch (error) {
    console.error("Upload error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to upload image."
    });
  }
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/inquiries", inquiryRoutes);
app.use("/api/reviews", reviewRoutes);
app.get("/api/stats", getPlatformStats);

// Error handler
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error"
  });
});

// 404 for unknown API routes
app.use("/api", (_req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found."
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`GharKhoji server running at http://localhost:${PORT}`);
});
