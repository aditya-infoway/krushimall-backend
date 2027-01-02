import prisma from "../../lib/prisma.js";
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const serverError = (res, label, error) => {
    console.error(label, error);
    return fail(res, 500, "Something went wrong.");
};
function computeFollowupStage(latest) {
    if (!latest?.nextScheduledDate)
        return "PENDING";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const date = new Date(latest.nextScheduledDate);
    date.setHours(0, 0, 0, 0);
    return date < today ? "DELAY" : "ATTEND";
}
const followupData = (body) => ({
    nextScheduledDate: body.nextScheduledDate
        ? new Date(body.nextScheduledDate)
        : null,
    callTime: body.callTime,
    callResponse: body.callResponse,
    discussion: body.discussion,
});
// ==================== CUSTOMER (login required) ====================
export const createServiceEnquiry = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId)
            return fail(res, 401, "Please log in to send an enquiry.");
        const { vendorId, customerName, phone, email, vehicle, problem, preferredDate } = req.body;
        if (!vendorId || !customerName?.trim() || !problem?.trim()) {
            return fail(res, 400, "Name and problem are required.");
        }
        if (!/^\+?[\d\s-]{10,}$/.test(String(phone || "").trim())) {
            return fail(res, 400, "Please enter a valid phone number.");
        }
        const vendor = await prisma.webVendor.findFirst({
            where: {
                id: Number(vendorId),
                vendorType: { equals: "Service", mode: "insensitive" },
                status: "ACTIVE",
                isVerified: true,
            },
            select: { id: true },
        });
        if (!vendor)
            return fail(res, 404, "Service center not found.");
        const enquiry = await prisma.serviceEnquiry.create({
            data: {
                vendorId: vendor.id,
                userId,
                fullName: customerName.trim(),
                mobileNumber: String(phone).trim(),
                email: email?.trim() || null,
                vehicle: vehicle?.trim() || null,
                message: problem.trim(),
                preferredDate: preferredDate ? new Date(preferredDate) : null,
            },
        });
        return res.status(201).json({ success: true, data: enquiry });
    }
    catch (error) {
        return serverError(res, "Create service enquiry:", error);
    }
};
// ==================== VENDOR: ENQUIRIES ====================
export const getServiceEnquiries = async (req, res) => {
    try {
        const vendorId = req.vendor?.vendorId;
        if (!vendorId)
            return fail(res, 401, "Vendor not authenticated");
        const enquiries = await prisma.serviceEnquiry.findMany({
            where: { vendorId },
            include: { followUps: { orderBy: { createdAt: "desc" }, take: 1 } },
            orderBy: { createdAt: "desc" },
        });
        const data = enquiries.map((e) => ({
            ...e,
            followupStage: computeFollowupStage(e.followUps[0]),
        }));
        return res.json({ success: true, data });
    }
    catch (error) {
        return serverError(res, "Get service enquiries:", error);
    }
};
export const getServiceEnquiry = async (req, res) => {
    try {
        const vendorId = req.vendor?.vendorId;
        if (!vendorId)
            return fail(res, 401, "Vendor not authenticated");
        const enquiry = await prisma.serviceEnquiry.findFirst({
            where: { id: Number(req.params.id), vendorId },
        });
        if (!enquiry)
            return fail(res, 404, "Enquiry not found.");
        return res.json({ success: true, data: enquiry });
    }
    catch (error) {
        return serverError(res, "Get service enquiry:", error);
    }
};
// ==================== VENDOR: FOLLOW-UPS ====================
export const createServiceFollowup = async (req, res) => {
    try {
        const vendorId = req.vendor?.vendorId;
        if (!vendorId)
            return fail(res, 401, "Vendor not authenticated");
        const { enquiryId, callResponse } = req.body;
        if (!enquiryId || !callResponse) {
            return fail(res, 400, "Enquiry and Call Response are required.");
        }
        const enquiry = await prisma.serviceEnquiry.findFirst({
            where: { id: Number(enquiryId), vendorId },
        });
        if (!enquiry)
            return fail(res, 404, "Enquiry not found.");
        const followup = await prisma.serviceEnquiryFollowup.create({
            data: { enquiryId: enquiry.id, ...followupData(req.body) },
        });
        return res.status(201).json({ success: true, data: followup });
    }
    catch (error) {
        return serverError(res, "Create service follow-up:", error);
    }
};
export const getServiceFollowups = async (req, res) => {
    try {
        const vendorId = req.vendor?.vendorId;
        if (!vendorId)
            return fail(res, 401, "Vendor not authenticated");
        const enquiryId = Number(req.params.enquiryId);
        const enquiry = await prisma.serviceEnquiry.findFirst({
            where: { id: enquiryId, vendorId },
        });
        if (!enquiry)
            return fail(res, 404, "Enquiry not found.");
        const [followups, total] = await Promise.all([
            prisma.serviceEnquiryFollowup.findMany({
                where: { enquiryId },
                orderBy: { createdAt: "desc" },
                take: 1,
            }),
            prisma.serviceEnquiryFollowup.count({ where: { enquiryId } }),
        ]);
        return res.json({ success: true, data: followups, total });
    }
    catch (error) {
        return serverError(res, "Get service follow-ups:", error);
    }
};
export const getTodayServiceFollowups = async (req, res) => {
    try {
        const vendorId = req.vendor?.vendorId;
        if (!vendorId)
            return fail(res, 401, "Vendor not authenticated");
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const data = await prisma.serviceEnquiryFollowup.findMany({
            where: {
                nextScheduledDate: { gte: today, lt: tomorrow },
                enquiry: { vendorId },
            },
            include: { enquiry: true },
            orderBy: { callTime: "asc" },
        });
        return res.json({ success: true, data });
    }
    catch (error) {
        return serverError(res, "Get today service follow-ups:", error);
    }
};
// A follow-up can be changed only by the vendor who owns its enquiry
const findOwnFollowup = (id, vendorId) => prisma.serviceEnquiryFollowup.findFirst({
    where: { id, enquiry: { vendorId } },
});
export const updateServiceFollowup = async (req, res) => {
    try {
        const vendorId = req.vendor?.vendorId;
        if (!vendorId)
            return fail(res, 401, "Vendor not authenticated");
        const id = Number(req.params.id);
        if (!(await findOwnFollowup(id, vendorId))) {
            return fail(res, 404, "Follow-up not found.");
        }
        const data = await prisma.serviceEnquiryFollowup.update({
            where: { id },
            data: followupData(req.body),
        });
        return res.json({ success: true, data });
    }
    catch (error) {
        return serverError(res, "Update service follow-up:", error);
    }
};
export const deleteServiceFollowup = async (req, res) => {
    try {
        const vendorId = req.vendor?.vendorId;
        if (!vendorId)
            return fail(res, 401, "Vendor not authenticated");
        const id = Number(req.params.id);
        if (!(await findOwnFollowup(id, vendorId))) {
            return fail(res, 404, "Follow-up not found.");
        }
        await prisma.serviceEnquiryFollowup.delete({ where: { id } });
        return res.json({ success: true });
    }
    catch (error) {
        return serverError(res, "Delete service follow-up:", error);
    }
};
//# sourceMappingURL=ServiceEnquiry.js.map