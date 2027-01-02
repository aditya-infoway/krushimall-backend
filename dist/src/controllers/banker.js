import prisma from "../lib/prisma.js";
// Franchise route par id set hoti hai, admin route par null
const getScope = (req) => req.franchiseScopeId ?? null;
const fail = (res, error, message) => {
    console.log(error);
    return res.status(500).json({ success: false, message });
};
const notFound = (res) => res.status(404).json({ success: false, message: "Banker not found" });
const findOwn = (req) => prisma.banker.findFirst({
    where: { id: Number(req.params.id), franchiseId: getScope(req) },
});
export const createBanker = async (req, res) => {
    try {
        const data = await prisma.banker.create({
            data: {
                banker: req.body.banker,
                status: req.body.status || "ACTIVE",
                franchiseId: getScope(req),
            },
        });
        return res.status(201).json({ success: true, data, message: "Banker created successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to create banker");
    }
};
export const getBankers = async (req, res) => {
    try {
        const data = await prisma.banker.findMany({
            where: { franchiseId: getScope(req) },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch bankers");
    }
};
export const getBankerById = async (req, res) => {
    try {
        const data = await findOwn(req);
        if (!data)
            return notFound(res);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch banker");
    }
};
export const updateBanker = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const data = await prisma.banker.update({
            where: { id: record.id },
            data: { banker: req.body.banker, status: req.body.status },
        });
        return res.status(200).json({ success: true, data, message: "Banker updated successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to update banker");
    }
};
export const deleteBanker = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        await prisma.banker.delete({ where: { id: record.id } });
        return res.status(200).json({ success: true, message: "Banker deleted successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to delete banker");
    }
};
export const toggleBankerStatus = async (req, res) => {
    try {
        const record = await findOwn(req);
        if (!record)
            return notFound(res);
        const data = await prisma.banker.update({
            where: { id: record.id },
            data: { status: record.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to update status");
    }
};
//# sourceMappingURL=banker.js.map