import prisma from "../../lib/prisma.js";
import { getVendorId, parseId, sendError, assertOwned } from "./utils.js";
const toNum = (value, fallback = 0) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
};
const buildRtoAndSalesData = (body) => {
    const rtoChargeAgriculture = toNum(body.rtoChargeAgriculture);
    const rtoChargeAgricultureFamily = toNum(body.rtoChargeAgricultureFamily);
    const rtoChargeCommercial = toNum(body.rtoChargeCommercial);
    const salesPriceAgriculture = toNum(body.salesPriceAgriculture);
    const salesPriceAgricultureFamily = toNum(body.salesPriceAgricultureFamily);
    const salesPriceCommercial = toNum(body.salesPriceCommercial);
    return {
        rtoChargeAgriculture,
        rtoChargeAgricultureFamily,
        rtoChargeCommercial,
        salesPriceAgriculture,
        salesPriceAgricultureFamily,
        salesPriceCommercial,
        rtoCharge: body.rtoCharge !== undefined
            ? toNum(body.rtoCharge)
            : rtoChargeAgricultureFamily,
        rtoTaxType: body.rtoTaxType || "AgricultureFamily",
        rtoTaxPercent: toNum(body.rtoTaxPercent, 1),
        salesPrice: body.salesPrice !== undefined
            ? toNum(body.salesPrice)
            : salesPriceAgricultureFamily,
    };
};
const buildAccessoriesCreate = (accessories = []) => accessories
    .filter((a) => Number(a.accessoryId))
    .map((a) => ({
    accessoryId: Number(a.accessoryId),
    qty: Number(a.qty || 1),
    price: Number(a.price),
    taxPercent: Number(a.taxPercent),
    totalPrice: Number(a.totalPrice),
}));
export const createShowroomVariant = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const modelId = parseId(req.body.modelId);
        const variantId = parseId(req.body.variantId);
        if (!modelId || !variantId)
            return sendError(res, 400, "Model and variant are required");
        const [model, variant] = await Promise.all([
            prisma.model.findUnique({ where: { id: modelId } }),
            prisma.variant.findUnique({ where: { id: variantId } }),
        ]);
        if (!(await assertOwned(model, vendorId, res, "Model")))
            return;
        if (!(await assertOwned(variant, vendorId, res, "Variant")))
            return;
        if (variant.modelId !== modelId)
            return sendError(res, 400, "Selected variant does not belong to selected model");
        const existing = await prisma.showroomVariant.findFirst({
            where: { modelId, variantId },
        });
        if (existing)
            return sendError(res, 400, "Showroom variant already exists for this model");
        const showroomVariant = await prisma.showroomVariant.create({
            data: {
                modelId,
                variantId,
                variantName: variant.variantName,
                purPrice: toNum(req.body.purPrice),
                purTaxPercent: toNum(req.body.purTaxPercent),
                exShowroomPrice: toNum(req.body.exShowroomPrice),
                exShowroomTaxPercent: toNum(req.body.exShowroomTaxPercent),
                insurance: toNum(req.body.insurance),
                insuranceTaxPercent: toNum(req.body.insuranceTaxPercent),
                ...buildRtoAndSalesData(req.body),
                status: req.body.status || "ACTIVE",
                accessories: {
                    create: buildAccessoriesCreate(req.body.accessories || []),
                },
            },
            include: {
                model: true,
                variant: true,
                accessories: { include: { accessory: true } },
            },
        });
        return res.status(201).json({
            success: true,
            data: showroomVariant,
            message: "Showroom Variant created successfully",
        });
    }
    catch (e) {
        console.error("createShowroomVariant:", e);
        return sendError(res, 500, "Failed to create showroom variant");
    }
};
export const getShowroomVariants = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const variants = await prisma.showroomVariant.findMany({
            where: {
                OR: [
                    { model: { vendorId } },
                    { variant: { vendorId } },
                ],
            },
            include: {
                model: true,
                variant: true,
                accessories: { include: { accessory: true } },
            },
            orderBy: { id: "desc" },
        });
        const formatted = variants.map((item) => ({
            ...item,
            model: item.model.modelName,
            variantName: item.variant?.variantName || item.variantName,
        }));
        return res.status(200).json({ success: true, data: formatted });
    }
    catch (e) {
        console.error("getShowroomVariants:", e);
        return sendError(res, 500, "Failed to fetch showroom variants");
    }
};
export const getShowroomVariantById = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const showroomVariant = await prisma.showroomVariant.findFirst({
            where: {
                id,
                OR: [{ model: { vendorId } }, { variant: { vendorId } }],
            },
            include: {
                model: true,
                variant: true,
                accessories: { include: { accessory: true } },
            },
        });
        if (!showroomVariant)
            return sendError(res, 404, "Showroom variant not found");
        return res.status(200).json({ success: true, data: showroomVariant });
    }
    catch (e) {
        console.error("getShowroomVariantById:", e);
        return sendError(res, 500, "Failed to fetch showroom variant");
    }
};
export const updateShowroomVariant = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.showroomVariant.findFirst({
            where: { id, OR: [{ model: { vendorId } }, { variant: { vendorId } }] },
        });
        if (!existing)
            return sendError(res, 404, "Showroom variant not found");
        const modelId = parseId(req.body.modelId);
        const variantId = parseId(req.body.variantId);
        if (!modelId || !variantId)
            return sendError(res, 400, "Model and variant are required");
        const [model, variant] = await Promise.all([
            prisma.model.findUnique({ where: { id: modelId } }),
            prisma.variant.findUnique({ where: { id: variantId } }),
        ]);
        if (!(await assertOwned(model, vendorId, res, "Model")))
            return;
        if (!(await assertOwned(variant, vendorId, res, "Variant")))
            return;
        if (variant.modelId !== modelId)
            return sendError(res, 400, "Selected variant does not belong to selected model");
        const dup = await prisma.showroomVariant.findFirst({
            where: { id: { not: id }, modelId, variantId },
        });
        if (dup)
            return sendError(res, 400, "Showroom variant already exists for this model");
        const updated = await prisma.$transaction(async (tx) => {
            await tx.showroomVariantAccessory.deleteMany({
                where: { showroomVariantId: id },
            });
            return tx.showroomVariant.update({
                where: { id },
                data: {
                    modelId,
                    variantId,
                    variantName: variant.variantName,
                    purPrice: toNum(req.body.purPrice),
                    purTaxPercent: toNum(req.body.purTaxPercent),
                    exShowroomPrice: toNum(req.body.exShowroomPrice),
                    exShowroomTaxPercent: toNum(req.body.exShowroomTaxPercent),
                    insurance: toNum(req.body.insurance),
                    insuranceTaxPercent: toNum(req.body.insuranceTaxPercent),
                    ...buildRtoAndSalesData(req.body),
                    status: req.body.status || "ACTIVE",
                    accessories: {
                        create: buildAccessoriesCreate(req.body.accessories || []),
                    },
                },
                include: {
                    model: true,
                    variant: true,
                    accessories: { include: { accessory: true } },
                },
            });
        });
        return res.status(200).json({
            success: true,
            data: updated,
            message: "Showroom Variant updated successfully",
        });
    }
    catch (e) {
        console.error("updateShowroomVariant:", e);
        return sendError(res, 500, "Failed to update showroom variant");
    }
};
export const deleteShowroomVariant = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.showroomVariant.findFirst({
            where: { id, OR: [{ model: { vendorId } }, { variant: { vendorId } }] },
        });
        if (!existing)
            return sendError(res, 404, "Showroom variant not found");
        await prisma.showroomVariant.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Showroom Variant deleted successfully",
        });
    }
    catch (e) {
        console.error("deleteShowroomVariant:", e);
        return sendError(res, 500, "Failed to delete showroom variant");
    }
};
//# sourceMappingURL=showroomVariant.js.map