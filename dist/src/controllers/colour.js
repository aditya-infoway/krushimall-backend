import prisma from "../lib/prisma.js";
export const createColour = async (req, res) => {
    try {
        const modelId = Number(req.body.modelId);
        const colourName = String(req.body.colourName || "").trim();
        // 🔒 prevent duplicate for Superadmin's own colours
        const existing = await prisma.colour.findFirst({
            where: { vendorId: null, modelId, colourName },
        });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Colour already exists for this model",
            });
        }
        const colour = await prisma.colour.create({
            data: {
                vendorId: null, // 🔒 Superadmin-owned
                modelId,
                variantId: req.body.variantId ? Number(req.body.variantId) : null,
                showroomVariantId: req.body.showroomVariantId
                    ? Number(req.body.showroomVariantId)
                    : null,
                colourName,
                colourCode: req.body.colourCode,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({
            success: true,
            data: colour,
            message: "Colour created successfully",
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to create colour",
        });
    }
};
export const getColours = async (req, res) => {
    try {
        const colours = await prisma.colour.findMany({
            where: { vendorId: null }, // 🔒
            include: { model: true, variant: true, showroomVariant: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: colours });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch colours",
        });
    }
};
export const getColourById = async (req, res) => {
    try {
        const colour = await prisma.colour.findFirst({
            where: { id: Number(req.params.id), vendorId: null }, // 🔒
            include: { model: true, variant: true, showroomVariant: true },
        });
        if (!colour) {
            return res.status(404).json({
                success: false,
                message: "Colour not found",
            });
        }
        return res.status(200).json({ success: true, data: colour });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch colour",
        });
    }
};
export const updateColour = async (req, res) => {
    try {
        const id = Number(req.params.id);
        // 🔒 only Superadmin's own rows
        const existing = await prisma.colour.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Colour not found",
            });
        }
        const updateData = {};
        if (req.body.modelId)
            updateData.modelId = Number(req.body.modelId);
        if (req.body.variantId !== undefined)
            updateData.variantId = req.body.variantId
                ? Number(req.body.variantId)
                : null;
        if (req.body.showroomVariantId !== undefined)
            updateData.showroomVariantId = req.body.showroomVariantId
                ? Number(req.body.showroomVariantId)
                : null;
        if (req.body.colourName !== undefined)
            updateData.colourName = req.body.colourName;
        if (req.body.colourCode !== undefined)
            updateData.colourCode = req.body.colourCode;
        if (req.body.status !== undefined)
            updateData.status = req.body.status;
        const colour = await prisma.colour.update({
            where: { id },
            data: updateData,
        });
        return res.status(200).json({
            success: true,
            data: colour,
            message: "Colour updated successfully",
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to update colour",
        });
    }
};
export const deleteColour = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.colour.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Colour not found",
            });
        }
        await prisma.colour.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Colour deleted successfully",
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete colour",
        });
    }
};
export const toggleColourStatus = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const colour = await prisma.colour.findFirst({
            where: { id, vendorId: null }, // 🔒
        });
        if (!colour) {
            return res.status(404).json({
                success: false,
                message: "Colour not found",
            });
        }
        const updatedColour = await prisma.colour.update({
            where: { id },
            data: {
                status: colour.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
            },
        });
        return res.status(200).json({
            success: true,
            data: updatedColour,
            message: "Status updated successfully",
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to update status",
        });
    }
};
export const updateColourCode = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { colourCode } = req.body;
        const existing = await prisma.colour.findFirst({
            where: { id, vendorId: null },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Colour not found",
            });
        }
        const colour = await prisma.colour.update({
            where: { id },
            data: { colourCode },
        });
        return res.status(200).json({
            success: true,
            data: colour,
            message: "Colour updated successfully",
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to update colour",
        });
    }
};
export const getActiveColours = async (req, res) => {
    try {
        const colours = await prisma.colour.findMany({
            where: { vendorId: null, status: "ACTIVE" }, // 🔒
            include: { model: true, variant: true, showroomVariant: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: colours });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch active colours",
        });
    }
};
//# sourceMappingURL=colour.js.map