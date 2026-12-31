import prisma from "../../lib/prisma.js";
import { parseId, sendError, ownerWhere, ownerData, assertOwnedByReq, } from "./utils.js";
export const createImplementCategory = async (req, res) => {
    try {
        const categoryName = String(req.body.categoryName || req.body.name || "").trim();
        if (!categoryName)
            return sendError(res, 400, "categoryName is required");
        const owner = ownerWhere(req);
        const existing = await prisma.implementCategory.findFirst({
            where: { ...owner, categoryName },
        });
        if (existing)
            return sendError(res, 400, "Implement Category already exists");
        const category = await prisma.implementCategory.create({
            data: {
                ...ownerData(req),
                categoryName,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: category });
    }
    catch (e) {
        console.error("createImplementCategory:", e);
        return sendError(res, 500, "Failed to create implement category");
    }
};
export const getImplementCategories = async (req, res) => {
    try {
        const categories = await prisma.implementCategory.findMany({
            where: ownerWhere(req),
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: categories });
    }
    catch (e) {
        console.error("getImplementCategories:", e);
        return sendError(res, 500, "Failed to fetch implement categories");
    }
};
export const getActiveImplementCategories = async (req, res) => {
    try {
        const categories = await prisma.implementCategory.findMany({
            where: { ...ownerWhere(req), status: "ACTIVE" },
            orderBy: { categoryName: "asc" },
        });
        return res.status(200).json({ success: true, data: categories });
    }
    catch (e) {
        console.error("getActiveImplementCategories:", e);
        return sendError(res, 500, "Failed to fetch active implement categories");
    }
};
export const getImplementCategoryById = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const category = await prisma.implementCategory.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!category)
            return sendError(res, 404, "Implement Category not found");
        return res.status(200).json({ success: true, data: category });
    }
    catch (e) {
        console.error("getImplementCategoryById:", e);
        return sendError(res, 500, "Failed to fetch implement category");
    }
};
export const updateImplementCategory = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementCategory.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(existing, req, res, "Implement Category")))
            return;
        const data = {};
        if (req.body.categoryName !== undefined || req.body.name !== undefined) {
            const name = String(req.body.categoryName ?? req.body.name ?? "").trim();
            if (!name)
                return sendError(res, 400, "categoryName cannot be empty");
            const dup = await prisma.implementCategory.findFirst({
                where: { ...ownerWhere(req), categoryName: name, NOT: { id } },
            });
            if (dup)
                return sendError(res, 400, "Implement Category already exists");
            data.categoryName = name;
        }
        if (req.body.status !== undefined)
            data.status = req.body.status;
        const category = await prisma.implementCategory.update({
            where: { id },
            data,
        });
        return res.status(200).json({ success: true, data: category });
    }
    catch (e) {
        console.error("updateImplementCategory:", e);
        return sendError(res, 500, "Failed to update implement category");
    }
};
export const deleteImplementCategory = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementCategory.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(existing, req, res, "Implement Category")))
            return;
        await prisma.implementCategory.delete({ where: { id } });
        return res
            .status(200)
            .json({ success: true, message: "Implement Category deleted" });
    }
    catch (e) {
        console.error("deleteImplementCategory:", e);
        return sendError(res, 500, "Failed to delete implement category");
    }
};
//# sourceMappingURL=implementCategory.js.map