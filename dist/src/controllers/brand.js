import prisma from "../lib/prisma.js";
export const createBrand = async (req, res) => {
    try {
        const existingBrand = await prisma.brand.findFirst({
            where: {
                vendorId: null, // 🔒 Superadmin scope
                brandName: req.body.brandName,
                categoryId: Number(req.body.categoryId),
            },
        });
        if (existingBrand) {
            return res.status(400).json({
                success: false,
                message: "Brand already exists",
            });
        }
        const brand = await prisma.brand.create({
            data: {
                vendorId: null, // 🔒 Superadmin-owned
                categoryId: Number(req.body.categoryId),
                brandName: req.body.brandName,
                image: req.file?.filename || null,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: brand });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to create brand",
        });
    }
};
export const getBrands = async (req, res) => {
    try {
        const brands = await prisma.brand.findMany({
            where: { vendorId: null }, // 🔒
            include: { category: true },
            orderBy: { id: "desc" },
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
            message: "Failed to fetch brands",
        });
    }
};
export const getBrandById = async (req, res) => {
    try {
        const brand = await prisma.brand.findFirst({
            where: { id: Number(req.params.id), vendorId: null }, // 🔒
            include: { category: true },
        });
        if (!brand) {
            return res.status(404).json({
                success: false,
                message: "Brand not found",
            });
        }
        return res.status(200).json({ success: true, data: brand });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch brand",
        });
    }
};
export const updateBrand = async (req, res) => {
    try {
        const id = Number(req.params.id);
        // 🔒 only Superadmin's own brand
        const existing = await prisma.brand.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Brand not found",
            });
        }
        const updateData = {
            categoryId: Number(req.body.categoryId),
            brandName: req.body.brandName,
            status: req.body.status,
        };
        if (req.file)
            updateData.image = req.file.filename;
        const brand = await prisma.brand.update({
            where: { id },
            data: updateData,
        });
        return res.status(200).json({ success: true, data: brand });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to update brand",
        });
    }
};
export const deleteBrand = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.brand.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Brand not found",
            });
        }
        await prisma.brand.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Brand deleted successfully",
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete brand",
        });
    }
};
export const getActiveBrands = async (req, res) => {
    try {
        const brands = await prisma.brand.findMany({
            where: { vendorId: null, status: "ACTIVE" }, // 🔒
            include: { category: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: brands });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch active brands",
        });
    }
};
//# sourceMappingURL=brand.js.map