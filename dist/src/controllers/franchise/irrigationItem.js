import prisma from "../../lib/prisma.js";
const getFranchiseId = (req) => req.franchise.id;
// Create Irrigation Item
export const createIrrigationItem = async (req, res) => {
    try {
        const body = req.body || {};
        const { productName, itemCode, shortName, brandId, model, category, productType, material, sizeDiameter, lengthCoilM, pressureRating, flowRateLph, emitterSpacingCm, wallThicknessMm, connectionType, pumpHp, phase, headM, hsnCode, unit, taxSlab, purchasePrice, salesPrice, mrp, openingStock, minimumStock, barCode, warrantyMonths, isiBisMark, suitableCrop, status, } = body;
        if (!productName?.trim() || !itemCode?.trim() || !brandId) {
            return res.status(400).json({
                success: false,
                message: "Product Name, Item Code and Brand are required",
            });
        }
        // Validate brand exists & is active
        const brand = await prisma.irrigationBrand.findFirst({
            where: {
                id: Number(brandId),
                status: "ACTIVE",
                franchiseId: getFranchiseId(req),
            },
        });
        if (!brand) {
            return res.status(400).json({
                success: false,
                message: "Selected Irrigation Brand not found or inactive",
            });
        }
        const existing = await prisma.irrigationItem.findFirst({
            where: { itemCode: itemCode.trim(), franchiseId: getFranchiseId(req) },
        });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Item Code already exists",
            });
        }
        const item = await prisma.irrigationItem.create({
            data: {
                franchiseId: getFranchiseId(req),
                productName: productName.trim(),
                itemCode: itemCode.trim(),
                shortName: shortName || null,
                brandId: Number(brandId),
                model: model || null,
                category: category || "",
                productType: productType || "",
                material: material || "",
                sizeDiameter: sizeDiameter || "",
                lengthCoilM: lengthCoilM ? Number(lengthCoilM) : null,
                pressureRating: pressureRating || null,
                flowRateLph: flowRateLph ? Number(flowRateLph) : null,
                emitterSpacingCm: emitterSpacingCm ? Number(emitterSpacingCm) : null,
                wallThicknessMm: wallThicknessMm ? Number(wallThicknessMm) : null,
                connectionType: connectionType || null,
                pumpHp: pumpHp || null,
                phase: phase || null,
                headM: headM ? Number(headM) : null,
                hsnCode: hsnCode || null,
                unit: unit || "PCS",
                taxSlab: taxSlab ? Number(taxSlab) : 0,
                purchasePrice: purchasePrice ? Number(purchasePrice) : 0,
                salesPrice: salesPrice ? Number(salesPrice) : 0,
                mrp: mrp ? Number(mrp) : 0,
                openingStock: openingStock ? Number(openingStock) : 0,
                minimumStock: minimumStock ? Number(minimumStock) : 0,
                barCode: barCode || null,
                warrantyMonths: warrantyMonths ? Number(warrantyMonths) : null,
                isiBisMark: isiBisMark || null,
                suitableCrop: suitableCrop || null,
                status: status || "ACTIVE",
            },
            include: { irrigationBrand: true },
        });
        return res.status(201).json({ success: true, data: item });
    }
    catch (error) {
        console.error("CREATE IRRIGATION ITEM ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create irrigation item",
        });
    }
};
// Get All Irrigation Items
export const getIrrigationItems = async (req, res) => {
    try {
        const items = await prisma.irrigationItem.findMany({
            where: { franchiseId: getFranchiseId(req) },
            orderBy: { id: "desc" },
            include: { irrigationBrand: true },
        });
        return res.status(200).json({ success: true, data: items });
    }
    catch (error) {
        console.error("FETCH IRRIGATION ITEMS ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch irrigation items",
        });
    }
};
// Get Active Irrigation Items (for Purchase dropdown)
export const getActiveIrrigationItems = async (req, res) => {
    try {
        const items = await prisma.irrigationItem.findMany({
            where: { status: "ACTIVE", franchiseId: getFranchiseId(req) },
            orderBy: { id: "desc" },
            include: { irrigationBrand: true },
        });
        return res.status(200).json({ success: true, data: items });
    }
    catch (error) {
        console.error("FETCH ACTIVE IRRIGATION ITEMS ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch active irrigation items",
        });
    }
};
// Get Irrigation Item by ID
export const getIrrigationItemById = async (req, res) => {
    try {
        const item = await prisma.irrigationItem.findFirst({
            where: {
                id: Number(req.params.id) || 0,
                franchiseId: getFranchiseId(req),
            },
            include: { irrigationBrand: true },
        });
        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Irrigation item not found",
            });
        }
        return res.status(200).json({ success: true, data: item });
    }
    catch (error) {
        console.error("FETCH IRRIGATION ITEM ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch irrigation item",
        });
    }
};
// Update Irrigation Item
export const updateIrrigationItem = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const body = req.body || {};
        const franchiseId = getFranchiseId(req);
        const existing = await prisma.irrigationItem.findFirst({
            where: { id, franchiseId },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Irrigation item not found",
            });
        }
        if (body.brandId !== undefined) {
            const brand = await prisma.irrigationBrand.findFirst({
                where: { id: Number(body.brandId), franchiseId },
            });
            if (!brand) {
                return res
                    .status(400)
                    .json({ success: false, message: "Irrigation Brand not found" });
            }
        }
        const itemCode = body.itemCode?.trim() || existing.itemCode;
        const duplicate = await prisma.irrigationItem.findFirst({
            where: { franchiseId, itemCode, id: { not: id } },
        });
        if (duplicate) {
            return res
                .status(400)
                .json({ success: false, message: "Item Code already exists" });
        }
        const updated = await prisma.irrigationItem.update({
            where: { id },
            data: {
                productName: body.productName?.trim() || existing.productName,
                itemCode: body.itemCode?.trim() || existing.itemCode,
                shortName: body.shortName ?? existing.shortName,
                brandId: body.brandId !== undefined ? Number(body.brandId) : existing.brandId,
                model: body.model ?? existing.model,
                category: body.category ?? existing.category,
                productType: body.productType ?? existing.productType,
                material: body.material ?? existing.material,
                sizeDiameter: body.sizeDiameter ?? existing.sizeDiameter,
                lengthCoilM: body.lengthCoilM !== undefined
                    ? Number(body.lengthCoilM)
                    : existing.lengthCoilM,
                pressureRating: body.pressureRating ?? existing.pressureRating,
                flowRateLph: body.flowRateLph !== undefined
                    ? Number(body.flowRateLph)
                    : existing.flowRateLph,
                emitterSpacingCm: body.emitterSpacingCm !== undefined
                    ? Number(body.emitterSpacingCm)
                    : existing.emitterSpacingCm,
                wallThicknessMm: body.wallThicknessMm !== undefined
                    ? Number(body.wallThicknessMm)
                    : existing.wallThicknessMm,
                connectionType: body.connectionType ?? existing.connectionType,
                pumpHp: body.pumpHp ?? existing.pumpHp,
                phase: body.phase ?? existing.phase,
                headM: body.headM !== undefined ? Number(body.headM) : existing.headM,
                hsnCode: body.hsnCode ?? existing.hsnCode,
                unit: body.unit ?? existing.unit,
                taxSlab: body.taxSlab !== undefined ? Number(body.taxSlab) : existing.taxSlab,
                purchasePrice: body.purchasePrice !== undefined
                    ? Number(body.purchasePrice)
                    : existing.purchasePrice,
                salesPrice: body.salesPrice !== undefined
                    ? Number(body.salesPrice)
                    : existing.salesPrice,
                mrp: body.mrp !== undefined ? Number(body.mrp) : existing.mrp,
                openingStock: body.openingStock !== undefined
                    ? Number(body.openingStock)
                    : existing.openingStock,
                minimumStock: body.minimumStock !== undefined
                    ? Number(body.minimumStock)
                    : existing.minimumStock,
                barCode: body.barCode ?? existing.barCode,
                warrantyMonths: body.warrantyMonths !== undefined
                    ? Number(body.warrantyMonths)
                    : existing.warrantyMonths,
                isiBisMark: body.isiBisMark ?? existing.isiBisMark,
                suitableCrop: body.suitableCrop ?? existing.suitableCrop,
                status: body.status ?? existing.status,
            },
            include: { irrigationBrand: true },
        });
        return res.status(200).json({ success: true, data: updated });
    }
    catch (error) {
        console.error("UPDATE IRRIGATION ITEM ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update irrigation item",
        });
    }
};
// Delete Irrigation Item
export const deleteIrrigationItem = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.irrigationItem.findFirst({
            where: { id, franchiseId: getFranchiseId(req) },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Irrigation item not found",
            });
        }
        await prisma.irrigationItem.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Irrigation item deleted successfully",
        });
    }
    catch (error) {
        console.error("DELETE IRRIGATION ITEM ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete irrigation item",
        });
    }
};
//# sourceMappingURL=irrigationItem.js.map