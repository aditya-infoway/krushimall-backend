import prisma from "../../lib/prisma.js";
import { getVendorId, parseId, sendError, assertOwned } from "./utils.js";
export const createColour = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const modelId = parseId(req.body.modelId);
        const variantId = req.body.variantId ? parseId(req.body.variantId) : null;
        const colourName = String(req.body.colourName || "").trim();
        const colourCode = String(req.body.colourCode || "").trim();
        if (!modelId)
            return sendError(res, 400, "modelId is required");
        if (!colourName)
            return sendError(res, 400, "colourName is required");
        if (!colourCode)
            return sendError(res, 400, "colourCode is required");
        const model = await prisma.model.findUnique({ where: { id: modelId } });
        if (!(await assertOwned(model, vendorId, res, "Model")))
            return;
        if (variantId) {
            const variant = await prisma.variant.findUnique({ where: { id: variantId } });
            if (!(await assertOwned(variant, vendorId, res, "Variant")))
                return;
            if (variant.modelId !== modelId)
                return sendError(res, 400, "Variant does not belong to selected model");
        }
        const existing = await prisma.colour.findFirst({
            where: { vendorId, modelId, colourName },
        });
        if (existing)
            return sendError(res, 400, "Colour already exists for this model");
        const colour = await prisma.colour.create({
            data: {
                vendorId,
                modelId,
                variantId: variantId ?? null,
                colourName,
                colourCode,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: colour });
    }
    catch (e) {
        console.error("createColour:", e);
        return sendError(res, 500, "Failed to create colour");
    }
};
export const getColours = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const colours = await prisma.colour.findMany({
            where: { vendorId },
            include: { model: true, variant: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: colours });
    }
    catch (e) {
        console.error("getColours:", e);
        return sendError(res, 500, "Failed to fetch colours");
    }
};
export const getActiveColours = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const modelId = req.query.modelId ? parseId(req.query.modelId) : null;
        const variantId = req.query.variantId ? parseId(req.query.variantId) : null;
        const colours = await prisma.colour.findMany({
            where: {
                vendorId,
                status: "ACTIVE",
                ...(modelId ? { modelId } : {}),
                ...(variantId ? { variantId } : {}),
            },
            orderBy: { colourName: "asc" },
        });
        return res.status(200).json({ success: true, data: colours });
    }
    catch (e) {
        console.error("getActiveColours:", e);
        return sendError(res, 500, "Failed to fetch active colours");
    }
};
export const getColourById = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const colour = await prisma.colour.findFirst({
            where: { id, vendorId },
            include: { model: true, variant: true },
        });
        if (!colour)
            return sendError(res, 404, "Colour not found");
        return res.status(200).json({ success: true, data: colour });
    }
    catch (e) {
        console.error("getColourById:", e);
        return sendError(res, 500, "Failed to fetch colour");
    }
};
export const updateColour = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.colour.findFirst({ where: { id, vendorId } });
        if (!existing)
            return sendError(res, 404, "Colour not found");
        const data = {};
        let modelId = existing.modelId;
        if (req.body.modelId !== undefined) {
            const mid = parseId(req.body.modelId);
            if (!mid)
                return sendError(res, 400, "Invalid modelId");
            const model = await prisma.model.findUnique({ where: { id: mid } });
            if (!(await assertOwned(model, vendorId, res, "Model")))
                return;
            modelId = mid;
            data.modelId = mid;
        }
        if (req.body.variantId !== undefined) {
            if (req.body.variantId === null || req.body.variantId === "") {
                data.variantId = null;
            }
            else {
                const vid = parseId(req.body.variantId);
                if (!vid)
                    return sendError(res, 400, "Invalid variantId");
                const variant = await prisma.variant.findUnique({ where: { id: vid } });
                if (!(await assertOwned(variant, vendorId, res, "Variant")))
                    return;
                if (variant.modelId !== modelId)
                    return sendError(res, 400, "Variant does not belong to selected model");
                data.variantId = vid;
            }
        }
        if (req.body.colourName !== undefined) {
            const name = String(req.body.colourName).trim();
            if (!name)
                return sendError(res, 400, "colourName cannot be empty");
            const dup = await prisma.colour.findFirst({
                where: { vendorId, modelId, colourName: name, NOT: { id } },
            });
            if (dup)
                return sendError(res, 400, "Colour already exists for this model");
            data.colourName = name;
        }
        if (req.body.colourCode !== undefined) {
            const code = String(req.body.colourCode).trim();
            if (!code)
                return sendError(res, 400, "colourCode cannot be empty");
            data.colourCode = code;
        }
        if (req.body.status !== undefined)
            data.status = req.body.status;
        const colour = await prisma.colour.update({ where: { id }, data });
        return res.status(200).json({ success: true, data: colour });
    }
    catch (e) {
        console.error("updateColour:", e);
        return sendError(res, 500, "Failed to update colour");
    }
};
export const deleteColour = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.colour.findFirst({ where: { id, vendorId } });
        if (!existing)
            return sendError(res, 404, "Colour not found");
        await prisma.colour.delete({ where: { id } });
        return res.status(200).json({ success: true, message: "Colour deleted" });
    }
    catch (e) {
        console.error("deleteColour:", e);
        return sendError(res, 500, "Failed to delete colour");
    }
};
//# sourceMappingURL=colour.js.map