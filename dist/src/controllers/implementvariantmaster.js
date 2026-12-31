import prisma from "../lib/prisma.js";
const include = {
    category: true,
    brand: true,
    model: true,
};
const serverError = (res, error) => {
    console.error(error);
    return res.status(500).json({
        success: false,
        message: "Internal Server Error",
    });
};
// Brand us category ka ho aur Model us brand ka ho (Super Admin rows)
const validateHierarchy = async (categoryId, brandId, modelId) => {
    const brand = await prisma.implementBrand.findFirst({
        where: { id: brandId, vendorId: null },
    });
    if (!brand || brand.categoryId !== categoryId) {
        return "Selected brand does not belong to the selected category";
    }
    const model = await prisma.implementModel.findFirst({
        where: { id: modelId, vendorId: null },
    });
    if (!model || model.brandId !== brandId) {
        return "Selected model does not belong to the selected brand";
    }
    return null;
};
export const createImplementVariantMaster = async (req, res) => {
    try {
        const { categoryId, brandId, modelId, variantCode, variantName, status } = req.body;
        if (!categoryId || !brandId || !modelId || !variantCode || !variantName) {
            return res.status(400).json({
                success: false,
                message: "Category, Brand, Model, Variant Code and Variant Name are required",
            });
        }
        const code = String(variantCode).trim();
        const existing = await prisma.implementVariantMaster.findFirst({
            where: {
                variantCode: { equals: code, mode: "insensitive" },
                vendorId: null,
            },
        });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Variant Code already exists",
            });
        }
        const hierarchyError = await validateHierarchy(Number(categoryId), Number(brandId), Number(modelId));
        if (hierarchyError) {
            return res.status(400).json({ success: false, message: hierarchyError });
        }
        const image = req.file ? `/uploads/${req.file.filename}` : null;
        const variant = await prisma.implementVariantMaster.create({
            data: {
                categoryId: Number(categoryId),
                brandId: Number(brandId),
                modelId: Number(modelId),
                variantCode,
                variantName,
                image,
                status: status || "ACTIVE",
                vendorId: null,
            },
            include,
        });
        return res.status(201).json({ success: true, data: variant });
    }
    catch (error) {
        return serverError(res, error);
    }
};
export const updateImplementVariantMaster = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { categoryId, brandId, modelId, variantCode, variantName, status } = req.body;
        const existing = await prisma.implementVariantMaster.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }
        if (!categoryId || !brandId || !modelId || !variantCode || !variantName) {
            return res.status(400).json({
                success: false,
                message: "Category, Brand, Model, Variant Code and Variant Name are required",
            });
        }
        const code = String(variantCode).trim();
        const existingCode = await prisma.implementVariantMaster.findFirst({
            where: {
                variantCode: { equals: code, mode: "insensitive" },
                vendorId: null,
                NOT: { id },
            },
        });
        if (existingCode) {
            return res.status(400).json({
                success: false,
                message: "Variant Code already exists",
            });
        }
        const hierarchyError = await validateHierarchy(Number(categoryId), Number(brandId), Number(modelId));
        if (hierarchyError) {
            return res.status(400).json({ success: false, message: hierarchyError });
        }
        const image = req.file ? `/uploads/${req.file.filename}` : existing.image;
        const variant = await prisma.implementVariantMaster.update({
            where: { id },
            data: {
                categoryId: Number(categoryId),
                brandId: Number(brandId),
                modelId: Number(modelId),
                variantCode,
                variantName,
                image,
                status: status || existing.status,
            },
            include,
        });
        return res.status(200).json({ success: true, data: variant });
    }
    catch (error) {
        return serverError(res, error);
    }
};
export const getImplementVariantMasters = async (req, res) => {
    try {
        const variants = await prisma.implementVariantMaster.findMany({
            where: { vendorId: null },
            include,
            orderBy: { id: "desc" },
        });
        return res.status(200).json(variants);
    }
    catch (error) {
        return serverError(res, error);
    }
};
export const getImplementVariantMasterById = async (req, res) => {
    try {
        const variant = await prisma.implementVariantMaster.findFirst({
            where: { id: Number(req.params.id), vendorId: null },
            include,
        });
        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }
        return res.status(200).json(variant);
    }
    catch (error) {
        return serverError(res, error);
    }
};
export const deleteImplementVariantMaster = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.implementVariantMaster.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }
        await prisma.implementVariantMaster.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Variant deleted successfully",
        });
    }
    catch (error) {
        return serverError(res, error);
    }
};
//# sourceMappingURL=implementvariantmaster.js.map