import prisma from "../../lib/prisma.js";
import { BARCODE_PREFIX, getNextBarcode, checkManualBarcode, } from "./batteryItem.js";
const getFranchiseId = (req) => req.franchise.id;
// Shape expected by mapBatteryApiToItem() on the frontend
const toRow = (item) => ({
    id: item.id,
    itemName: item.batteryName,
    codeNo: item.itemCode,
    brand: item.batteryBrand?.brandName ?? "",
    categoryName: item.batteryType,
    ah: item.capacityAh ? `${item.capacityAh} AH` : "",
    voltage: item.voltage,
    mrp: item.mrp,
    salesPrice: item.salesPrice,
    stock: item.openingStock,
    barcode: item.barCode ?? "",
    barcodeType: !item.barCode || item.barCode.startsWith(BARCODE_PREFIX)
        ? "generate"
        : "manual",
});
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const handleError = (res, error, message) => {
    console.error(message, error);
    if (error?.code === "P2002")
        return fail(res, 400, "Barcode already used");
    return fail(res, 500, message);
};
// ---------------------------------------------------------------- handlers
// GET /list
export const getBarcodeList = async (req, res) => {
    try {
        const items = await prisma.batteryItem.findMany({
            where: { franchiseId: getFranchiseId(req) },
            orderBy: { id: "desc" },
            include: { batteryBrand: true },
        });
        return res.json({ success: true, data: items.map(toRow) });
    }
    catch (error) {
        return handleError(res, error, "Failed to fetch battery barcodes");
    }
};
// PUT /set  { itemId, barcode }
export const setBarcode = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = Number(req.body?.itemId) || 0;
        const code = String(req.body?.barcode ?? "").trim();
        if (!code)
            return fail(res, 400, "Barcode is required");
        const item = await prisma.batteryItem.findFirst({
            where: { id, franchiseId },
        });
        if (!item)
            return fail(res, 404, "Battery item not found");
        if (item.barCode?.startsWith(BARCODE_PREFIX)) {
            return fail(res, 400, "Auto-generated barcode cannot be changed");
        }
        const message = await checkManualBarcode(franchiseId, code, id);
        if (message)
            return fail(res, 400, message);
        await prisma.batteryItem.update({
            where: { id },
            data: { barCode: code },
        });
        return res.json({ success: true, message: "Barcode saved" });
    }
    catch (error) {
        return handleError(res, error, "Failed to save barcode");
    }
};
// shared by auto + bulk: only touches items that have no barcode yet
const generateFor = async (franchiseId, ids) => {
    const items = await prisma.batteryItem.findMany({
        where: {
            franchiseId,
            id: { in: ids },
            OR: [{ barCode: null }, { barCode: "" }],
        },
    });
    for (const item of items) {
        await prisma.batteryItem.update({
            where: { id: item.id },
            data: { barCode: await getNextBarcode(franchiseId) },
        });
    }
    return items.length;
};
// POST /auto-generate  { itemId }
export const autoGenerateBarcode = async (req, res) => {
    try {
        const id = Number(req.body?.itemId) || 0;
        const count = await generateFor(getFranchiseId(req), [id]);
        if (!count) {
            return fail(res, 400, "Item not found or already has a barcode");
        }
        return res.json({ success: true, message: "Barcode generated" });
    }
    catch (error) {
        return handleError(res, error, "Failed to generate barcode");
    }
};
// POST /bulk-generate  { itemIds: number[] }
export const bulkGenerateBarcodes = async (req, res) => {
    try {
        const ids = Array.isArray(req.body?.itemIds)
            ? req.body.itemIds.map(Number).filter(Number.isInteger)
            : [];
        if (!ids.length)
            return fail(res, 400, "Select at least one item");
        const count = await generateFor(getFranchiseId(req), ids);
        return res.json({ success: true, message: `${count} barcodes generated` });
    }
    catch (error) {
        return handleError(res, error, "Failed to generate barcodes");
    }
};
// GET /scan?code=XXXX  (for sales / purchase screens)
export const scanBarcode = async (req, res) => {
    try {
        const code = String(req.query.code ?? "").trim();
        if (!code)
            return fail(res, 400, "Barcode is required");
        const item = await prisma.batteryItem.findFirst({
            where: { franchiseId: getFranchiseId(req), barCode: code },
            include: { batteryBrand: true },
        });
        if (!item)
            return fail(res, 404, "No battery found for this barcode");
        return res.json({ success: true, data: item });
    }
    catch (error) {
        return handleError(res, error, "Failed to scan barcode");
    }
};
//# sourceMappingURL=batteryBarcode.js.map