import prisma from "../../lib/prisma.js";
const getFranchiseId = (req) => req.franchise.id;
// Create Battery Item
export const createBatteryItem = async (req, res) => {
    try {
        const body = req.body || {};
        const { batteryName, itemCode, shortName, brandId, batteryModel, applicationType, batteryType, technology, voltage, capacityAh, cca, terminalPosition, hsnCode, unit, taxSlab, purchasePrice, salesPrice, mrp, openingStock, minimumStock, barCode, warrantyMonths, proRataMonths, vehicleVariant, status, } = body;
        if (!batteryName?.trim() || !itemCode?.trim() || !brandId) {
            return res.status(400).json({
                success: false,
                message: "Battery Name, Item Code and Battery Brand are required",
            });
        }
        // ✅ Validate brand exists & is active
        const brand = await prisma.batteryBrand.findFirst({
            where: {
                id: Number(brandId),
                status: "ACTIVE",
                franchiseId: getFranchiseId(req),
            },
        });
        if (!brand) {
            return res.status(400).json({
                success: false,
                message: "Selected Battery Brand not found or inactive",
            });
        }
        const existing = await prisma.batteryItem.findFirst({
            where: { itemCode: itemCode.trim(), franchiseId: getFranchiseId(req) },
        });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: "Item Code already exists",
            });
        }
        const item = await prisma.batteryItem.create({
            data: {
                franchiseId: getFranchiseId(req),
                batteryName: batteryName.trim(),
                itemCode: itemCode.trim(),
                shortName: shortName || null,
                brandId: Number(brandId), // ✅ FK instead of string
                batteryModel: batteryModel || null,
                applicationType: applicationType || "",
                batteryType: batteryType || "",
                technology: technology || "",
                voltage: voltage || "",
                capacityAh: capacityAh ? Number(capacityAh) : null,
                cca: cca ? Number(cca) : null,
                terminalPosition: terminalPosition || null,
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
                proRataMonths: proRataMonths ? Number(proRataMonths) : null,
                vehicleVariant: vehicleVariant || null,
                status: status || "ACTIVE",
            },
            include: { batteryBrand: true }, // ✅ return brand object too
        });
        return res.status(201).json({
            success: true,
            data: item,
        });
    }
    catch (error) {
        console.error("CREATE BATTERY ITEM ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create battery item",
        });
    }
};
// Get All Battery Items
export const getBatteryItems = async (req, res) => {
    try {
        const items = await prisma.batteryItem.findMany({
            where: { franchiseId: getFranchiseId(req) },
            orderBy: { id: "desc" },
            include: { batteryBrand: true },
        });
        return res.status(200).json({
            success: true,
            data: items,
        });
    }
    catch (error) {
        console.error("FETCH BATTERY ITEMS ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch battery items",
        });
    }
};
// Get Active Battery Items (for Purchase dropdown)
export const getActiveBatteryItems = async (req, res) => {
    try {
        const items = await prisma.batteryItem.findMany({
            where: { status: "ACTIVE", franchiseId: getFranchiseId(req) },
            orderBy: { id: "desc" },
            include: { batteryBrand: true },
        });
        return res.status(200).json({
            success: true,
            data: items,
        });
    }
    catch (error) {
        console.error("FETCH ACTIVE BATTERY ITEMS ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch active battery items",
        });
    }
};
// Get Battery Item by ID
export const getBatteryItemById = async (req, res) => {
    try {
        const item = await prisma.batteryItem.findFirst({
            where: {
                id: Number(req.params.id) || 0,
                franchiseId: getFranchiseId(req),
            },
            include: { batteryBrand: true },
        });
        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Battery item not found",
            });
        }
        return res.status(200).json({
            success: true,
            data: item,
        });
    }
    catch (error) {
        console.error("FETCH BATTERY ITEM ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch battery item",
        });
    }
};
// Update Battery Item
export const updateBatteryItem = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const body = req.body || {};
        const franchiseId = getFranchiseId(req);
        const existing = await prisma.batteryItem.findFirst({
            where: { id, franchiseId },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Battery item not found",
            });
        }
        if (body.brandId !== undefined) {
            const brand = await prisma.batteryBrand.findFirst({
                where: { id: Number(body.brandId), franchiseId },
            });
            if (!brand) {
                return res
                    .status(400)
                    .json({ success: false, message: "Battery Brand not found" });
            }
        }
        const itemCode = body.itemCode?.trim() || existing.itemCode;
        const duplicate = await prisma.batteryItem.findFirst({
            where: { franchiseId, itemCode, id: { not: id } },
        });
        if (duplicate) {
            return res
                .status(400)
                .json({ success: false, message: "Item Code already exists" });
        }
        const updated = await prisma.batteryItem.update({
            where: { id },
            data: {
                batteryName: body.batteryName?.trim() || existing.batteryName,
                itemCode: body.itemCode?.trim() || existing.itemCode,
                shortName: body.shortName ?? existing.shortName,
                brandId: body.brandId !== undefined ? Number(body.brandId) : existing.brandId,
                batteryModel: body.batteryModel ?? existing.batteryModel,
                applicationType: body.applicationType ?? existing.applicationType,
                batteryType: body.batteryType ?? existing.batteryType,
                technology: body.technology ?? existing.technology,
                voltage: body.voltage ?? existing.voltage,
                capacityAh: body.capacityAh !== undefined
                    ? Number(body.capacityAh)
                    : existing.capacityAh,
                cca: body.cca !== undefined ? Number(body.cca) : existing.cca,
                terminalPosition: body.terminalPosition ?? existing.terminalPosition,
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
                proRataMonths: body.proRataMonths !== undefined
                    ? Number(body.proRataMonths)
                    : existing.proRataMonths,
                vehicleVariant: body.vehicleVariant ?? existing.vehicleVariant,
                status: body.status ?? existing.status,
            },
        });
        return res.status(200).json({
            success: true,
            data: updated,
        });
    }
    catch (error) {
        console.error("UPDATE BATTERY ITEM ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update battery item",
        });
    }
};
// Delete Battery Item
export const deleteBatteryItem = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.batteryItem.findFirst({
            where: { id, franchiseId: getFranchiseId(req) },
        });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Battery item not found",
            });
        }
        await prisma.batteryItem.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Battery item deleted successfully",
        });
    }
    catch (error) {
        console.error("DELETE BATTERY ITEM ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete battery item",
        });
    }
};
//# sourceMappingURL=batteryItem.js.map