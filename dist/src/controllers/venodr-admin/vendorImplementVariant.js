import prisma from "../../lib/prisma.js";
import { parseId, sendError, ownerWhere, ownerData, assertOwnedByReq, } from "./utils.js";
export const createVendorImplementVariant = async (req, res) => {
    try {
        const categoryId = parseId(req.body.categoryId);
        const brandId = parseId(req.body.brandId);
        const modelId = parseId(req.body.modelId);
        const variantCode = String(req.body.variantCode || "").trim();
        const variantName = String(req.body.variantName || "").trim();
        if (!categoryId)
            return sendError(res, 400, "categoryId is required");
        if (!brandId)
            return sendError(res, 400, "brandId is required");
        if (!modelId)
            return sendError(res, 400, "modelId is required");
        if (!variantCode)
            return sendError(res, 400, "variantCode is required");
        if (!variantName)
            return sendError(res, 400, "variantName is required");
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
        const model = await prisma.implementModel.findFirst({
            where: { id: modelId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(model, req, res, "Model")))
            return;
        if (model.brandId !== brandId || model.categoryId !== categoryId)
            return sendError(res, 400, "Model does not belong to this brand/category");
        const existing = await prisma.implementVariantMaster.findFirst({
            where: { ...ownerWhere(req), variantCode },
        });
        if (existing)
            return sendError(res, 400, "Variant Code already exists");
        const variant = await prisma.implementVariantMaster.create({
            data: {
                ...ownerData(req),
                categoryId,
                brandId,
                modelId,
                variantCode,
                variantName,
                image: req.file?.filename || null,
                status: req.body.status || "ACTIVE",
            },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
            },
        });
        return res.status(201).json({ success: true, data: variant });
    }
    catch (e) {
        console.error("createVendorImplementVariant:", e);
        return sendError(res, 500, "Failed to create implement variant");
    }
};
export const getVendorImplementVariants = async (req, res) => {
    try {
        const categoryId = req.query.categoryId
            ? parseId(req.query.categoryId)
            : null;
        const brandId = req.query.brandId ? parseId(req.query.brandId) : null;
        const modelId = req.query.modelId ? parseId(req.query.modelId) : null;
        const variants = await prisma.implementVariantMaster.findMany({
            where: {
                ...ownerWhere(req),
                ...(categoryId ? { categoryId } : {}),
                ...(brandId ? { brandId } : {}),
                ...(modelId ? { modelId } : {}),
            },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
            },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: variants });
    }
    catch (e) {
        console.error("getVendorImplementVariants:", e);
        return sendError(res, 500, "Failed to fetch implement variants");
    }
};
export const getActiveVendorImplementVariants = async (req, res) => {
    try {
        const categoryId = req.query.categoryId
            ? parseId(req.query.categoryId)
            : null;
        const brandId = req.query.brandId ? parseId(req.query.brandId) : null;
        const modelId = req.query.modelId ? parseId(req.query.modelId) : null;
        const variants = await prisma.implementVariantMaster.findMany({
            where: {
                ...ownerWhere(req),
                status: "ACTIVE",
                ...(categoryId ? { categoryId } : {}),
                ...(brandId ? { brandId } : {}),
                ...(modelId ? { modelId } : {}),
            },
            orderBy: { variantName: "asc" },
        });
        return res.status(200).json({ success: true, data: variants });
    }
    catch (e) {
        console.error("getActiveVendorImplementVariants:", e);
        return sendError(res, 500, "Failed to fetch active implement variants");
    }
};
export const getVendorImplementVariantById = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const variant = await prisma.implementVariantMaster.findFirst({
            where: { id, ...ownerWhere(req) },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
            },
        });
        if (!variant)
            return sendError(res, 404, "Implement Variant not found");
        return res.status(200).json({ success: true, data: variant });
    }
    catch (e) {
        console.error("getVendorImplementVariantById:", e);
        return sendError(res, 500, "Failed to fetch implement variant");
    }
};
export const updateVendorImplementVariant = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementVariantMaster.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement Variant not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement Variant")))
            return;
        const data = {};
        let targetCategoryId = existing.categoryId;
        let targetBrandId = existing.brandId;
        let targetModelId = existing.modelId;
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
        if (req.body.modelId !== undefined) {
            const modelId = parseId(req.body.modelId);
            if (!modelId)
                return sendError(res, 400, "Invalid modelId");
            const model = await prisma.implementModel.findFirst({
                where: { id: modelId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(model, req, res, "Model")))
                return;
            targetModelId = modelId;
            data.modelId = modelId;
        }
        // Check hierarchy whenever any of the three changes
        if (req.body.categoryId !== undefined ||
            req.body.brandId !== undefined ||
            req.body.modelId !== undefined) {
            const brand = await prisma.implementBrand.findFirst({
                where: { id: targetBrandId, ...ownerWhere(req) },
            });
            if (!brand || brand.categoryId !== targetCategoryId)
                return sendError(res, 400, "Brand does not belong to this category");
            const model = await prisma.implementModel.findFirst({
                where: { id: targetModelId, ...ownerWhere(req) },
            });
            if (!model ||
                model.brandId !== targetBrandId ||
                model.categoryId !== targetCategoryId)
                return sendError(res, 400, "Model does not belong to this brand/category");
        }
        if (req.body.variantCode !== undefined) {
            const code = String(req.body.variantCode).trim();
            if (!code)
                return sendError(res, 400, "variantCode cannot be empty");
            const dup = await prisma.implementVariantMaster.findFirst({
                where: { ...ownerWhere(req), variantCode: code, NOT: { id } },
            });
            if (dup)
                return sendError(res, 400, "Variant Code already exists");
            data.variantCode = code;
        }
        if (req.body.variantName !== undefined) {
            const name = String(req.body.variantName).trim();
            if (!name)
                return sendError(res, 400, "variantName cannot be empty");
            data.variantName = name;
        }
        if (req.body.status !== undefined)
            data.status = req.body.status;
        if (req.file)
            data.image = req.file.filename;
        const variant = await prisma.implementVariantMaster.update({
            where: { id },
            data,
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
            },
        });
        return res.status(200).json({ success: true, data: variant });
    }
    catch (e) {
        console.error("updateVendorImplementVariant:", e);
        return sendError(res, 500, "Failed to update implement variant");
    }
};
export const deleteVendorImplementVariant = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementVariantMaster.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement Variant not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement Variant")))
            return;
        await prisma.implementVariantMaster.delete({ where: { id } });
        return res
            .status(200)
            .json({ success: true, message: "Implement Variant deleted" });
    }
    catch (e) {
        console.error("deleteVendorImplementVariant:", e);
        return sendError(res, 500, "Failed to delete implement variant");
    }
};
//# sourceMappingURL=vendorImplementVariant.js.map