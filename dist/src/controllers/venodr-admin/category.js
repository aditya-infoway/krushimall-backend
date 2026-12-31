import prisma from "../../lib/prisma.js";
import { getVendorId, parseId, sendError } from "./utils.js";
export const createCategory = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categoryName = String(req.body.categoryName || "").trim();
        if (!categoryName)
            return sendError(res, 400, "categoryName is required");
        const existing = await prisma.category.findFirst({
            where: { vendorId, categoryName },
        });
        if (existing)
            return sendError(res, 400, "Category already exists");
        const category = await prisma.category.create({
            data: {
                vendorId,
                categoryName,
                image: req.file?.filename || null,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: category });
    }
    catch (e) {
        console.error("createCategory:", e);
        return sendError(res, 500, "Failed to create category");
    }
};
export const getCategories = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categories = await prisma.category.findMany({
            where: { vendorId },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: categories });
    }
    catch (e) {
        console.error("getCategories:", e);
        return sendError(res, 500, "Failed to fetch categories");
    }
};
export const getActiveCategories = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categories = await prisma.category.findMany({
            where: { vendorId, status: "ACTIVE" },
            orderBy: { categoryName: "asc" },
        });
        return res.status(200).json({ success: true, data: categories });
    }
    catch (e) {
        console.error("getActiveCategories:", e);
        return sendError(res, 500, "Failed to fetch active categories");
    }
};
export const getCategoryById = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const category = await prisma.category.findFirst({
            where: { id, vendorId },
        });
        if (!category)
            return sendError(res, 404, "Category not found");
        return res.status(200).json({ success: true, data: category });
    }
    catch (e) {
        console.error("getCategoryById:", e);
        return sendError(res, 500, "Failed to fetch category");
    }
};
export const updateCategory = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.category.findFirst({
            where: { id, vendorId },
        });
        if (!existing)
            return sendError(res, 404, "Category not found");
        const data = {};
        if (req.body.categoryName !== undefined) {
            const name = String(req.body.categoryName).trim();
            if (!name)
                return sendError(res, 400, "categoryName cannot be empty");
            const dup = await prisma.category.findFirst({
                where: { vendorId, categoryName: name, NOT: { id } },
            });
            if (dup)
                return sendError(res, 400, "Category name already exists");
            data.categoryName = name;
        }
        if (req.body.status !== undefined)
            data.status = req.body.status;
        if (req.file)
            data.image = req.file.filename;
        const category = await prisma.category.update({ where: { id }, data });
        return res.status(200).json({ success: true, data: category });
    }
    catch (e) {
        console.error("updateCategory:", e);
        return sendError(res, 500, "Failed to update category");
    }
};
export const deleteCategory = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.category.findFirst({
            where: { id, vendorId },
        });
        if (!existing)
            return sendError(res, 404, "Category not found");
        await prisma.category.delete({ where: { id } });
        return res.status(200).json({ success: true, message: "Category deleted" });
    }
    catch (e) {
        console.error("deleteCategory:", e);
        return sendError(res, 500, "Failed to delete category");
    }
};
//# sourceMappingURL=category.js.map