import prisma from "../lib/prisma.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
export const vendorAdminLogin = async (req, res) => {
    try {
        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();
        const { password, platform } = req.body;
        const vendorAdmin = await prisma.vendorAdmin.findUnique({
            where: { email },
        });
        if (!vendorAdmin) {
            return res.status(401).json({ message: "Vendor admin not found" });
        }
        const isPasswordValid = await bcrypt.compare(password, vendorAdmin.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Invalid password" });
        }
        // inactive accounts cannot log in
        if (!vendorAdmin.isActive) {
            return res.status(403).json({
                message: "Your account is inactive. Contact superadmin.",
            });
        }
        const token = jwt.sign({
            id: vendorAdmin.id,
            email: vendorAdmin.email,
            name: vendorAdmin.name,
            role: "vendorAdmin",
        }, process.env.JWT_SECRET, { expiresIn: platform === "app" ? "365d" : "8h" });
        const { password: _password, ...user } = vendorAdmin;
        return res.json({ token, user });
    }
    catch (error) {
        console.error(error);
        return res
            .status(500)
            .json({ success: false, message: "Something went wrong." });
    }
};
const EDITABLE = [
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
const profileSelect = {
    id: true,
    vendorCode: true,
    email: true,
    name: true,
    ownerName: true,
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
};
export const getVendorAdminProfile = async (req, res) => {
    try {
        const data = await prisma.vendorAdmin.findUnique({
            where: { id: req.vendor.vendorId }, // from token only
            select: profileSelect,
        });
        return res.json({ success: true, data });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to load profile" });
    }
};
export const updateVendorAdminProfile = async (req, res) => {
    try {
        const data = {};
        for (const key of EDITABLE) {
            if (req.body[key] !== undefined) {
                data[key] = String(req.body[key] ?? "").trim() || null;
            }
        }
        for (const key of ["name", "ownerName", "mobile"]) {
            if (key in data && !data[key]) {
                return res.status(400).json({ message: `${key} is required` });
            }
        }
        if (data.country === null)
            data.country = "India";
        const updated = await prisma.vendorAdmin.update({
            where: { id: req.vendor.vendorId },
            data,
            select: profileSelect,
        });
        return res.json({ success: true, data: updated });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to update profile" });
    }
};
//# sourceMappingURL=vendorAdmin.js.map