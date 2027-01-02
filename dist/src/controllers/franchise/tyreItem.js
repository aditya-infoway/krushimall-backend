import prisma from "../../lib/prisma.js";
const getFranchiseId = (req) => req.franchise.id;
const BARCODE_PREFIX = "TYITM"; // prefix yahan se badlo
const BARCODE_DIGITS = 7;
const getNextBarcode = async (franchiseId) => {
    const rows = await prisma.tyreItem.findMany({
        where: { franchiseId, barCode: { startsWith: BARCODE_PREFIX } },
        select: { barCode: true },
    });
    const max = rows.reduce((m, r) => {
        const n = Number(r.barCode.slice(BARCODE_PREFIX.length));
        return Number.isInteger(n) && n > m ? n : m;
    }, 0);
    return BARCODE_PREFIX + String(max + 1).padStart(BARCODE_DIGITS, "0");
};
const checkManualBarcode = async (franchiseId, code, excludeId) => {
    if (code.startsWith(BARCODE_PREFIX))
        return `${BARCODE_PREFIX} is reserved for auto barcodes`;
    if (!/^[\x20-\x7E]{1,32}$/.test(code))
        return "Barcode must be 1-32 English letters, numbers or symbols";
    const clash = await prisma.tyreItem.findFirst({
        where: {
            franchiseId,
            barCode: code,
            ...(excludeId ? { id: { not: excludeId } } : {}),
        },
    });
    return clash ? `Barcode already used by ${clash.tyreName}` : null;
};
export const getNextTyreBarcode = async (req, res) => {
    try {
        const barCode = await getNextBarcode(getFranchiseId(req));
        return res.json({ success: true, barCode });
    }
    catch (error) {
        console.error("NEXT BARCODE ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to generate barcode" });
    }
};
// Create Tyre Item
export const createTyreItem = async (req, res) => {
    try {
        const body = req.body || {};
        const { tyreName, itemCode, shortName, brandId, tyreModel, applicationType, tyreType, construction, tyreSize, tyreWidth, aspectRatio, rimDiameter, plyRating, loadIndex, speedRating, tyrePosition, treadPattern, vehicleVariant, hsnCode, unit, taxSlab, uomGroup, purchasePrice, salesPrice, mrp, openingStock, minimumStock, barCode, warrantyMonths, warrantyKm, serialTracking, description, status, } = body;
        if (!tyreName?.trim() || !itemCode?.trim() || !brandId) {
            return res.status(400).json({
                success: false,
                message: "Tyre Name, Item Code and Tyre Brand are required",
            });
        }
        const franchiseId = getFranchiseId(req);
        const brand = await prisma.tyreBrand.findFirst({
            where: { id: Number(brandId), franchiseId, status: "ACTIVE" },
        });
        if (!brand) {
            return res.status(400).json({
                success: false,
                message: "Selected Tyre Brand not found or inactive",
            });
        }
        const existing = await prisma.tyreItem.findFirst({
            where: { franchiseId, itemCode: itemCode.trim() },
        });
        if (existing) {
            return res
                .status(400)
                .json({ success: false, message: "Item Code already exists" });
        }
        const finalBarCode = body.barCodeMode === "auto"
            ? await getNextBarcode(franchiseId)
            : barCode?.trim() || null;
        if (finalBarCode && body.barCodeMode !== "auto") {
            const message = await checkManualBarcode(franchiseId, finalBarCode);
            if (message)
                return res.status(400).json({ success: false, message });
        }
        const item = await prisma.tyreItem.create({
            data: {
                franchiseId,
                tyreName: tyreName.trim(),
                itemCode: itemCode.trim(),
                shortName: shortName || null,
                brandId: Number(brandId),
                tyreModel: tyreModel || null,
                applicationType: applicationType || null,
                tyreType: tyreType || null,
                construction: construction || null,
                tyreSize: tyreSize || null,
                tyreWidth: tyreWidth || null,
                aspectRatio: aspectRatio || null,
                rimDiameter: rimDiameter || null,
                plyRating: plyRating || null,
                loadIndex: loadIndex || null,
                speedRating: speedRating || null,
                tyrePosition: tyrePosition || null,
                treadPattern: treadPattern || null,
                vehicleVariant: vehicleVariant || null,
                hsnCode: hsnCode || null,
                unit: unit || "PCS",
                taxSlab: taxSlab ? Number(taxSlab) : 0,
                uomGroup: uomGroup || null,
                purchasePrice: purchasePrice ? Number(purchasePrice) : 0,
                salesPrice: salesPrice ? Number(salesPrice) : 0,
                mrp: mrp ? Number(mrp) : 0,
                openingStock: openingStock ? Number(openingStock) : 0,
                minimumStock: minimumStock ? Number(minimumStock) : 0,
                barCode: finalBarCode,
                warrantyMonths: warrantyMonths ? Number(warrantyMonths) : null,
                warrantyKm: warrantyKm ? Number(warrantyKm) : null,
                serialTracking: serialTracking || null,
                description: description || null,
                status: status || "ACTIVE",
            },
            include: { tyreBrand: true },
        });
        return res.status(201).json({ success: true, data: item });
    }
    catch (error) {
        console.error("CREATE TYRE ITEM ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to create tyre item" });
    }
};
// Get All Tyre Items
export const getTyreItems = async (req, res) => {
    try {
        const items = await prisma.tyreItem.findMany({
            where: { franchiseId: getFranchiseId(req) },
            orderBy: { id: "desc" },
            include: { tyreBrand: true },
        });
        return res.status(200).json({ success: true, data: items });
    }
    catch (error) {
        console.error("FETCH TYRE ITEMS ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch tyre items" });
    }
};
// Get Active Tyre Items (dropdown for purchase)
export const getActiveTyreItems = async (req, res) => {
    try {
        const items = await prisma.tyreItem.findMany({
            where: { franchiseId: getFranchiseId(req), status: "ACTIVE" },
            orderBy: { id: "desc" },
            include: { tyreBrand: true },
        });
        return res.status(200).json({ success: true, data: items });
    }
    catch (error) {
        console.error("FETCH ACTIVE TYRE ITEMS ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch active tyre items" });
    }
};
// Get Tyre Item by ID
export const getTyreItemById = async (req, res) => {
    try {
        const item = await prisma.tyreItem.findFirst({
            where: { id: Number(req.params.id), franchiseId: getFranchiseId(req) },
            include: { tyreBrand: true },
        });
        if (!item) {
            return res
                .status(404)
                .json({ success: false, message: "Tyre item not found" });
        }
        return res.status(200).json({ success: true, data: item });
    }
    catch (error) {
        console.error("FETCH TYRE ITEM ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch tyre item" });
    }
};
// Update Tyre Item
export const updateTyreItem = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const body = req.body || {};
        const franchiseId = getFranchiseId(req);
        const existing = await prisma.tyreItem.findFirst({
            where: { id, franchiseId },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Tyre item not found" });
        }
        if (body.brandId !== undefined) {
            const brand = await prisma.tyreBrand.findFirst({
                where: { id: Number(body.brandId), franchiseId },
            });
            if (!brand) {
                return res
                    .status(400)
                    .json({ success: false, message: "Selected Tyre Brand not found" });
            }
        }
        if (body.itemCode?.trim()) {
            const duplicate = await prisma.tyreItem.findFirst({
                where: { franchiseId, itemCode: body.itemCode.trim(), id: { not: id } },
            });
            if (duplicate) {
                return res
                    .status(400)
                    .json({ success: false, message: "Item Code already exists" });
            }
        }
        const isAuto = !!existing.barCode?.startsWith(BARCODE_PREFIX);
        const typed = body.barCode?.trim();
        let finalBarCode = existing.barCode;
        if (isAuto) {
            if (body.barCodeMode === "manual" &&
                typed &&
                typed !== existing.barCode) {
                return res
                    .status(400)
                    .json({
                    success: false,
                    message: "Auto-generated barcode cannot be changed",
                });
            }
        }
        else if (body.barCodeMode === "auto") {
            finalBarCode = await getNextBarcode(franchiseId);
        }
        else if (typed && typed !== existing.barCode) {
            const message = await checkManualBarcode(franchiseId, typed, id);
            if (message)
                return res.status(400).json({ success: false, message });
            finalBarCode = typed;
        }
        const updated = await prisma.tyreItem.update({
            where: { id },
            data: {
                tyreName: body.tyreName?.trim() || existing.tyreName,
                itemCode: body.itemCode?.trim() || existing.itemCode,
                shortName: body.shortName ?? existing.shortName,
                brandId: body.brandId !== undefined ? Number(body.brandId) : existing.brandId,
                tyreModel: body.tyreModel ?? existing.tyreModel,
                applicationType: body.applicationType ?? existing.applicationType,
                tyreType: body.tyreType ?? existing.tyreType,
                construction: body.construction ?? existing.construction,
                tyreSize: body.tyreSize ?? existing.tyreSize,
                tyreWidth: body.tyreWidth ?? existing.tyreWidth,
                aspectRatio: body.aspectRatio ?? existing.aspectRatio,
                rimDiameter: body.rimDiameter ?? existing.rimDiameter,
                plyRating: body.plyRating ?? existing.plyRating,
                loadIndex: body.loadIndex ?? existing.loadIndex,
                speedRating: body.speedRating ?? existing.speedRating,
                tyrePosition: body.tyrePosition ?? existing.tyrePosition,
                treadPattern: body.treadPattern ?? existing.treadPattern,
                vehicleVariant: body.vehicleVariant ?? existing.vehicleVariant,
                hsnCode: body.hsnCode ?? existing.hsnCode,
                unit: body.unit ?? existing.unit,
                taxSlab: body.taxSlab !== undefined ? Number(body.taxSlab) : existing.taxSlab,
                uomGroup: body.uomGroup ?? existing.uomGroup,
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
                barCode: finalBarCode,
                warrantyMonths: body.warrantyMonths !== undefined
                    ? Number(body.warrantyMonths)
                    : existing.warrantyMonths,
                warrantyKm: body.warrantyKm !== undefined
                    ? Number(body.warrantyKm)
                    : existing.warrantyKm,
                serialTracking: body.serialTracking ?? existing.serialTracking,
                description: body.description ?? existing.description,
                status: body.status ?? existing.status,
            },
            include: { tyreBrand: true },
        });
        return res.status(200).json({ success: true, data: updated });
    }
    catch (error) {
        console.error("UPDATE TYRE ITEM ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to update tyre item" });
    }
};
// Delete Tyre Item
export const deleteTyreItem = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.tyreItem.findFirst({
            where: { id, franchiseId: getFranchiseId(req) },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Tyre item not found" });
        }
        await prisma.tyreItem.delete({ where: { id } });
        return res
            .status(200)
            .json({ success: true, message: "Tyre item deleted successfully" });
    }
    catch (error) {
        console.error("DELETE TYRE ITEM ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to delete tyre item" });
    }
};
//# sourceMappingURL=tyreItem.js.map