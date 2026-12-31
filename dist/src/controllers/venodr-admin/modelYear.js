import prisma from "../../lib/prisma.js";
import { getVendorId, parseId, sendError, assertOwned } from "./utils.js";
export const createModelYear = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categoryId = parseId(req.body.categoryId);
        const brandId = parseId(req.body.brandId);
        const modelId = parseId(req.body.modelId);
        const modelYear = String(req.body.modelYear || "").trim();
        if (!categoryId || !brandId || !modelId)
            return sendError(res, 400, "categoryId, brandId and modelId are required");
        if (!modelYear)
            return sendError(res, 400, "modelYear is required");
        const [category, brand, model] = await Promise.all([
            prisma.category.findUnique({ where: { id: categoryId } }),
            prisma.brand.findUnique({ where: { id: brandId } }),
            prisma.model.findUnique({ where: { id: modelId } }),
        ]);
        if (!(await assertOwned(category, vendorId, res, "Category")))
            return;
        if (!(await assertOwned(brand, vendorId, res, "Brand")))
            return;
        if (!(await assertOwned(model, vendorId, res, "Model")))
            return;
        if (brand?.categoryId !== categoryId)
            return sendError(res, 400, "Brand does not belong to selected category");
        if (model?.brandId !== brandId || model.categoryId !== categoryId)
            return sendError(res, 400, "Model does not belong to selected brand/category");
        const existing = await prisma.modelYear.findFirst({
            where: { vendorId, modelId, modelYear },
        });
        if (existing)
            return sendError(res, 400, "Model year already exists for this model");
        const created = await prisma.modelYear.create({
            data: {
                vendorId,
                categoryId,
                brandId,
                modelId,
                modelYear,
                image: req.file?.filename || null,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: created });
    }
    catch (e) {
        console.error("createModelYear:", e);
        return sendError(res, 500, "Failed to create model year");
    }
};
export const getModelYears = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const years = await prisma.modelYear.findMany({
            where: { vendorId },
            include: { category: true, brand: true, model: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: years });
    }
    catch (e) {
        console.error("getModelYears:", e);
        return sendError(res, 500, "Failed to fetch model years");
    }
};
export const getActiveModelYears = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categoryId = req.query.categoryId ? parseId(req.query.categoryId) : null;
        const brandId = req.query.brandId ? parseId(req.query.brandId) : null;
        const modelId = req.query.modelId ? parseId(req.query.modelId) : null;
        const years = await prisma.modelYear.findMany({
            where: {
                vendorId,
                status: "ACTIVE",
                ...(categoryId ? { categoryId } : {}),
                ...(brandId ? { brandId } : {}),
                ...(modelId ? { modelId } : {}),
            },
            orderBy: { modelYear: "desc" },
        });
        return res.status(200).json({ success: true, data: years });
    }
    catch (e) {
        console.error("getActiveModelYears:", e);
        return sendError(res, 500, "Failed to fetch active model years");
    }
};
export const getModelYearById = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const year = await prisma.modelYear.findFirst({
            where: { id, vendorId },
            include: { category: true, brand: true, model: true },
        });
        if (!year)
            return sendError(res, 404, "Model year not found");
        return res.status(200).json({ success: true, data: year });
    }
    catch (e) {
        console.error("getModelYearById:", e);
        return sendError(res, 500, "Failed to fetch model year");
    }
};
export const updateModelYear = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.modelYear.findFirst({ where: { id, vendorId } });
        if (!existing)
            return sendError(res, 404, "Model year not found");
        const data = {};
        let categoryId = existing.categoryId;
        let brandId = existing.brandId;
        let modelId = existing.modelId;
        for (const field of ["categoryId", "brandId", "modelId"]) {
            if (req.body[field] !== undefined) {
                const val = parseId(req.body[field]);
                if (!val)
                    return sendError(res, 400, `Invalid ${field}`);
                if (field === "categoryId") {
                    const rec = await prisma.category.findUnique({ where: { id: val } });
                    if (!(await assertOwned(rec, vendorId, res, "Category")))
                        return;
                    categoryId = val;
                }
                if (field === "brandId") {
                    const rec = await prisma.brand.findUnique({ where: { id: val } });
                    if (!(await assertOwned(rec, vendorId, res, "Brand")))
                        return;
                    brandId = val;
                }
                if (field === "modelId") {
                    const rec = await prisma.model.findUnique({ where: { id: val } });
                    if (!(await assertOwned(rec, vendorId, res, "Model")))
                        return;
                    modelId = val;
                }
                data[field] = val;
            }
        }
        if (data.categoryId || data.brandId || data.modelId) {
            const [brand, model] = await Promise.all([
                prisma.brand.findUnique({ where: { id: brandId } }),
                prisma.model.findUnique({ where: { id: modelId } }),
            ]);
            if (!brand || brand.categoryId !== categoryId)
                return sendError(res, 400, "Brand does not belong to selected category");
            if (!model || model.brandId !== brandId || model.categoryId !== categoryId)
                return sendError(res, 400, "Model does not belong to selected brand/category");
        }
        if (req.body.modelYear !== undefined) {
            const year = String(req.body.modelYear).trim();
            if (!year)
                return sendError(res, 400, "modelYear cannot be empty");
            const dup = await prisma.modelYear.findFirst({
                where: { vendorId, modelId, modelYear: year, NOT: { id } },
            });
            if (dup)
                return sendError(res, 400, "Model year already exists for this model");
            data.modelYear = year;
        }
        if (req.body.status !== undefined)
            data.status = req.body.status;
        if (req.file)
            data.image = req.file.filename;
        const updated = await prisma.modelYear.update({ where: { id }, data });
        return res.status(200).json({ success: true, data: updated });
    }
    catch (e) {
        console.error("updateModelYear:", e);
        return sendError(res, 500, "Failed to update model year");
    }
};
export const deleteModelYear = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.modelYear.findFirst({ where: { id, vendorId } });
        if (!existing)
            return sendError(res, 404, "Model year not found");
        await prisma.modelYear.delete({ where: { id } });
        return res.status(200).json({ success: true, message: "Model year deleted" });
    }
    catch (e) {
        console.error("deleteModelYear:", e);
        return sendError(res, 500, "Failed to delete model year");
    }
};
//# sourceMappingURL=modelYear.js.map