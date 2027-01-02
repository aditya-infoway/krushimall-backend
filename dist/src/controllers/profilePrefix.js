import prisma from "../lib/prisma.js";
const getFranchiseId = (req) => req.franchise?.id ?? null;
const fail = (res, error, message) => {
    console.error(error);
    return res.status(500).json({ success: false, message });
};
const notFound = (res) => res.status(404).json({ success: false, message: "Prefix not found" });
const exists = (res) => res.status(400).json({ success: false, message: "Prefix already exists" });
export const createPrefix = async (req, res) => {
    try {
        const { prefixFor, prefix } = req.body;
        const franchiseId = getFranchiseId(req);
        const existing = await prisma.profilePrefix.findFirst({
            where: { prefixFor, franchiseId },
        });
        if (existing)
            return exists(res);
        const data = await prisma.profilePrefix.create({
            data: { prefixFor, prefix, franchiseId },
        });
        return res.status(201).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to create prefix");
    }
};
export const getPrefixes = async (req, res) => {
    try {
        const data = await prisma.profilePrefix.findMany({
            where: { franchiseId: getFranchiseId(req) },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch prefixes");
    }
};
export const getPrefixById = async (req, res) => {
    try {
        const data = await prisma.profilePrefix.findFirst({
            where: { id: Number(req.params.id), franchiseId: getFranchiseId(req) },
        });
        if (!data)
            return notFound(res);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to fetch prefix");
    }
};
export const updatePrefix = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const franchiseId = getFranchiseId(req);
        const { prefixFor, prefix } = req.body;
        const current = await prisma.profilePrefix.findFirst({
            where: { id, franchiseId },
        });
        if (!current)
            return notFound(res);
        const duplicate = await prisma.profilePrefix.findFirst({
            where: {
                prefixFor: prefixFor ?? current.prefixFor,
                franchiseId,
                id: { not: id },
            },
        });
        if (duplicate)
            return exists(res);
        const data = await prisma.profilePrefix.update({
            where: { id },
            data: { prefixFor, prefix },
        });
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return fail(res, error, "Failed to update prefix");
    }
};
export const deletePrefix = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const current = await prisma.profilePrefix.findFirst({
            where: { id, franchiseId: getFranchiseId(req) },
        });
        if (!current)
            return notFound(res);
        await prisma.profilePrefix.delete({ where: { id } });
        return res.status(200).json({ success: true, message: "Deleted successfully" });
    }
    catch (error) {
        return fail(res, error, "Failed to delete");
    }
};
//# sourceMappingURL=profilePrefix.js.map