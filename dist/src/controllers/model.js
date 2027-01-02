import prisma from "../lib/prisma.js";
export const createModel = async (req, res) => {
    try {
        const existingModel = await prisma.model.findFirst({
            where: {
                vendorId: null, // 🔒 Superadmin scope
                modelName: req.body.modelName,
                brandId: Number(req.body.brandId),
            },
        });
        if (existingModel) {
            return res.status(400).json({
                success: false,
                message: "Model already exists",
            });
        }
        const model = await prisma.model.create({
            data: {
                vendorId: null, // 🔒 Superadmin-owned
                categoryId: Number(req.body.categoryId),
                brandId: Number(req.body.brandId),
                modelName: req.body.modelName,
                image: req.file?.filename || null,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: model });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to create model",
        });
    }
};
export const getModels = async (req, res) => {
    try {
        const models = await prisma.model.findMany({
            where: { vendorId: null }, // 🔒
            include: { category: true, brand: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: models });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch models",
        });
    }
};
export const getModelById = async (req, res) => {
    try {
        const model = await prisma.model.findFirst({
            where: { id: Number(req.params.id), vendorId: null }, // 🔒
            include: { category: true, brand: true },
        });
        if (!model) {
            return res.status(404).json({
                success: false,
                message: "Model not found",
            });
        }
        return res.status(200).json({ success: true, data: model });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch model",
        });
    }
};
export const updateModel = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.model.findFirst({
            where: { id, vendorId: null }, // 🔒
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Model not found",
            });
        }
        const updateData = {
            categoryId: Number(req.body.categoryId),
            brandId: Number(req.body.brandId),
            modelName: req.body.modelName,
            status: req.body.status,
        };
        if (req.file)
            updateData.image = req.file.filename;
        const model = await prisma.model.update({
            where: { id },
            data: updateData,
        });
        return res.status(200).json({ success: true, data: model });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to update model",
        });
    }
};
export const deleteModel = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.model.findFirst({
            where: { id, vendorId: null }, // 🔒
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Model not found",
            });
        }
        await prisma.model.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Model deleted successfully",
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete model",
        });
    }
};
export const getActiveModels = async (req, res) => {
    try {
        const models = await prisma.model.findMany({
            where: { vendorId: null, status: "ACTIVE" }, // 🔒
            include: { category: true, brand: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: models });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch active models",
        });
    }
};
//# sourceMappingURL=model.js.map