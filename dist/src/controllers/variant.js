import prisma from "../lib/prisma.js";
export const createVariant = async (req, res) => {
    try {
        const { categoryId, brandId, modelId, modelYearId, variantCode, variantName, status, } = req.body;
        // 🔒 scoped to Superadmin's own variant codes
        const existingVariant = await prisma.variant.findFirst({
            where: { vendorId: null, variantCode },
        });
        if (existingVariant) {
            return res.status(400).json({
                success: false,
                message: "Variant Code already exists",
            });
        }
        const image = req.file ? `/uploads/${req.file.filename}` : null;
        const variant = await prisma.variant.create({
            data: {
                vendorId: null, // 🔒 Superadmin-owned
                categoryId: Number(categoryId),
                brandId: Number(brandId),
                modelId: Number(modelId),
                modelYearId: Number(modelYearId),
                variantCode,
                variantName,
                image,
                status: status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: variant });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};
export const updateVariant = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { categoryId, brandId, modelId, modelYearId, variantCode, variantName, status, } = req.body;
        // 🔒 only Superadmin's own variant
        const existingVariant = await prisma.variant.findFirst({
            where: { id, vendorId: null },
        });
        if (!existingVariant) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }
        // 🔒 scoped duplicate check (same vendor scope)
        const existingCode = await prisma.variant.findFirst({
            where: {
                vendorId: null,
                variantCode,
                NOT: { id },
            },
        });
        if (existingCode) {
            return res.status(400).json({
                success: false,
                message: "Variant Code already exists",
            });
        }
        const image = req.file
            ? `/uploads/${req.file.filename}`
            : existingVariant.image;
        const variant = await prisma.variant.update({
            where: { id },
            data: {
                categoryId: Number(categoryId),
                brandId: Number(brandId),
                modelId: Number(modelId),
                modelYearId: Number(modelYearId),
                variantCode,
                variantName,
                image,
                status,
            },
        });
        return res.status(200).json({ success: true, data: variant });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};
export const getVariants = async (req, res) => {
    try {
        const variants = await prisma.variant.findMany({
            where: { vendorId: null }, // 🔒
            include: {
                category: true,
                brand: true,
                model: true,
                modelYear: true,
            },
            orderBy: { id: "desc" },
        });
        return res.status(200).json(variants);
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};
export const getVariantById = async (req, res) => {
    try {
        const variant = await prisma.variant.findFirst({
            where: { id: Number(req.params.id), vendorId: null }, // 🔒
            include: {
                category: true,
                brand: true,
                model: true,
                modelYear: true,
            },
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
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};
export const deleteVariant = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.variant.findFirst({
            where: { id, vendorId: null }, // 🔒
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }
        await prisma.variant.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Variant deleted successfully",
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};
//# sourceMappingURL=variant.js.map