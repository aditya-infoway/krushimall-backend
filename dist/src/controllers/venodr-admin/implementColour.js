import prisma from "../../lib/prisma.js";
import { parseId, sendError, ownerWhere, ownerData, assertOwnedByReq, } from "./utils.js";
export const createImplementColour = async (req, res) => {
    try {
        const categoryId = parseId(req.body.categoryId);
        const brandId = parseId(req.body.brandId);
        const modelId = parseId(req.body.modelId);
        const variantId = parseId(req.body.variantId);
        const colourName = String(req.body.colourName || "").trim();
        const colourCode = String(req.body.colourCode || "").trim();
        if (!categoryId)
            return sendError(res, 400, "categoryId is required");
        if (!brandId)
            return sendError(res, 400, "brandId is required");
        if (!modelId)
            return sendError(res, 400, "modelId is required");
        if (!variantId)
            return sendError(res, 400, "variantId is required");
        if (!colourName)
            return sendError(res, 400, "colourName is required");
        if (!colourCode)
            return sendError(res, 400, "colourCode is required");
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
        const variant = await prisma.implementVariant.findFirst({
            where: { id: variantId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(variant, req, res, "Variant")))
            return;
        if (variant.modelId !== modelId ||
            variant.brandId !== brandId ||
            variant.categoryId !== categoryId)
            return sendError(res, 400, "Variant does not belong to this model/brand/category");
        const existing = await prisma.implementColour.findFirst({
            where: { ...ownerWhere(req), variantId, colourName },
        });
        if (existing)
            return sendError(res, 400, "Colour already exists in this variant");
        const colour = await prisma.implementColour.create({
            data: {
                ...ownerData(req),
                categoryId,
                brandId,
                modelId,
                variantId,
                colourName,
                colourCode,
                status: req.body.status || "ACTIVE",
            },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantName: true } },
            },
        });
        return res.status(201).json({ success: true, data: colour });
    }
    catch (e) {
        console.error("createImplementColour:", e);
        return sendError(res, 500, "Failed to create implement colour");
    }
};
export const getImplementColours = async (req, res) => {
    try {
        const categoryId = req.query.categoryId
            ? parseId(req.query.categoryId)
            : null;
        const brandId = req.query.brandId ? parseId(req.query.brandId) : null;
        const modelId = req.query.modelId ? parseId(req.query.modelId) : null;
        const variantId = req.query.variantId ? parseId(req.query.variantId) : null;
        const colours = await prisma.implementColour.findMany({
            where: {
                ...ownerWhere(req),
                ...(categoryId ? { categoryId } : {}),
                ...(brandId ? { brandId } : {}),
                ...(modelId ? { modelId } : {}),
                ...(variantId ? { variantId } : {}),
            },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantName: true } },
            },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: colours });
    }
    catch (e) {
        console.error("getImplementColours:", e);
        return sendError(res, 500, "Failed to fetch implement colours");
    }
};
export const getActiveImplementColours = async (req, res) => {
    try {
        const variantId = req.query.variantId ? parseId(req.query.variantId) : null;
        const colours = await prisma.implementColour.findMany({
            where: {
                ...ownerWhere(req),
                status: "ACTIVE",
                ...(variantId ? { variantId } : {}),
            },
            orderBy: { colourName: "asc" },
        });
        return res.status(200).json({ success: true, data: colours });
    }
    catch (e) {
        console.error("getActiveImplementColours:", e);
        return sendError(res, 500, "Failed to fetch active implement colours");
    }
};
export const getImplementColourById = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const colour = await prisma.implementColour.findFirst({
            where: { id, ...ownerWhere(req) },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantName: true } },
            },
        });
        if (!colour)
            return sendError(res, 404, "Implement Colour not found");
        return res.status(200).json({ success: true, data: colour });
    }
    catch (e) {
        console.error("getImplementColourById:", e);
        return sendError(res, 500, "Failed to fetch implement colour");
    }
};
export const updateImplementColour = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementColour.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement Colour not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement Colour")))
            return;
        const data = {};
        let targetCategoryId = existing.categoryId;
        let targetBrandId = existing.brandId;
        let targetModelId = existing.modelId;
        let targetVariantId = existing.variantId;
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
        if (req.body.variantId !== undefined) {
            const variantId = parseId(req.body.variantId);
            if (!variantId)
                return sendError(res, 400, "Invalid variantId");
            const variant = await prisma.implementVariant.findFirst({
                where: { id: variantId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(variant, req, res, "Variant")))
                return;
            targetVariantId = variantId;
            data.variantId = variantId;
        }
        // Validate hierarchy if any of the four changed
        if (req.body.categoryId !== undefined ||
            req.body.brandId !== undefined ||
            req.body.modelId !== undefined ||
            req.body.variantId !== undefined) {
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
            const variant = await prisma.implementVariant.findFirst({
                where: { id: targetVariantId, ...ownerWhere(req) },
            });
            if (!variant ||
                variant.modelId !== targetModelId ||
                variant.brandId !== targetBrandId ||
                variant.categoryId !== targetCategoryId)
                return sendError(res, 400, "Variant does not belong to this model/brand/category");
        }
        if (req.body.colourName !== undefined) {
            const name = String(req.body.colourName).trim();
            if (!name)
                return sendError(res, 400, "colourName cannot be empty");
            const dup = await prisma.implementColour.findFirst({
                where: {
                    ...ownerWhere(req),
                    variantId: targetVariantId,
                    colourName: name,
                    NOT: { id },
                },
            });
            if (dup)
                return sendError(res, 400, "Colour already exists in this variant");
            data.colourName = name;
        }
        if (req.body.colourCode !== undefined) {
            const code = String(req.body.colourCode).trim();
            if (!code)
                return sendError(res, 400, "colourCode cannot be empty");
            data.colourCode = code;
        }
        if (req.body.status !== undefined)
            data.status = req.body.status;
        const colour = await prisma.implementColour.update({
            where: { id },
            data,
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantName: true } },
            },
        });
        return res.status(200).json({ success: true, data: colour });
    }
    catch (e) {
        console.error("updateImplementColour:", e);
        return sendError(res, 500, "Failed to update implement colour");
    }
};
export const deleteImplementColour = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementColour.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement Colour not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement Colour")))
            return;
        await prisma.implementColour.delete({ where: { id } });
        return res
            .status(200)
            .json({ success: true, message: "Implement Colour deleted" });
    }
    catch (e) {
        console.error("deleteImplementColour:", e);
        return sendError(res, 500, "Failed to delete implement colour");
    }
};
//# sourceMappingURL=implementColour.js.map