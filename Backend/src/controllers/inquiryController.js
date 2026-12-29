const prisma = require("../config/prisma");

exports.createInquiry = async (req, res) => {
  try {
    const { propertyId, message, type = "MESSAGE", preferredVisitDate } = req.body;

    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: "Property ID is required."
      });
    }

    if (!message || String(message).trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: "Please write a short message (at least 5 characters)."
      });
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, title: true, ownerId: true }
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found."
      });
    }

    if (property.ownerId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot send an inquiry to your own listing."
      });
    }

    const cleanType = type === "VISIT_REQUEST" ? "VISIT_REQUEST" : "MESSAGE";
    let visitDate = null;
    if (cleanType === "VISIT_REQUEST" && preferredVisitDate) {
      const parsed = new Date(preferredVisitDate);
      if (!Number.isNaN(parsed.getTime())) visitDate = parsed;
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        propertyId: property.id,
        senderId: req.user.id,
        receiverId: property.ownerId,
        type: cleanType,
        message: String(message).trim().slice(0, 1000),
        preferredVisitDate: visitDate
      },
      include: {
        property: { select: { id: true, title: true, location: true, price: true, image: true } },
        receiver: { select: { id: true, name: true, phone: true } }
      }
    });

    return res.status(201).json({
      success: true,
      message:
        cleanType === "VISIT_REQUEST"
          ? "Visit request sent to the house owner!"
          : "Message sent to the house owner!",
      inquiry
    });
  } catch (error) {
    console.error("Create inquiry error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send inquiry."
    });
  }
};

exports.getReceivedInquiries = async (req, res) => {
  try {
    const inquiries = await prisma.inquiry.findMany({
      where: { receiverId: req.user.id },
      include: {
        property: {
          select: { id: true, title: true, location: true, price: true, image: true, status: true }
        },
        sender: {
          select: { id: true, name: true, email: true, phone: true, role: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    const unreadCount = inquiries.filter((i) => !i.read).length;
    const pendingCount = inquiries.filter((i) => i.status === "PENDING").length;

    return res.json({
      success: true,
      unreadCount,
      pendingCount,
      inquiries
    });
  } catch (error) {
    console.error("Get received inquiries error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load inquiries."
    });
  }
};

exports.getSentInquiries = async (req, res) => {
  try {
    const inquiries = await prisma.inquiry.findMany({
      where: { senderId: req.user.id },
      include: {
        property: {
          select: { id: true, title: true, location: true, price: true, image: true, status: true }
        },
        receiver: {
          select: { id: true, name: true, phone: true, email: true, verified: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return res.json({
      success: true,
      inquiries
    });
  } catch (error) {
    console.error("Get sent inquiries error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load your sent inquiries."
    });
  }
};

exports.updateInquiry = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reply, read } = req.body;

    const existing = await prisma.inquiry.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Inquiry not found."
      });
    }

    if (existing.receiverId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You can only respond to inquiries for your own properties."
      });
    }

    const data = { read: true };
    if (typeof read === "boolean") data.read = read;

    if (reply && String(reply).trim()) {
      data.reply = String(reply).trim().slice(0, 1000);
      data.repliedAt = new Date();
      if (!status) data.status = "REPLIED";
    }

    if (status && ["PENDING", "REPLIED", "ACCEPTED", "DECLINED"].includes(status.toUpperCase())) {
      data.status = status.toUpperCase();
    }

    const updated = await prisma.inquiry.update({
      where: { id },
      data,
      include: {
        property: { select: { id: true, title: true, location: true, price: true } },
        sender: { select: { id: true, name: true, email: true, phone: true } }
      }
    });

    return res.json({
      success: true,
      message: "Inquiry updated!",
      inquiry: updated
    });
  } catch (error) {
    console.error("Update inquiry error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update inquiry."
    });
  }
};
