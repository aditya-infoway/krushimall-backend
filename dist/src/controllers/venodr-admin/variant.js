import prisma from "../../lib/prisma.js";
import { getVendorId, parseId, sendError, assertOwned } from "./utils.js";
export const createVariant = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categoryId = parseId(req.body.categoryId);
        const brandId = parseId(req.body.brandId);
        const modelId = parseId(req.body.modelId);
        const modelYearId = parseId(req.body.modelYearId);
        const variantCode = String(req.body.variantCode || "").trim();
        const variantName = String(req.body.variantName || "").trim();
        if (!categoryId || !brandId || !modelId || !modelYearId)
            return sendError(res, 400, "categoryId, brandId, modelId, modelYearId are required");
        if (!variantCode)
            return sendError(res, 400, "variantCode is required");
        if (!variantName)
            return sendError(res, 400, "variantName is required");
        const [category, brand, model, modelYear] = await Promise.all([
            prisma.category.findUnique({ where: { id: categoryId } }),
            prisma.brand.findUnique({ where: { id: brandId } }),
            prisma.model.findUnique({ where: { id: modelId } }),
            prisma.modelYear.findUnique({ where: { id: modelYearId } }),
        ]);
        if (!(await assertOwned(category, vendorId, res, "Category")))
            return;
        if (!(await assertOwned(brand, vendorId, res, "Brand")))
            return;
        if (!(await assertOwned(model, vendorId, res, "Model")))
            return;
        if (!(await assertOwned(modelYear, vendorId, res, "Model Year")))
            return;
        if (brand.categoryId !== categoryId)
            return sendError(res, 400, "Brand does not belong to selected category");
        if (model.brandId !== brandId || model.categoryId !== categoryId)
            return sendError(res, 400, "Model does not belong to selected brand/category");
        if (modelYear.modelId !== modelId ||
            modelYear.brandId !== brandId ||
            modelYear.categoryId !== categoryId)
            return sendError(res, 400, "Model Year does not belong to selected model");
        const dupCode = await prisma.variant.findFirst({
            where: { vendorId, variantCode },
        });
        if (dupCode)
            return sendError(res, 400, "Variant Code already exists");
        const image = req.file ? `/uploads/${req.file.filename}` : null;
        const variant = await prisma.variant.create({
            data: {
                vendorId,
                categoryId,
                brandId,
                modelId,
                modelYearId,
                variantCode,
                variantName,
                image,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: variant });
    }
    catch (e) {
        console.error("createVariant:", e);
        return sendError(res, 500, "Failed to create variant");
    }
};
export const getVariants = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const variants = await prisma.variant.findMany({
            where: { vendorId },
            include: { category: true, brand: true, model: true, modelYear: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json(variants);
    }
    catch (e) {
        console.error("getVariants:", e);
        return sendError(res, 500, "Failed to fetch variants");
    }
};
export const getActiveVariants = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categoryId = req.query.categoryId ? parseId(req.query.categoryId) : null;
        const brandId = req.query.brandId ? parseId(req.query.brandId) : null;
        const modelId = req.query.modelId ? parseId(req.query.modelId) : null;
        const modelYearId = req.query.modelYearId ? parseId(req.query.modelYearId) : null;
        const variants = await prisma.variant.findMany({
            where: {
                vendorId,
                status: "ACTIVE",
                ...(categoryId ? { categoryId } : {}),
                ...(brandId ? { brandId } : {}),
                ...(modelId ? { modelId } : {}),
                ...(modelYearId ? { modelYearId } : {}),
            },
            include: { category: true, brand: true, model: true, modelYear: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: variants });
    }
    catch (e) {
        console.error("getActiveVariants:", e);
        return sendError(res, 500, "Failed to fetch active variants");
    }
};
export const getVariantById = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const variant = await prisma.variant.findFirst({
            where: { id, vendorId },
            include: { category: true, brand: true, model: true, modelYear: true },
        });
        if (!variant)
            return sendError(res, 404, "Variant not found");
        return res.status(200).json(variant);
    }
    catch (e) {
        console.error("getVariantById:", e);
        return sendError(res, 500, "Failed to fetch variant");
    }
};
export const updateVariant = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.variant.findFirst({ where: { id, vendorId } });
        if (!existing)
            return sendError(res, 404, "Variant not found");
        const categoryId = req.body.categoryId ? parseId(req.body.categoryId) : existing.categoryId;
        const brandId = req.body.brandId ? parseId(req.body.brandId) : existing.brandId;
        const modelId = req.body.modelId ? parseId(req.body.modelId) : existing.modelId;
        const modelYearId = req.body.modelYearId ? parseId(req.body.modelYearId) : existing.modelYearId;
        if (!categoryId || !brandId || !modelId || !modelYearId)
            return sendError(res, 400, "Invalid parent ids");
        const [category, brand, model, modelYear] = await Promise.all([
            prisma.category.findUnique({ where: { id: categoryId } }),
            prisma.brand.findUnique({ where: { id: brandId } }),
            prisma.model.findUnique({ where: { id: modelId } }),
            prisma.modelYear.findUnique({ where: { id: modelYearId } }),
        ]);
        if (!(await assertOwned(category, vendorId, res, "Category")))
            return;
        if (!(await assertOwned(brand, vendorId, res, "Brand")))
            return;
        if (!(await assertOwned(model, vendorId, res, "Model")))
            return;
        if (!(await assertOwned(modelYear, vendorId, res, "Model Year")))
            return;
        if (brand.categoryId !== categoryId)
            return sendError(res, 400, "Brand does not belong to selected category");
        if (model.brandId !== brandId || model.categoryId !== categoryId)
            return sendError(res, 400, "Model does not belong to selected brand/category");
        if (modelYear.modelId !== modelId ||
            modelYear.brandId !== brandId ||
            modelYear.categoryId !== categoryId)
            return sendError(res, 400, "Model Year does not belong to selected model");
        const variantCode = req.body.variantCode !== undefined
            ? String(req.body.variantCode).trim()
            : existing.variantCode;
        if (!variantCode)
            return sendError(res, 400, "variantCode is required");
        const dupCode = await prisma.variant.findFirst({
            where: { vendorId, variantCode, NOT: { id } },
        });
        if (dupCode)
            return sendError(res, 400, "Variant Code already exists");
        const variantName = req.body.variantName !== undefined
            ? String(req.body.variantName).trim()
            : existing.variantName;
        if (!variantName)
            return sendError(res, 400, "variantName is required");
        const image = req.file ? `/uploads/${req.file.filename}` : existing.image;
        const variant = await prisma.variant.update({
            where: { id },
            data: {
                categoryId,
                brandId,
                modelId,
                modelYearId,
                variantCode,
                variantName,
                image,
                status: req.body.status ?? existing.status,
            },
        });
        return res.status(200).json({ success: true, data: variant });
    }
    catch (e) {
        console.error("updateVariant:", e);
        return sendError(res, 500, "Failed to update variant");
    }
};
export const deleteVariant = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.variant.findFirst({ where: { id, vendorId } });
        if (!existing)
            return sendError(res, 404, "Variant not found");
        await prisma.variant.delete({ where: { id } });
        return res.status(200).json({ success: true, message: "Variant deleted successfully" });
    }
    catch (e) {
        console.error("deleteVariant:", e);
        return sendError(res, 500, "Failed to delete variant");
    }
};
//# sourceMappingURL=variant.js.map