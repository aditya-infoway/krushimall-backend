import prisma from "../../lib/prisma.js";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_STATUS = ["NEW", "READ", "RESOLVED"];
// ---------- POST /api/contact ----------
// AUTH required (verifyWebToken). Review ki tarah, login user hi bhej sakta hai.
export const createContactMessage = async (req, res) => {
    try {
        const userId = req.user.id;
        const { name, email, phone, subject, message } = req.body;
        const cleanName = String(name ?? "").trim();
        const cleanEmail = String(email ?? "").trim().toLowerCase();
        const cleanPhone = String(phone ?? "").trim();
        const cleanSubject = String(subject ?? "").trim();
        const cleanMessage = String(message ?? "").trim();
        if (!cleanName) {
            return res
                .status(400)
                .json({ success: false, message: "Name is required" });
        }
        if (cleanName.length > 80) {
            return res
                .status(400)
                .json({ success: false, message: "Name is too long" });
        }
        if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
            return res
                .status(400)
                .json({ success: false, message: "Valid email is required" });
        }
        if (cleanPhone && !/^[+()\d\s-]{7,20}$/.test(cleanPhone)) {
            return res
                .status(400)
                .json({ success: false, message: "Enter a valid phone number" });
        }
        if (cleanSubject.length > 150) {
            return res
                .status(400)
                .json({ success: false, message: "Subject is too long" });
        }
        if (cleanMessage.length < 10) {
            return res.status(400).json({
                success: false,
                message: "Message must be at least 10 characters",
            });
        }
        if (cleanMessage.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Message must be at most 2000 characters",
            });
        }
        const saved = await prisma.contactMessage.create({
            data: {
                webUserId: userId,
                name: cleanName,
                email: cleanEmail,
                phone: cleanPhone || null,
                subject: cleanSubject || null,
                message: cleanMessage,
            },
            select: { id: true },
        });
        return res.status(201).json({
            success: true,
            message: "Thank you! We will get back to you soon.",
            id: saved.id,
        });
    }
    catch (error) {
        console.error("createContactMessage error:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to send message" });
    }
};
// ---------- GET /api/contact?page=1&limit=20&status=NEW ----------
// ADMIN panel ke liye (verifyToken)
export const getContactMessages = async (req, res) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
        const status = String(req.query.status ?? "").toUpperCase();
        const where = {};
        if (ALLOWED_STATUS.includes(status)) {
            where.status = status;
        }
        const [messages, total] = await Promise.all([
            prisma.contactMessage.findMany({
                where,
                orderBy: { id: "desc" },
                skip: (page - 1) * limit,
                take: limit,
                include: {
                    webUser: { select: { id: true, name: true } },
                },
            }),
            prisma.contactMessage.count({ where }),
        ]);
        return res.status(200).json({
            success: true,
            messages,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
        });
    }
    catch (error) {
        console.error("getContactMessages error:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch messages" });
    }
};
// ---------- PATCH /api/contact/:id/status ----------
// ADMIN: body { status: "NEW" | "READ" | "RESOLVED" }
export const updateContactStatus = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const status = String(req.body.status ?? "").toUpperCase();
        if (!Number.isInteger(id) || id <= 0) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid message id" });
        }
        if (!ALLOWED_STATUS.includes(status)) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid status" });
        }
        const existing = await prisma.contactMessage.findUnique({
            where: { id },
            select: { id: true },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Message not found" });
        }
        const updated = await prisma.contactMessage.update({
            where: { id },
            data: { status },
        });
        return res.status(200).json({ success: true, message: updated });
    }
    catch (error) {
        console.error("updateContactStatus error:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to update status" });
    }
};
//# sourceMappingURL=contact.js.map