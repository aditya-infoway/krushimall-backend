import prisma from "../../lib/prisma.js";
import { parseId, sendError, ownerWhere, ownerData, assertOwnedByReq, } from "./utils.js";
export const createImplementVariantPricing = async (req, res) => {
    try {
        const categoryId = parseId(req.body.categoryId);
        const brandId = parseId(req.body.brandId);
        const modelId = parseId(req.body.modelId);
        const variantId = parseId(req.body.variantId);
        const variantName = String(req.body.variantName || "").trim();
        if (!categoryId)
            return sendError(res, 400, "categoryId is required");
        if (!brandId)
            return sendError(res, 400, "brandId is required");
        if (!modelId)
            return sendError(res, 400, "modelId is required");
        if (!variantId)
            return sendError(res, 400, "variantId is required");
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
        const masterVariant = await prisma.implementVariantMaster.findFirst({
            where: { id: variantId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(masterVariant, req, res, "Variant")))
            return;
        if (masterVariant.modelId !== modelId ||
            masterVariant.brandId !== brandId ||
            masterVariant.categoryId !== categoryId)
            return sendError(res, 400, "Variant does not belong to this model/brand/category");
        const existing = await prisma.implementVariant.findFirst({
            where: { ...ownerWhere(req), modelId, variantName },
        });
        if (existing)
            return sendError(res, 400, "Variant already exists for this model");
        const purPrice = Number(req.body.purPrice ?? 0);
        const purTaxPercent = Number(req.body.purTaxPercent ?? 18);
        const exShowroomPrice = Number(req.body.exShowroomPrice ?? 0);
        const exShowroomTaxPercent = Number(req.body.exShowroomTaxPercent ?? 18);
        const insurance = Number(req.body.insurance ?? 0);
        const insuranceTaxPercent = Number(req.body.insuranceTaxPercent ?? 18);
        const rtoTaxPercent = req.body.rtoTaxPercent === null ||
            req.body.rtoTaxPercent === undefined ||
            req.body.rtoTaxPercent === "NONE"
            ? null
            : Number(req.body.rtoTaxPercent);
        const exWithTax = exShowroomPrice + (exShowroomPrice * exShowroomTaxPercent) / 100;
        const insWithTax = insurance + (insurance * insuranceTaxPercent) / 100;
        const rtoCharge = rtoTaxPercent !== null ? (exWithTax * rtoTaxPercent) / 100 : null;
        const salesPrice = exWithTax + insWithTax + (rtoCharge ?? 0);
        const variant = await prisma.implementVariant.create({
            data: {
                ...ownerData(req),
                variantId,
                variantName,
                categoryId,
                brandId,
                modelId,
                purPrice,
                purTaxPercent,
                exShowroomPrice,
                exShowroomTaxPercent,
                insurance,
                insuranceTaxPercent,
                rtoTaxPercent,
                rtoCharge,
                salesPrice,
                status: req.body.status || "ACTIVE",
            },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantCode: true, variantName: true } },
            },
        });
        return res.status(201).json({ success: true, data: variant });
    }
    catch (e) {
        console.error("createImplementVariantPricing:", e);
        return sendError(res, 500, "Failed to create implement variant");
    }
};
export const getImplementVariantPricings = async (req, res) => {
    try {
        const categoryId = req.query.categoryId
            ? parseId(req.query.categoryId)
            : null;
        const brandId = req.query.brandId ? parseId(req.query.brandId) : null;
        const modelId = req.query.modelId ? parseId(req.query.modelId) : null;
        const variants = await prisma.implementVariant.findMany({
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
                variant: { select: { id: true, variantCode: true, variantName: true } },
            },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: variants });
    }
    catch (e) {
        console.error("getImplementVariantPricings:", e);
        return sendError(res, 500, "Failed to fetch implement variants");
    }
};
export const getActiveImplementVariantPricings = async (req, res) => {
    try {
        const modelId = req.query.modelId ? parseId(req.query.modelId) : null;
        const variants = await prisma.implementVariant.findMany({
            where: {
                ...ownerWhere(req),
                status: "ACTIVE",
                ...(modelId ? { modelId } : {}),
            },
            orderBy: { variantName: "asc" },
        });
        return res.status(200).json({ success: true, data: variants });
    }
    catch (e) {
        console.error("getActiveImplementVariantPricings:", e);
        return sendError(res, 500, "Failed to fetch active implement variants");
    }
};
export const getImplementVariantPricingById = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const variant = await prisma.implementVariant.findFirst({
            where: { id, ...ownerWhere(req) },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantCode: true, variantName: true } },
            },
        });
        if (!variant)
            return sendError(res, 404, "Implement Variant not found");
        return res.status(200).json({ success: true, data: variant });
    }
    catch (e) {
        console.error("getImplementVariantPricingById:", e);
        return sendError(res, 500, "Failed to fetch implement variant");
    }
};
export const updateImplementVariantPricing = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementVariant.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement Variant not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement Variant")))
            return;
        if (existing.variantId == null)
            return sendError(res, 400, "Variant master is missing on this record");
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
            const masterVariant = await prisma.implementVariantMaster.findFirst({
                where: { id: variantId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(masterVariant, req, res, "Variant")))
                return;
            targetVariantId = variantId;
            data.variantId = variantId;
        }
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
            const masterVariant = await prisma.implementVariantMaster.findFirst({
                where: { id: targetVariantId, ...ownerWhere(req) },
            });
            if (!masterVariant ||
                masterVariant.modelId !== targetModelId ||
                masterVariant.brandId !== targetBrandId ||
                masterVariant.categoryId !== targetCategoryId)
                return sendError(res, 400, "Variant does not belong to this model/brand/category");
        }
        if (req.body.variantName !== undefined) {
            const name = String(req.body.variantName).trim();
            if (!name)
                return sendError(res, 400, "variantName cannot be empty");
            const dup = await prisma.implementVariant.findFirst({
                where: {
                    ...ownerWhere(req),
                    modelId: targetModelId,
                    variantName: name,
                    NOT: { id },
                },
            });
            if (dup)
                return sendError(res, 400, "Variant already exists for this model");
            data.variantName = name;
        }
        const purPrice = req.body.purPrice !== undefined
            ? Number(req.body.purPrice)
            : existing.purPrice;
        const purTaxPercent = req.body.purTaxPercent !== undefined
            ? Number(req.body.purTaxPercent)
            : existing.purTaxPercent;
        const exShowroomPrice = req.body.exShowroomPrice !== undefined
            ? Number(req.body.exShowroomPrice)
            : existing.exShowroomPrice;
        const exShowroomTaxPercent = req.body.exShowroomTaxPercent !== undefined
            ? Number(req.body.exShowroomTaxPercent)
            : existing.exShowroomTaxPercent;
        const insurance = req.body.insurance !== undefined
            ? Number(req.body.insurance)
            : existing.insurance;
        const insuranceTaxPercent = req.body.insuranceTaxPercent !== undefined
            ? Number(req.body.insuranceTaxPercent)
            : existing.insuranceTaxPercent;
        const rtoTaxPercent = req.body.rtoTaxPercent !== undefined
            ? req.body.rtoTaxPercent === null || req.body.rtoTaxPercent === "NONE"
                ? null
                : Number(req.body.rtoTaxPercent)
            : existing.rtoTaxPercent;
        const exWithTax = exShowroomPrice + (exShowroomPrice * exShowroomTaxPercent) / 100;
        const insWithTax = insurance + (insurance * insuranceTaxPercent) / 100;
        const rtoCharge = rtoTaxPercent !== null ? (exWithTax * rtoTaxPercent) / 100 : null;
        const salesPrice = exWithTax + insWithTax + (rtoCharge ?? 0);
        data.purPrice = purPrice;
        data.purTaxPercent = purTaxPercent;
        data.exShowroomPrice = exShowroomPrice;
        data.exShowroomTaxPercent = exShowroomTaxPercent;
        data.insurance = insurance;
        data.insuranceTaxPercent = insuranceTaxPercent;
        data.rtoTaxPercent = rtoTaxPercent;
        data.rtoCharge = rtoCharge;
        data.salesPrice = salesPrice;
        if (req.body.status !== undefined)
            data.status = req.body.status;
        const variant = await prisma.implementVariant.update({
            where: { id },
            data,
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantCode: true, variantName: true } },
            },
        });
        return res.status(200).json({ success: true, data: variant });
    }
    catch (e) {
        console.error("updateImplementVariantPricing:", e);
        return sendError(res, 500, "Failed to update implement variant");
    }
};
export const deleteImplementVariantPricing = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementVariant.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement Variant not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement Variant")))
            return;
        await prisma.implementVariant.delete({ where: { id } });
        return res
            .status(200)
            .json({ success: true, message: "Implement Variant deleted" });
    }
    catch (e) {
        console.error("deleteImplementVariantPricing:", e);
        return sendError(res, 500, "Failed to delete implement variant");
    }
};
//# sourceMappingURL=vendorImplementVariantPricing.js.map