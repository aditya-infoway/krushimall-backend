import prisma from "../../lib/prisma.js";
import { parseId, sendError, ownerWhere, ownerData, assertOwnedByReq, } from "./utils.js";
export const createImplementBrand = async (req, res) => {
    try {
        const categoryId = parseId(req.body.categoryId);
        const brandName = String(req.body.brandName || req.body.name || "").trim();
        if (!categoryId)
            return sendError(res, 400, "categoryId is required");
        if (!brandName)
            return sendError(res, 400, "brandName is required");
        const category = await prisma.implementCategory.findFirst({
            where: { id: categoryId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(category, req, res, "Category")))
            return;
        const existing = await prisma.implementBrand.findFirst({
            where: { ...ownerWhere(req), categoryId, brandName },
        });
        if (existing)
            return sendError(res, 400, "Brand already exists in this category");
        const brand = await prisma.implementBrand.create({
            data: {
                ...ownerData(req),
                categoryId,
                brandName,
                status: req.body.status || "ACTIVE",
            },
            include: { category: true },
        });
        return res.status(201).json({ success: true, data: brand });
    }
    catch (e) {
        console.error("createImplementBrand:", e);
        return sendError(res, 500, "Failed to create implement brand");
    }
};
export const getImplementBrands = async (req, res) => {
    try {
        const categoryId = req.query.categoryId
            ? parseId(req.query.categoryId)
            : null;
        const brands = await prisma.implementBrand.findMany({
            where: {
                ...ownerWhere(req),
                ...(categoryId ? { categoryId } : {}),
            },
            include: {
                category: { select: { id: true, categoryName: true } },
            },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: brands });
    }
    catch (e) {
        console.error("getImplementBrands:", e);
        return sendError(res, 500, "Failed to fetch implement brands");
    }
};
export const getActiveImplementBrands = async (req, res) => {
    try {
        const categoryId = req.query.categoryId
            ? parseId(req.query.categoryId)
            : null;
        const brands = await prisma.implementBrand.findMany({
            where: {
                ...ownerWhere(req),
                status: "ACTIVE",
                ...(categoryId ? { categoryId } : {}),
            },
            orderBy: { brandName: "asc" },
        });
        return res.status(200).json({ success: true, data: brands });
    }
    catch (e) {
        console.error("getActiveImplementBrands:", e);
        return sendError(res, 500, "Failed to fetch active implement brands");
    }
};
export const getImplementBrandById = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const brand = await prisma.implementBrand.findFirst({
            where: { id, ...ownerWhere(req) },
            include: { category: true },
        });
        if (!brand)
            return sendError(res, 404, "Implement Brand not found");
        return res.status(200).json({ success: true, data: brand });
    }
    catch (e) {
        console.error("getImplementBrandById:", e);
        return sendError(res, 500, "Failed to fetch implement brand");
    }
};
export const updateImplementBrand = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementBrand.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement Brand not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement Brand")))
            return;
        const data = {};
        if (req.body.categoryId !== undefined) {
            const categoryId = parseId(req.body.categoryId);
            if (!categoryId)
                return sendError(res, 400, "Invalid categoryId");
            const category = await prisma.implementCategory.findFirst({
                where: { id: categoryId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(category, req, res, "Category")))
                return;
            data.categoryId = categoryId;
        }
        if (req.body.brandName !== undefined || req.body.name !== undefined) {
            const name = String(req.body.brandName ?? req.body.name ?? "").trim();
            if (!name)
                return sendError(res, 400, "brandName cannot be empty");
            const targetCategoryId = data.categoryId ?? existing.categoryId;
            const dup = await prisma.implementBrand.findFirst({
                where: {
                    ...ownerWhere(req),
                    categoryId: targetCategoryId,
                    brandName: name,
                    NOT: { id },
                },
            });
            if (dup)
                return sendError(res, 400, "Brand already exists in this category");
            data.brandName = name;
        }
        if (req.body.status !== undefined)
            data.status = req.body.status;
        const brand = await prisma.implementBrand.update({
            where: { id },
            data,
            include: { category: true },
        });
        return res.status(200).json({ success: true, data: brand });
    }
    catch (e) {
        console.error("updateImplementBrand:", e);
        return sendError(res, 500, "Failed to update implement brand");
    }
};
export const deleteImplementBrand = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementBrand.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(existing, req, res, "Implement Brand")))
            return;
        await prisma.implementBrand.delete({ where: { id } });
        return res
            .status(200)
            .json({ success: true, message: "Implement Brand deleted" });
    }
    catch (e) {
        console.error("deleteImplementBrand:", e);
        return sendError(res, 500, "Failed to delete implement brand");
    }
};
//# sourceMappingURL=implementBrand.js.map