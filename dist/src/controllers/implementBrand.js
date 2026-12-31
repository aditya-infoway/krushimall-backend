import prisma from "../lib/prisma.js";
export const createImplementBrand = async (req, res) => {
    try {
        const { brandName, categoryId, status } = req.body;
        // Check duplicate within the same category (Super Admin only)
        const existing = await prisma.implementBrand.findFirst({
            where: {
                brandName: brandName,
                categoryId: Number(categoryId),
                vendorId: null,
            },
        });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Brand already exists in this category",
            });
        }
        const brand = await prisma.implementBrand.create({
            data: {
                brandName,
                categoryId: Number(categoryId),
                status: status || "ACTIVE",
                vendorId: null,
            },
            include: {
                category: true,
            },
        });
        return res.status(201).json({
            success: true,
            data: brand,
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to create implement brand",
        });
    }
};
export const getImplementBrands = async (req, res) => {
    try {
        const brands = await prisma.implementBrand.findMany({
            where: { vendorId: null },
            orderBy: { id: "desc" },
            include: {
                category: true,
            },
        });
        return res.status(200).json({
            success: true,
            data: brands,
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch implement brands",
        });
    }
};
export const getImplementBrandById = async (req, res) => {
    try {
        const brand = await prisma.implementBrand.findFirst({
            where: { id: Number(req.params.id), vendorId: null },
            include: { category: true },
        });
        if (!brand) {
            return res.status(404).json({
                success: false,
                message: "Implement Brand not found",
            });
        }
        return res.status(200).json({
            success: true,
            data: brand,
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch implement brand",
        });
    }
};
export const updateImplementBrand = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.implementBrand.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Implement Brand not found",
            });
        }
        const { brandName, categoryId, status } = req.body;
        const brand = await prisma.implementBrand.update({
            where: { id },
            data: {
                brandName,
                categoryId: Number(categoryId),
                status,
            },
            include: {
                category: true,
            },
        });
        return res.status(200).json({
            success: true,
            data: brand,
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to update implement brand",
        });
    }
};
export const deleteImplementBrand = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.implementBrand.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Implement Brand not found",
            });
        }
        await prisma.implementBrand.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Implement Brand deleted successfully",
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete implement brand",
        });
    }
};
//# sourceMappingURL=implementBrand.js.map