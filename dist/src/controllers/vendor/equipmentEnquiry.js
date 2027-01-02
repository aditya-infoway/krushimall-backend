import prisma from "../../lib/prisma.js";
const getVendorId = (req) => Number(req.vendor?.vendorId);
const fail = (res, status, message) => res.status(status).json({ success: false, message });
// enquiry tabhi milegi jab equipment is vendor ka ho
const findOwnEnquiry = async (req) => {
    const id = Number(req.params.id);
    const vendorId = getVendorId(req);
    if (!Number.isInteger(id) || !vendorId)
        return null;
    return prisma.equipmentEnquiry.findFirst({
        where: { id, equipment: { is: { vendorId } } },
        include: { equipment: true },
    });
};
// ─── CREATE (public) ───────────────────────────────────────
export const createEquipmentEnquiry = async (req, res) => {
    try {
        const { equipmentId, fullName, email, mobile, state, city, address, pincode } = req.body;
        if (!equipmentId)
            return fail(res, 400, "Equipment is required.");
        if (!fullName)
            return fail(res, 400, "Full name is required.");
        if (!email)
            return fail(res, 400, "Email is required.");
        if (!mobile)
            return fail(res, 400, "Mobile number is required.");
        if (!state)
            return fail(res, 400, "State is required.");
        if (!city)
            return fail(res, 400, "City is required.");
        if (!/^[0-9]{10}$/.test(mobile))
            return fail(res, 400, "Please enter a valid 10 digit mobile number.");
        if (pincode && !/^[0-9]{6}$/.test(pincode))
            return fail(res, 400, "Please enter a valid 6 digit pincode.");
        const equipment = await prisma.equipmentVariant.findUnique({
            where: { id: Number(equipmentId) },
        });
        if (!equipment)
            return fail(res, 404, "Equipment not found.");
        const enquiry = await prisma.equipmentEnquiry.create({
            data: {
                equipmentId: Number(equipmentId),
                fullName: fullName.trim(),
                email: email.trim(),
                mobile: mobile.trim(),
                state: state.trim(),
                city: city.trim(),
                address: address?.trim() || null,
                pincode: pincode?.trim() || null,
            },
        });
        return res.status(201).json({
            success: true,
            message: "Enquiry submitted successfully.",
            data: enquiry,
        });
    }
    catch (error) {
        console.error("Create equipment enquiry error:", error);
        return fail(res, 500, "Failed to submit enquiry.");
    }
};
// ─── LIST (sirf apni) ──────────────────────────────────────
export const getVendorEquipmentEnquiries = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        if (!vendorId)
            return fail(res, 401, "Vendor not authenticated");
        const enquiries = await prisma.equipmentEnquiry.findMany({
            where: { equipment: { is: { vendorId } } },
            include: { equipment: true },
            orderBy: { createdAt: "desc" },
        });
        return res.json({ success: true, data: enquiries });
    }
    catch (error) {
        console.error("Get vendor equipment enquiries error:", error);
        return fail(res, 500, "Error fetching enquiries.");
    }
};
// koi aur route purana naam use kare to bhi filtered list hi mile
export const getEquipmentEnquiries = getVendorEquipmentEnquiries;
// ─── SINGLE ────────────────────────────────────────────────
export const getEquipmentEnquiry = async (req, res) => {
    // "/vendor" request yahan aa jaye to list de do
    if (req.params.id === "vendor")
        return getVendorEquipmentEnquiries(req, res);
    try {
        const enquiry = await findOwnEnquiry(req);
        if (!enquiry)
            return fail(res, 404, "Enquiry not found.");
        return res.json({ success: true, data: enquiry });
    }
    catch (error) {
        console.error("Get equipment enquiry error:", error);
        return fail(res, 500, "Error fetching enquiry.");
    }
};
// ─── UPDATE ────────────────────────────────────────────────
export const updateEquipmentEnquiry = async (req, res) => {
    try {
        const enquiry = await findOwnEnquiry(req);
        if (!enquiry)
            return fail(res, 404, "Enquiry not found.");
        const { mobile, pincode } = req.body;
        if (mobile && !/^[0-9]{10}$/.test(mobile))
            return fail(res, 400, "Please enter a valid 10 digit mobile number.");
        if (pincode && !/^[0-9]{6}$/.test(pincode))
            return fail(res, 400, "Please enter a valid 6 digit pincode.");
        const data = {};
        ["fullName", "email", "mobile", "state", "city", "status"].forEach((k) => {
            if (req.body[k] !== undefined)
                data[k] = String(req.body[k]).trim();
        });
        ["address", "pincode"].forEach((k) => {
            if (req.body[k] !== undefined)
                data[k] = req.body[k]?.trim() || null;
        });
        const updated = await prisma.equipmentEnquiry.update({
            where: { id: enquiry.id },
            data,
        });
        return res.json({
            success: true,
            message: "Enquiry updated successfully.",
            data: updated,
        });
    }
    catch (error) {
        console.error("Update equipment enquiry error:", error);
        return fail(res, 500, "Error updating enquiry.");
    }
};
// ─── DELETE ────────────────────────────────────────────────
export const deleteEquipmentEnquiry = async (req, res) => {
    try {
        const enquiry = await findOwnEnquiry(req);
        if (!enquiry)
            return fail(res, 404, "Enquiry not found.");
        await prisma.equipmentEnquiry.delete({ where: { id: enquiry.id } });
        return res.json({ success: true, message: "Enquiry deleted successfully." });
    }
    catch (error) {
        console.error("Delete equipment enquiry error:", error);
        return fail(res, 500, "Error deleting enquiry.");
    }
};
//# sourceMappingURL=equipmentEnquiry.js.map