import prisma from "../lib/prisma.js";
// Franchise route par id set hoti hai, admin route par null
const getScope = (req) => req.franchiseScopeId ?? null;
const fail = (res, error, message) => {
    console.log(error);
    return res.status(500).json({ success: false, message });
};
const notFound = (res) => res.status(404).json({ success: false, message: "Record not found" });
const findOwn = (req) => prisma.enquiryType.findFirst({
    where: { id: Number(req.params.id), franchiseId: getScope(req) },
});
export const createEnquiryType = async (req, res) => {
    try {
        const data = await prisma.enquiryType.create({
            data: {
                enquiryType: req.body.enquiryType,
                status: req.body.status || "ACTIVE",
                franchiseId: getScope(req),
            },
        });
        return res.status(201).json({ success: true, data, message: "Created successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to create");
    }
};
export const getEnquiryTypes = async (req, res) => {
    try {
        const data = await prisma.enquiryType.findMany({
            where: { franchiseId: getScope(req) },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch");
    }
};
export const getEnquiryTypeById = async (req, res) => {
    try {
        const data = await findOwn(req);
        if (!data)
            return notFound(res);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch");
    }
};
export const updateEnquiryType = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const data = await prisma.enquiryType.update({
            where: { id: record.id },
            data: { enquiryType: req.body.enquiryType, status: req.body.status },
        });
        return res.status(200).json({ success: true, data, message: "Updated successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to update");
    }
};
export const deleteEnquiryType = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        await prisma.enquiryType.delete({ where: { id: record.id } });
        return res.status(200).json({ success: true, message: "Deleted successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to delete");
    }
};
export const toggleEnquiryTypeStatus = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const data = await prisma.enquiryType.update({
            where: { id: record.id },
            data: { status: record.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" },
        });
        return res.status(200).json({ success: true, data, message: "Status updated" });
    }
    catch (error) {
        return fail(res, error, "Failed to update status");
    }
};
//# sourceMappingURL=enquiryType.js.map