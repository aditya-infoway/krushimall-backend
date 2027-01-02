import bcrypt from "bcryptjs";
import prisma from "../lib/prisma.js";
const REQUIRED = ["name", "ownerName", "email", "mobile"];
const FIELDS = [
    ...REQUIRED,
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
const buildData = (body) => {
    const data = {};
    for (const key of FIELDS) {
        if (body[key] === undefined)
            continue;
        data[key] = String(body[key] ?? "").trim() || null;
    }
    if (data.email)
        data.email = data.email.toLowerCase();
    if (data.gstNumber)
        data.gstNumber = data.gstNumber.toUpperCase();
    if (data.panNumber)
        data.panNumber = data.panNumber.toUpperCase();
    if (data.country === null)
        data.country = "India";
    return data;
};
const validate = (data, password) => {
    if (data.email && !/^\S+@\S+\.\S+$/.test(data.email))
        return "Invalid email";
    if (data.mobile && !/^\+?\d{7,15}$/.test(data.mobile))
        return "Invalid mobile number";
    if (password && String(password).length < 6)
        return "Password must be at least 6 characters";
    return null;
};
const findCompanyId = async (value) => {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0)
        return null;
    const company = await prisma.company.findUnique({
        where: { id },
        select: { id: true },
    });
    return company?.id ?? null;
};
const withoutPassword = ({ password, ...rest }) => rest;
const fail = (res, error) => {
    if (error.code === "P2002")
        return res.status(409).json({ message: "Email already exists" });
    if (error.code === "P2025")
        return res.status(404).json({ message: "Franchise not found" });
    console.error(error);
    return res.status(500).json({ message: "Something went wrong." });
};
export const createFranchise = async (req, res) => {
    try {
        const body = req.body ?? {};
        const data = buildData(body);
        if (REQUIRED.some((key) => !data[key]) || !body.password) {
            return res.status(400).json({
                message: "Name, owner name, email, mobile and password are required",
            });
        }
        const invalid = validate(data, body.password);
        if (invalid)
            return res.status(400).json({ message: invalid });
        const companyId = await findCompanyId(body.companyId);
        if (!companyId)
            return res.status(400).json({ message: "Select a valid company" });
        data.companyId = companyId;
        data.password = await bcrypt.hash(String(body.password), 10);
        data.createdById = req.user.id;
        const row = await prisma.$transaction(async (tx) => {
            const created = await tx.franchise.create({ data });
            return tx.franchise.update({
                where: { id: created.id },
                data: { franchiseCode: `FRN${String(created.id).padStart(4, "0")}` },
            });
        });
        return res
            .status(201)
            .json({ message: "Franchise created", data: withoutPassword(row) });
    }
    catch (error) {
        return fail(res, error);
    }
};
export const getFranchises = async (req, res) => {
    try {
        const search = String(req.query.search ?? "").trim();
        const status = String(req.query.status ?? "");
        const where = {};
        if (status === "active")
            where.isActive = true;
        if (status === "inactive")
            where.isActive = false;
        if (search) {
            where.OR = [
                "franchiseCode",
                "name",
                "ownerName",
                "email",
                "mobile",
                "city",
            ].map((key) => ({ [key]: { contains: search, mode: "insensitive" } }));
        }
        const [rows, total, active] = await Promise.all([
            prisma.franchise.findMany({ where, orderBy: { id: "desc" } }),
            prisma.franchise.count(),
            prisma.franchise.count({ where: { isActive: true } }),
        ]);
        return res.json({
            data: rows.map(withoutPassword),
            counts: { total, active, inactive: total - active },
        });
    }
    catch (error) {
        return fail(res, error);
    }
};
export const getFranchise = async (req, res) => {
    try {
        const row = await prisma.franchise.findUnique({
            where: { id: Number(req.params.id) || 0 },
        });
        if (!row)
            return res.status(404).json({ message: "Franchise not found" });
        return res.json({ data: withoutPassword(row) });
    }
    catch (error) {
        return fail(res, error);
    }
};
export const updateFranchise = async (req, res) => {
    try {
        const body = req.body ?? {};
        const data = buildData(body);
        if (REQUIRED.some((key) => data[key] === null)) {
            return res
                .status(400)
                .json({ message: "Required fields cannot be empty" });
        }
        const invalid = validate(data, body.password);
        if (invalid)
            return res.status(400).json({ message: invalid });
        if (body.companyId !== undefined) {
            const companyId = await findCompanyId(body.companyId);
            if (!companyId)
                return res.status(400).json({ message: "Select a valid company" });
            data.companyId = companyId;
        }
        // blank password = keep the old one
        if (body.password)
            data.password = await bcrypt.hash(String(body.password), 10);
        // ← ADD THIS: allow status update from the edit form
        if (typeof body.isActive === "boolean") {
            data.isActive = body.isActive;
        }
        const row = await prisma.franchise.update({
            where: { id: Number(req.params.id) || 0 },
            data,
        });
        return res.json({
            message: "Franchise updated",
            data: withoutPassword(row),
        });
    }
    catch (error) {
        return fail(res, error);
    }
};
export const updateFranchiseStatus = async (req, res) => {
    try {
        const { isActive } = req.body ?? {};
        if (typeof isActive !== "boolean") {
            return res
                .status(400)
                .json({ message: "isActive must be true or false" });
        }
        const row = await prisma.franchise.update({
            where: { id: Number(req.params.id) || 0 },
            data: { isActive },
        });
        return res.json({ message: "Status updated", data: withoutPassword(row) });
    }
    catch (error) {
        return fail(res, error);
    }
};
export const updateMyFranchise = async (req, res) => {
    try {
        const data = buildData(req.body ?? {});
        delete data.email; // login ID, only superadmin changes it
        if (REQUIRED.some((key) => data[key] === null))
            return res
                .status(400)
                .json({ message: "Required fields cannot be empty" });
        const invalid = validate(data);
        if (invalid)
            return res.status(400).json({ message: invalid });
        const row = await prisma.franchise.update({
            where: { id: myId(req) },
            data,
        });
        return res.json({ message: "Profile updated", data: withoutPassword(row) });
    }
    catch (error) {
        return fail(res, error);
    }
};
// ---------- franchise's own profile ----------
const PREFIX_FOR = [
    "BATTERY_PURCHASE",
    "BATTERY_SALES",
    "TYRE_PURCHASE",
    "TYRE_SALES",
    "IRRIGATION_PURCHASE",
    "IRRIGATION_SALES",
    "IMPLEMENT_PURCHASE",
    "CASH_PAYMENT",
    "BANK_PAYMENT",
    "CASH_RECEIPT",
    "BANK_RECEIPT",
    "CONTRA",
    "IMPLEMENT_QUOTATION",
    "IMPLEMENT_SALES",
];
const myId = (req) => Number(req.franchise?.id) || 0;
export const getMyFranchise = async (req, res) => {
    try {
        const row = await prisma.franchise.findUnique({ where: { id: myId(req) } });
        if (!row)
            return res.status(404).json({ message: "Franchise not found" });
        return res.json({ data: withoutPassword(row) });
    }
    catch (error) {
        return fail(res, error);
    }
};
export const getPrefixes = async (req, res) => {
    try {
        const data = await prisma.profilePrefix.findMany({
            where: { franchiseId: myId(req) },
            orderBy: { prefixFor: "asc" },
        });
        return res.json({ data });
    }
    catch (error) {
        return fail(res, error);
    }
};
export const savePrefix = async (req, res) => {
    try {
        const prefixFor = String(req.body.prefixFor || "");
        const prefix = String(req.body.prefix || "")
            .trim()
            .toUpperCase();
        const franchiseId = myId(req);
        if (!franchiseId)
            return res.status(401).json({ message: "Unauthorized" });
        if (!PREFIX_FOR.includes(prefixFor) || !/^[A-Z0-9-]{1,10}$/.test(prefix))
            return res
                .status(400)
                .json({ message: "Select a type and enter a valid prefix" });
        const data = await prisma.profilePrefix.upsert({
            where: { prefixFor_franchiseId: { prefixFor, franchiseId } },
            update: { prefix },
            create: { prefixFor, prefix, franchiseId },
        });
        return res.json({ data });
    }
    catch (error) {
        return fail(res, error);
    }
};
//# sourceMappingURL=franchise.js.map