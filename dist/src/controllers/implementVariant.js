import prisma from "../lib/prisma.js";
const toNum = (v, fallback = 0) => v === undefined || v === null || v === ""
    ? fallback
    : Number(v);
const round2 = (n) => Math.round(n * 100) / 100;
// ==========================================
// PRICING CALCULATION
// ==========================================
const buildPricing = (src) => {
    const purPrice = toNum(src.purPrice);
    const purTaxPercent = toNum(src.purTaxPercent, 18);
    const exShowroomPrice = toNum(src.exShowroomPrice);
    const exShowroomTaxPercent = toNum(src.exShowroomTaxPercent, 18);
    const insurance = toNum(src.insurance);
    const insuranceTaxPercent = toNum(src.insuranceTaxPercent, 18);
    const rtoSelected = src.rtoTaxPercent !== undefined &&
        src.rtoTaxPercent !== null &&
        src.rtoTaxPercent !== "" &&
        src.rtoTaxPercent !== "NONE";
    const rtoTaxPercent = rtoSelected
        ? Number(src.rtoTaxPercent)
        : null;
    const exWithTax = exShowroomPrice +
        (exShowroomPrice * exShowroomTaxPercent) / 100;
    const insWithTax = insurance +
        (insurance * insuranceTaxPercent) / 100;
    const rtoCharge = rtoSelected
        ? round2((exWithTax * rtoTaxPercent) / 100)
        : null;
    return {
        purPrice,
        purTaxPercent,
        exShowroomPrice,
        exShowroomTaxPercent,
        insurance,
        insuranceTaxPercent,
        rtoTaxPercent,
        rtoCharge,
        salesPrice: round2(exWithTax + insWithTax + (rtoCharge ?? 0)),
    };
};
// ==========================================
// VALIDATE MASTER VARIANT (Super Admin rows only)
// ==========================================
const validateMasterVariant = async (variantId, categoryId, brandId, modelId) => {
    return await prisma.implementVariantMaster.findFirst({
        where: {
            id: variantId,
            categoryId,
            brandId,
            modelId,
            status: "ACTIVE",
            vendorId: null,
        },
    });
};
// ==========================================
// COMMON INCLUDE
// ==========================================
const variantInclude = {
    category: true,
    brand: true,
    model: true,
    variant: true,
};
// ==========================================
// 1. CREATE
// ==========================================
export const createImplementVariant = async (req, res) => {
    try {
        const { variantId, categoryId, brandId, modelId, status, } = req.body;
        if (!variantId || !categoryId || !brandId || !modelId) {
            return res.status(400).json({
                success: false,
                message: "Category, Brand, Model and Variant are required",
            });
        }
        const masterVariant = await validateMasterVariant(Number(variantId), Number(categoryId), Number(brandId), Number(modelId));
        if (!masterVariant) {
            return res.status(400).json({
                success: false,
                message: "Invalid variant selected for this category, brand and model",
            });
        }
        // Duplicate check (Super Admin only)
        const existing = await prisma.implementVariant.findFirst({
            where: {
                modelId: Number(modelId),
                variantId: masterVariant.id,
                vendorId: null,
            },
        });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Pricing already exists for this variant",
            });
        }
        const variant = await prisma.implementVariant.create({
            data: {
                variantId: masterVariant.id,
                variantName: masterVariant.variantName,
                categoryId: masterVariant.categoryId,
                brandId: masterVariant.brandId,
                modelId: masterVariant.modelId,
                status: status || "ACTIVE",
                vendorId: null,
                ...buildPricing(req.body),
            },
            include: variantInclude,
        });
        return res.status(201).json({
            success: true,
            message: "Implement variant created successfully",
            data: variant,
        });
    }
    catch (error) {
        console.error("Create Implement Variant Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create variant",
        });
    }
};
// ==========================================
// 2. GET ALL
// ==========================================
export const getImplementVariants = async (req, res) => {
    try {
        const variants = await prisma.implementVariant.findMany({
            where: { vendorId: null },
            orderBy: {
                id: "desc",
            },
            include: {
                category: {
                    select: {
                        id: true,
                        categoryName: true,
                    },
                },
                brand: {
                    select: {
                        id: true,
                        brandName: true,
                    },
                },
                model: {
                    select: {
                        id: true,
                        modelName: true,
                    },
                },
                variant: {
                    select: {
                        id: true,
                        variantCode: true,
                        variantName: true,
                        image: true,
                    },
                },
            },
        });
        return res.status(200).json({
            success: true,
            data: variants,
        });
    }
    catch (error) {
        console.error("Get Implement Variants Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch variants",
        });
    }
};
// ==========================================
// 3. GET BY ID
// ==========================================
export const getImplementVariantById = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const variant = await prisma.implementVariant.findFirst({
            where: { id, vendorId: null },
            include: variantInclude,
        });
        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }
        return res.status(200).json({
            success: true,
            data: variant,
        });
    }
    catch (error) {
        console.error("Get Implement Variant Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch variant",
        });
    }
};
// ==========================================
// 4. UPDATE
// ==========================================
export const updateImplementVariant = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { variantId, categoryId, brandId, modelId, status, } = req.body;
        const existing = await prisma.implementVariant.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }
        if (!variantId || !categoryId || !brandId || !modelId) {
            return res.status(400).json({
                success: false,
                message: "Category, Brand, Model and Variant are required",
            });
        }
        const masterVariant = await validateMasterVariant(Number(variantId), Number(categoryId), Number(brandId), Number(modelId));
        if (!masterVariant) {
            return res.status(400).json({
                success: false,
                message: "Invalid variant selected",
            });
        }
        // Duplicate check excluding current record (Super Admin only)
        const duplicate = await prisma.implementVariant.findFirst({
            where: {
                modelId: Number(modelId),
                variantId: masterVariant.id,
                vendorId: null,
                NOT: {
                    id,
                },
            },
        });
        if (duplicate) {
            return res.status(400).json({
                success: false,
                message: "Pricing already exists for this variant",
            });
        }
        const variant = await prisma.implementVariant.update({
            where: { id },
            data: {
                variantId: masterVariant.id,
                variantName: masterVariant.variantName,
                categoryId: masterVariant.categoryId,
                brandId: masterVariant.brandId,
                modelId: masterVariant.modelId,
                status: status || existing.status,
                ...buildPricing({
                    ...existing,
                    ...req.body,
                }),
            },
            include: variantInclude,
        });
        return res.status(200).json({
            success: true,
            message: "Implement variant updated successfully",
            data: variant,
        });
    }
    catch (error) {
        console.error("Update Implement Variant Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update variant",
        });
    }
};
// ==========================================
// 5. DELETE
// ==========================================
export const deleteImplementVariant = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.implementVariant.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }
        await prisma.implementVariant.delete({
            where: { id },
        });
        return res.status(200).json({
            success: true,
            message: "Variant deleted successfully",
        });
    }
    catch (error) {
        console.error("Delete Implement Variant Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete variant",
        });
    }
};
//# sourceMappingURL=implementVariant.js.map