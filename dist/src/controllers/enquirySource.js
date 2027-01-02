import prisma from "../lib/prisma.js";
// Franchise route par id set hoti hai, admin route par null
const getScope = (req) => req.franchiseScopeId ?? null;
const fail = (res, error, message) => {
    console.log(error);
    return res.status(500).json({ success: false, message });
};
const notFound = (res) => res.status(404).json({ success: false, message: "Record not found" });
const findOwn = (req) => prisma.enquirySource.findFirst({
    where: { id: Number(req.params.id), franchiseId: getScope(req) },
});
export const createEnquirySource = async (req, res) => {
    try {
        const data = await prisma.enquirySource.create({
            data: {
                enquirySource: req.body.enquirySource,
                status: req.body.status || "ACTIVE",
                franchiseId: getScope(req),
            },
        });
        return res.status(201).json({ success: true, data, message: "Enquiry Source created successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to create enquiry source");
    }
};
export const getEnquirySources = async (req, res) => {
    try {
        const data = await prisma.enquirySource.findMany({
            where: { franchiseId: getScope(req) },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch enquiry sources");
    }
};
export const getEnquirySourceById = async (req, res) => {
    try {
        const data = await findOwn(req);
        if (!data)
            return notFound(res);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch enquiry source");
    }
};
export const updateEnquirySource = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const data = await prisma.enquirySource.update({
            where: { id: record.id },
            data: { enquirySource: req.body.enquirySource, status: req.body.status },
        });
        return res.status(200).json({ success: true, data, message: "Updated successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to update");
    }
};
export const deleteEnquirySource = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        await prisma.enquirySource.delete({ where: { id: record.id } });
        return res.status(200).json({ success: true, message: "Deleted successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to delete");
    }
};
export const toggleEnquirySourceStatus = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const data = await prisma.enquirySource.update({
            where: { id: record.id },
            data: { status: record.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to update status");
    }
};
//# sourceMappingURL=enquirySource.js.map