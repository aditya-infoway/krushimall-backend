import prisma from "../../lib/prisma.js";
import { getVendorId, parseId, sendError, assertOwned } from "./utils.js";
export const createModel = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categoryId = parseId(req.body.categoryId);
        const brandId = parseId(req.body.brandId);
        const modelName = String(req.body.modelName || "").trim();
        if (!categoryId || !brandId)
            return sendError(res, 400, "categoryId and brandId are required");
        if (!modelName)
            return sendError(res, 400, "modelName is required");
        const [category, brand] = await Promise.all([
            prisma.category.findUnique({ where: { id: categoryId } }),
            prisma.brand.findUnique({ where: { id: brandId } }),
        ]);
        if (!(await assertOwned(category, vendorId, res, "Category")))
            return;
        if (!(await assertOwned(brand, vendorId, res, "Brand")))
            return;
        if (brand?.categoryId !== categoryId)
            return sendError(res, 400, "Brand does not belong to selected category");
        const existing = await prisma.model.findFirst({
            where: { vendorId, brandId, modelName },
        });
        if (existing)
            return sendError(res, 400, "Model already exists for this brand");
        const model = await prisma.model.create({
            data: {
                vendorId,
                categoryId,
                brandId,
                modelName,
                image: req.file?.filename || null,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: model });
    }
    catch (e) {
        console.error("createModel:", e);
        return sendError(res, 500, "Failed to create model");
    }
};
export const getModels = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const models = await prisma.model.findMany({
            where: { vendorId },
            include: { category: true, brand: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: models });
    }
    catch (e) {
        console.error("getModels:", e);
        return sendError(res, 500, "Failed to fetch models");
    }
};
export const getActiveModels = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categoryId = req.query.categoryId ? parseId(req.query.categoryId) : null;
        const brandId = req.query.brandId ? parseId(req.query.brandId) : null;
        const models = await prisma.model.findMany({
            where: {
                vendorId,
                status: "ACTIVE",
                ...(categoryId ? { categoryId } : {}),
                ...(brandId ? { brandId } : {}),
            },
            orderBy: { modelName: "asc" },
        });
        return res.status(200).json({ success: true, data: models });
    }
    catch (e) {
        console.error("getActiveModels:", e);
        return sendError(res, 500, "Failed to fetch active models");
    }
};
export const getModelById = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const model = await prisma.model.findFirst({
            where: { id, vendorId },
            include: { category: true, brand: true },
        });
        if (!model)
            return sendError(res, 404, "Model not found");
        return res.status(200).json({ success: true, data: model });
    }
    catch (e) {
        console.error("getModelById:", e);
        return sendError(res, 500, "Failed to fetch model");
    }
};
export const updateModel = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.model.findFirst({ where: { id, vendorId } });
        if (!existing)
            return sendError(res, 404, "Model not found");
        const data = {};
        let categoryId = existing.categoryId;
        let brandId = existing.brandId;
        if (req.body.categoryId !== undefined) {
            const cid = parseId(req.body.categoryId);
            if (!cid)
                return sendError(res, 400, "Invalid categoryId");
            const category = await prisma.category.findUnique({ where: { id: cid } });
            if (!(await assertOwned(category, vendorId, res, "Category")))
                return;
            categoryId = cid;
            data.categoryId = cid;
        }
        if (req.body.brandId !== undefined) {
            const bid = parseId(req.body.brandId);
            if (!bid)
                return sendError(res, 400, "Invalid brandId");
            const brand = await prisma.brand.findUnique({ where: { id: bid } });
            if (!(await assertOwned(brand, vendorId, res, "Brand")))
                return;
            brandId = bid;
            data.brandId = bid;
        }
        if (data.brandId || data.categoryId) {
            const brand = await prisma.brand.findUnique({ where: { id: brandId } });
            if (!brand || brand.categoryId !== categoryId)
                return sendError(res, 400, "Brand does not belong to selected category");
        }
        if (req.body.modelName !== undefined) {
            const name = String(req.body.modelName).trim();
            if (!name)
                return sendError(res, 400, "modelName cannot be empty");
            const dup = await prisma.model.findFirst({
                where: { vendorId, brandId, modelName: name, NOT: { id } },
            });
            if (dup)
                return sendError(res, 400, "Model already exists for this brand");
            data.modelName = name;
        }
        if (req.body.status !== undefined)
            data.status = req.body.status;
        if (req.file)
            data.image = req.file.filename;
        const model = await prisma.model.update({ where: { id }, data });
        return res.status(200).json({ success: true, data: model });
    }
    catch (e) {
        console.error("updateModel:", e);
        return sendError(res, 500, "Failed to update model");
    }
};
export const deleteModel = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.model.findFirst({ where: { id, vendorId } });
        if (!existing)
            return sendError(res, 404, "Model not found");
        await prisma.model.delete({ where: { id } });
        return res.status(200).json({ success: true, message: "Model deleted" });
    }
    catch (e) {
        console.error("deleteModel:", e);
        return sendError(res, 500, "Failed to delete model");
    }
};
//# sourceMappingURL=model.js.map