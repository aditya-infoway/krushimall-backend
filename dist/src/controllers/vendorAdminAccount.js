import bcrypt from "bcryptjs";
import prisma from "../lib/prisma.js";
const TEXT_FIELDS = [
    "name",
    "ownerName",
    "mobile",
    "alternateMobile",
    "gstNumber",
    "panNumber",
    "country",
    "state",
    "district",
    "city",
    "pincode",
    "address",
];
// never return password
const select = {
    id: true,
    vendorCode: true,
    name: true,
    ownerName: true,
    email: true,
    mobile: true,
    alternateMobile: true,
    gstNumber: true,
    panNumber: true,
    country: true,
    state: true,
    district: true,
    city: true,
    pincode: true,
    address: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
};
const pickText = (body) => {
    const data = {};
    for (const key of TEXT_FIELDS) {
        if (body[key] !== undefined)
            data[key] = String(body[key] ?? "").trim() || null;
    }
    if (data.country === null)
        data.country = "India";
    return data;
};
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const handleError = (res, error, message) => {
    console.error(error);
    if (error.code === "P2002")
        return fail(res, 400, "Email already exists");
    return fail(res, 500, message);
};
export const createVendorAdmin = async (req, res) => {
    try {
        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();
        const password = String(req.body.password || "");
        const data = pickText(req.body);
        if (!data.name || !data.ownerName || !data.mobile || !email)
            return fail(res, 400, "Name, owner name, mobile and email are required");
        if (password.length < 6)
            return fail(res, 400, "Password must be at least 6 characters");
        const hashed = await bcrypt.hash(password, 10);
        const vendorAdmin = await prisma.$transaction(async (tx) => {
            const created = await tx.vendorAdmin.create({
                data: {
                    ...data,
                    email,
                    password: hashed,
                    createdById: req.user?.id ?? null,
                },
            });
            return tx.vendorAdmin.update({
                where: { id: created.id },
                data: { vendorCode: `VND${String(created.id).padStart(4, "0")}` },
                select,
            });
        });
        return res.status(201).json({ success: true, data: vendorAdmin });
    }
    catch (error) {
        return handleError(res, error, "Failed to create vendor admin");
    }
};
export const getVendorAdmins = async (req, res) => {
    try {
        const search = String(req.query.search || "").trim();
        const status = String(req.query.status || "");
        const where = {};
        if (status === "active")
            where.isActive = true;
        if (status === "inactive")
            where.isActive = false;
        if (search) {
            where.OR = ["name", "ownerName", "email", "mobile", "vendorCode"].map((field) => ({ [field]: { contains: search, mode: "insensitive" } }));
        }
        const [data, total, active] = await Promise.all([
            prisma.vendorAdmin.findMany({ where, select, orderBy: { id: "desc" } }),
            prisma.vendorAdmin.count(),
            prisma.vendorAdmin.count({ where: { isActive: true } }),
        ]);
        return res.json({
            success: true,
            data,
            counts: { total, active, inactive: total - active },
        });
    }
    catch (error) {
        return handleError(res, error, "Failed to fetch vendor admins");
    }
};
export const getVendorAdminById = async (req, res) => {
    try {
        const data = await prisma.vendorAdmin.findUnique({
            where: { id: Number(req.params.id) },
            select,
        });
        if (!data)
            return fail(res, 404, "Vendor admin not found");
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error, "Failed to fetch vendor admin");
    }
};
export const updateVendorAdmin = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.vendorAdmin.findUnique({ where: { id } });
        if (!existing)
            return fail(res, 404, "Vendor admin not found");
        const data = pickText(req.body);
        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();
        if (email)
            data.email = email;
        // blank password keeps the old one
        if (req.body.password) {
            if (String(req.body.password).length < 6)
                return fail(res, 400, "Password must be at least 6 characters");
            data.password = await bcrypt.hash(String(req.body.password), 10);
        }
        const updated = await prisma.vendorAdmin.update({
            where: { id },
            data,
            select,
        });
        return res.json({ success: true, data: updated });
    }
    catch (error) {
        return handleError(res, error, "Failed to update vendor admin");
    }
};
export const updateVendorAdminStatus = async (req, res) => {
    try {
        if (typeof req.body.isActive !== "boolean")
            return fail(res, 400, "isActive must be true or false");
        const data = await prisma.vendorAdmin.update({
            where: { id: Number(req.params.id) },
            data: { isActive: req.body.isActive },
            select,
        });
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error, "Failed to update status");
    }
};
//# sourceMappingURL=vendorAdminAccount.js.map