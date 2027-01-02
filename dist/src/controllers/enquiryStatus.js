import prisma from "../lib/prisma.js";
// Franchise route par id set hoti hai, admin route par null
const getScope = (req) => req.franchiseScopeId ?? null;
const fail = (res, error, message) => {
    console.log(error);
    return res.status(500).json({ success: false, message });
};
const notFound = (res) => res.status(404).json({ success: false, message: "Enquiry status not found" });
const findOwn = (req) => prisma.enquiryStatus.findFirst({
    where: { id: Number(req.params.id), franchiseId: getScope(req) },
});
export const createEnquiryStatus = async (req, res) => {
    try {
        const data = await prisma.enquiryStatus.create({
            data: {
                enquiryStatus: req.body.enquiryStatus,
                status: req.body.status || "ACTIVE",
                franchiseId: getScope(req),
            },
        });
        return res.status(201).json({ success: true, data, message: "Enquiry status created successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to create enquiry status");
    }
};
export const getEnquiryStatuses = async (req, res) => {
    try {
        const data = await prisma.enquiryStatus.findMany({
            where: { franchiseId: getScope(req) },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch enquiry statuses");
    }
};
export const getEnquiryStatusById = async (req, res) => {
    try {
        const data = await findOwn(req);
        if (!data)
            return notFound(res);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch enquiry status");
    }
};
export const updateEnquiryStatus = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const data = await prisma.enquiryStatus.update({
            where: { id: record.id },
            data: { enquiryStatus: req.body.enquiryStatus, status: req.body.status },
        });
        return res.status(200).json({ success: true, data, message: "Enquiry status updated successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to update enquiry status");
    }
};
export const deleteEnquiryStatus = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        await prisma.enquiryStatus.delete({ where: { id: record.id } });
        return res.status(200).json({ success: true, message: "Enquiry status deleted successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to delete enquiry status");
    }
};
export const toggleEnquiryStatus = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const data = await prisma.enquiryStatus.update({
            where: { id: record.id },
            data: { status: record.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to update status");
    }
};
//# sourceMappingURL=enquiryStatus.js.map