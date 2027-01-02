import prisma from "../lib/prisma.js";
export const createModelYear = async (req, res) => {
    try {
        const existingModelYear = await prisma.modelYear.findFirst({
            where: {
                vendorId: null, // 🔒 Superadmin scope
                modelId: Number(req.body.modelId),
                modelYear: req.body.modelYear,
            },
        });
        if (existingModelYear) {
            return res.status(400).json({
                success: false,
                message: "Model Year already exists",
            });
        }
        const modelYear = await prisma.modelYear.create({
            data: {
                vendorId: null, // 🔒 Superadmin-owned
                categoryId: Number(req.body.categoryId),
                brandId: Number(req.body.brandId),
                modelId: Number(req.body.modelId),
                modelYear: req.body.modelYear,
                image: req.file?.filename || null,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: modelYear });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to create model year",
        });
    }
};
export const getModelYears = async (req, res) => {
    try {
        const modelYears = await prisma.modelYear.findMany({
            where: { vendorId: null }, // 🔒
            include: { category: true, brand: true, model: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: modelYears });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch model years",
        });
    }
};
export const getModelYearById = async (req, res) => {
    try {
        const modelYear = await prisma.modelYear.findFirst({
            where: { id: Number(req.params.id), vendorId: null }, // 🔒
            include: { category: true, brand: true, model: true },
        });
        if (!modelYear) {
            return res.status(404).json({
                success: false,
                message: "Model Year not found",
            });
        }
        return res.status(200).json({ success: true, data: modelYear });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch model year",
        });
    }
};
export const updateModelYear = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.modelYear.findFirst({
            where: { id, vendorId: null }, // 🔒
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Model Year not found",
            });
        }
        const updateData = {
            categoryId: Number(req.body.categoryId),
            brandId: Number(req.body.brandId),
            modelId: Number(req.body.modelId),
            modelYear: req.body.modelYear,
            status: req.body.status,
        };
        if (req.file)
            updateData.image = req.file.filename;
        const modelYear = await prisma.modelYear.update({
            where: { id },
            data: updateData,
        });
        return res.status(200).json({ success: true, data: modelYear });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to update model year",
        });
    }
};
export const deleteModelYear = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.modelYear.findFirst({
            where: { id, vendorId: null }, // 🔒
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Model Year not found",
            });
        }
        await prisma.modelYear.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Model Year deleted successfully",
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete model year",
        });
    }
};
export const getActiveModelYears = async (req, res) => {
    try {
        const modelYears = await prisma.modelYear.findMany({
            where: { vendorId: null, status: "ACTIVE" }, // 🔒
            include: { category: true, brand: true, model: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: modelYears });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch active model years",
        });
    }
};
//# sourceMappingURL=modelYear.js.map