const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  bio: true,
  avatar: true,
  verified: true,
  createdAt: true
};

const signToken = (user) =>
  jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.register = async (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    const email = (req.body.email || "").trim().toLowerCase();
    const phone = (req.body.phone || "").trim() || null;
    const password = req.body.password || "";
    const rawRole = (req.body.role || "RENTER").toUpperCase();
    const role = rawRole === "OWNER" ? "OWNER" : "RENTER";

    if (name.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Full name must be at least 2 characters."
      });
    }

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long."
      });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        password: hashedPassword,
        role
      },
      select: USER_SELECT
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: "Account created successfully!",
      token,
      user
    });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create account. Please try again."
    });
  }
};

exports.login = async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const password = req.body.password || "";

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const token = signToken(user);
    const { password: _removed, ...safeUser } = user;

    return res.json({
      success: true,
      message: "Logged in successfully!",
      token,
      user: safeUser
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to log in. Please try again."
    });
  }
};

exports.me = async (req, res) => {
  try {
    const [favoritesCount, propertiesCount, unreadInquiriesCount, sentInquiriesCount] =
      await Promise.all([
        prisma.favorite.count({ where: { userId: req.user.id } }),
        prisma.property.count({ where: { ownerId: req.user.id } }),
        prisma.inquiry.count({ where: { receiverId: req.user.id, read: false } }),
        prisma.inquiry.count({ where: { senderId: req.user.id } })
      ]);

    return res.json({
      success: true,
      user: req.user,
      counts: {
        favorites: favoritesCount,
        properties: propertiesCount,
        unreadInquiries: unreadInquiriesCount,
        sentInquiries: sentInquiriesCount
      }
    });
  } catch (error) {
    console.error("Me error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load profile."
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, bio, currentPassword, newPassword, role } = req.body;
    const data = {};

    if (typeof name === "string" && name.trim().length >= 2) {
      data.name = name.trim();
    }
    if (typeof phone === "string") {
      data.phone = phone.trim() || null;
    }
    if (typeof bio === "string") {
      data.bio = bio.trim().slice(0, 400) || null;
    }
    if (role && ["RENTER", "OWNER"].includes(role.toUpperCase())) {
      data.role = role.toUpperCase();
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: "Please enter your current password to set a new password."
        });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: "New password must be at least 6 characters long."
        });
      }
      const existing = await prisma.user.findUnique({ where: { id: req.user.id } });
      const ok = await bcrypt.compare(currentPassword, existing.password);
      if (!ok) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect."
        });
      }
      data.password = await bcrypt.hash(newPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: USER_SELECT
    });

    const token = signToken(updated);

    return res.json({
      success: true,
      message: "Profile updated successfully!",
      token,
      user: updated
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update profile."
    });
  }
};
