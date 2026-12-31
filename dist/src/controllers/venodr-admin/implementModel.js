import prisma from "../../lib/prisma.js";
import { parseId, sendError, ownerWhere, ownerData, assertOwnedByReq, } from "./utils.js";
export const createImplementModel = async (req, res) => {
    try {
        const categoryId = parseId(req.body.categoryId);
        const brandId = parseId(req.body.brandId);
        const modelName = String(req.body.modelName || req.body.name || "").trim();
        if (!categoryId)
            return sendError(res, 400, "categoryId is required");
        if (!brandId)
            return sendError(res, 400, "brandId is required");
        if (!modelName)
            return sendError(res, 400, "modelName is required");
        const category = await prisma.implementCategory.findFirst({
            where: { id: categoryId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(category, req, res, "Category")))
            return;
        const brand = await prisma.implementBrand.findFirst({
            where: { id: brandId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(brand, req, res, "Brand")))
            return;
        if (brand.categoryId !== categoryId)
            return sendError(res, 400, "Brand does not belong to this category");
        const existing = await prisma.implementModel.findFirst({
            where: { ...ownerWhere(req), brandId, modelName },
        });
        if (existing)
            return sendError(res, 400, "Model already exists for this brand");
        const model = await prisma.implementModel.create({
            data: {
                ...ownerData(req),
                categoryId,
                brandId,
                modelName,
                image: req.file?.filename || null,
                status: req.body.status || "ACTIVE",
            },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
            },
        });
        return res.status(201).json({ success: true, data: model });
    }
    catch (e) {
        console.error("createImplementModel:", e);
        return sendError(res, 500, "Failed to create implement model");
    }
};
export const getImplementModels = async (req, res) => {
    try {
        const categoryId = req.query.categoryId
            ? parseId(req.query.categoryId)
            : null;
        const brandId = req.query.brandId ? parseId(req.query.brandId) : null;
        const models = await prisma.implementModel.findMany({
            where: {
                ...ownerWhere(req),
                ...(categoryId ? { categoryId } : {}),
                ...(brandId ? { brandId } : {}),
            },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
            },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: models });
    }
    catch (e) {
        console.error("getImplementModels:", e);
        return sendError(res, 500, "Failed to fetch implement models");
    }
};
export const getActiveImplementModels = async (req, res) => {
    try {
        const categoryId = req.query.categoryId
            ? parseId(req.query.categoryId)
            : null;
        const brandId = req.query.brandId ? parseId(req.query.brandId) : null;
        const models = await prisma.implementModel.findMany({
            where: {
                ...ownerWhere(req),
                status: "ACTIVE",
                ...(categoryId ? { categoryId } : {}),
                ...(brandId ? { brandId } : {}),
            },
            orderBy: { modelName: "asc" },
        });
        return res.status(200).json({ success: true, data: models });
    }
    catch (e) {
        console.error("getActiveImplementModels:", e);
        return sendError(res, 500, "Failed to fetch active implement models");
    }
};
export const getImplementModelById = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const model = await prisma.implementModel.findFirst({
            where: { id, ...ownerWhere(req) },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
            },
        });
        if (!model)
            return sendError(res, 404, "Implement Model not found");
        return res.status(200).json({ success: true, data: model });
    }
    catch (e) {
        console.error("getImplementModelById:", e);
        return sendError(res, 500, "Failed to fetch implement model");
    }
};
export const updateImplementModel = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementModel.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement Model not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement Model")))
            return;
        const data = {};
        let targetCategoryId = existing.categoryId;
        let targetBrandId = existing.brandId;
        if (req.body.categoryId !== undefined) {
            const categoryId = parseId(req.body.categoryId);
            if (!categoryId)
                return sendError(res, 400, "Invalid categoryId");
            const category = await prisma.implementCategory.findFirst({
                where: { id: categoryId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(category, req, res, "Category")))
                return;
            targetCategoryId = categoryId;
            data.categoryId = categoryId;
        }
        if (req.body.brandId !== undefined) {
            const brandId = parseId(req.body.brandId);
            if (!brandId)
                return sendError(res, 400, "Invalid brandId");
            const brand = await prisma.implementBrand.findFirst({
                where: { id: brandId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(brand, req, res, "Brand")))
                return;
            targetBrandId = brandId;
            data.brandId = brandId;
        }
        // Ensure brand belongs to category (after either one changes)
        if (req.body.categoryId !== undefined || req.body.brandId !== undefined) {
            const brand = await prisma.implementBrand.findFirst({
                where: { id: targetBrandId, ...ownerWhere(req) },
            });
            if (!brand || brand.categoryId !== targetCategoryId)
                return sendError(res, 400, "Brand does not belong to this category");
        }
        if (req.body.modelName !== undefined || req.body.name !== undefined) {
            const name = String(req.body.modelName ?? req.body.name ?? "").trim();
            if (!name)
                return sendError(res, 400, "modelName cannot be empty");
            const dup = await prisma.implementModel.findFirst({
                where: {
                    ...ownerWhere(req),
                    brandId: targetBrandId,
                    modelName: name,
                    NOT: { id },
                },
            });
            if (dup)
                return sendError(res, 400, "Model already exists for this brand");
            data.modelName = name;
        }
        if (req.body.status !== undefined)
            data.status = req.body.status;
        if (req.file)
            data.image = req.file.filename;
        const model = await prisma.implementModel.update({
            where: { id },
            data,
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
            },
        });
        return res.status(200).json({ success: true, data: model });
    }
    catch (e) {
        console.error("updateImplementModel:", e);
        return sendError(res, 500, "Failed to update implement model");
    }
};
export const deleteImplementModel = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementModel.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement Model not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement Model")))
            return;
        await prisma.implementModel.delete({ where: { id } });
        return res
            .status(200)
            .json({ success: true, message: "Implement Model deleted" });
    }
    catch (e) {
        console.error("deleteImplementModel:", e);
        return sendError(res, 500, "Failed to delete implement model");
    }
};
//# sourceMappingURL=implementModel.js.map