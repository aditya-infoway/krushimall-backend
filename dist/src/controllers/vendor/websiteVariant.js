import prisma from "../../lib/prisma.js";
const MASTER_INCLUDE = {
    category: true,
    brand: true,
    model: true,
    variant: true,
    modelYear: true,
};
const PROMOTED = [
    "productName",
    "variantCode",
    "exShowroomPrice",
    "onRoadPrice",
    "offerPrice",
    "horsePower",
    "fuelType",
    "driveType",
    "stockStatus",
    "state",
    "city",
];
const pickPromoted = (src) => {
    const out = {};
    for (const k of PROMOTED) {
        if (src?.[k] !== undefined && src?.[k] !== null && src?.[k] !== "")
            out[k] = src[k];
    }
    if (src?.isUpcoming !== undefined && src?.isUpcoming !== null)
        out.isUpcoming = !!src.isUpcoming;
    return out;
};
const merge = (r) => {
    const master = r.masterWebsiteVariant ?? {};
    const ov = r.overrides && typeof r.overrides === "object" ? r.overrides : {};
    const merged = { ...master, ...ov };
    for (const k of PROMOTED)
        if (r[k] !== null && r[k] !== undefined)
            merged[k] = r[k];
    if (r.isUpcoming !== undefined && r.isUpcoming !== null)
        merged.isUpcoming = r.isUpcoming;
    merged.id = r.id;
    merged.requestId = r.id;
    merged.masterWebsiteVariantId = r.masterWebsiteVariantId;
    merged.status = r.status;
    merged.isCompleted = r.isCompleted;
    merged.createdAt = r.createdAt;
    merged.updatedAt = r.updatedAt;
    return merged;
};
// ---- Create ----
export const createWebsiteVariant = async (req, res) => {
    try {
        const auth = req.vendor;
        const vendor = await prisma.webVendor.findUnique({
            where: { id: auth.vendorId },
        });
        if (!vendor)
            return res
                .status(404)
                .json({ success: false, message: "Vendor not found" });
        const body = { ...req.body };
        const masterId = Number(body.masterWebsiteVariantId ?? body.clonedFromId ?? 0);
        if (!masterId) {
            return res
                .status(400)
                .json({
                success: false,
                message: "masterWebsiteVariantId is required",
            });
        }
        const master = await prisma.websiteVariant.findFirst({
            where: {
                id: masterId,
                brandId: vendor.brandId ?? undefined,
                vendorAdminId: { not: null },
                isCompleted: true,
                status: "ACTIVE",
            },
        });
        if (!master)
            return res
                .status(400)
                .json({ success: false, message: "Invalid source variant" });
        // Build overrides: everything the vendor sent except ownership/control fields
        const overrides = { ...body };
        delete overrides.masterWebsiteVariantId;
        delete overrides.clonedFromId;
        delete overrides.entryMode;
        delete overrides.vendorId;
        delete overrides.vendorAdminId;
        delete overrides.createdById;
        delete overrides.createdBy;
        delete overrides.createdType;
        delete overrides.status;
        delete overrides.isCompleted;
        // files → store in overrides too
        const files = req.files;
        if (files) {
            for (const [field, arr] of Object.entries(files)) {
                if (arr?.length)
                    overrides[field] = `/uploads/${arr[0].filename}`;
            }
        }
        const promoted = pickPromoted({ ...master, ...overrides });
        const created = await prisma.vendorWebsiteVariant.create({
            data: {
                vendorId: vendor.id,
                vendorAdminId: vendor.vendorAdminId ?? master.vendorAdminId ?? null,
                masterWebsiteVariantId: master.id,
                overrides: overrides,
                ...promoted,
                isUpcoming: promoted.isUpcoming ?? master.isUpcoming ?? false,
                status: "INACTIVE",
                isCompleted: false,
                createdById: auth.userId ?? auth.vendorId,
                createdBy: vendor.name,
                createdType: "VENDOR",
            },
        });
        return res.status(201).json({
            success: true,
            data: created,
            message: "Submitted. Waiting for VendorAdmin approval.",
        });
    }
    catch (e) {
        console.error("Vendor create:", e);
        return res
            .status(500)
            .json({ success: false, message: "Failed to create" });
    }
};
// ---- List own ----
export const getWebsiteVariants = async (req, res) => {
    try {
        const items = await prisma.vendorWebsiteVariant.findMany({
            where: { vendorId: req.vendor.vendorId },
            include: { masterWebsiteVariant: { include: MASTER_INCLUDE } },
            orderBy: { id: "desc" },
        });
        return res.json({ success: true, data: items.map(merge) });
    }
    catch (e) {
        console.error(e);
        return res.status(500).json({ success: false, message: "Failed to fetch" });
    }
};
// ---- Selectable masters (dropdown) — unchanged ----
export const getSelectableWebsiteVariants = async (req, res) => {
    try {
        const vendor = req.vendor;
        if (!vendor?.brandId) {
            return res
                .status(400)
                .json({
                success: false,
                message: "No brand assigned to your account.",
            });
        }
        const variants = await prisma.websiteVariant.findMany({
            where: {
                brandId: vendor.brandId,
                vendorAdminId: { not: null },
                isCompleted: true,
                status: "ACTIVE",
            },
            include: MASTER_INCLUDE,
            orderBy: { id: "desc" },
        });
        return res.json({ success: true, data: variants });
    }
    catch (e) {
        console.error(e);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch selectable" });
    }
};
// ---- Get own by id ----
export const getWebsiteVariantById = async (req, res) => {
    try {
        const item = await prisma.vendorWebsiteVariant.findFirst({
            where: { id: Number(req.params.id), vendorId: req.vendor.vendorId },
            include: { masterWebsiteVariant: { include: MASTER_INCLUDE } },
        });
        if (!item)
            return res.status(404).json({ success: false, message: "Not found" });
        return res.json({ success: true, data: merge(item) });
    }
    catch (e) {
        console.error(e);
        return res.status(500).json({ success: false, message: "Failed to fetch" });
    }
};
// ---- shared update helper ----
const updateOwn = async (req, res, resetStatus) => {
    try {
        const id = Number(req.params.id);
        const owned = await prisma.vendorWebsiteVariant.findFirst({
            where: { id, vendorId: req.vendor.vendorId },
        });
        if (!owned)
            return res.status(404).json({ success: false, message: "Not found" });
        const incoming = { ...req.body };
        delete incoming.vendorId;
        delete incoming.vendorAdminId;
        delete incoming.createdById;
        delete incoming.createdBy;
        delete incoming.createdType;
        delete incoming.masterWebsiteVariantId;
        delete incoming.status;
        delete incoming.isCompleted;
        const files = req.files;
        if (files) {
            for (const [field, arr] of Object.entries(files)) {
                if (arr?.length)
                    incoming[field] = `/uploads/${arr[0].filename}`;
            }
        }
        const prevOverrides = owned.overrides && typeof owned.overrides === "object"
            ? owned.overrides
            : {};
        const overrides = { ...prevOverrides, ...incoming };
        const master = await prisma.websiteVariant.findUnique({
            where: { id: owned.masterWebsiteVariantId },
        });
        const promoted = pickPromoted({ ...(master ?? {}), ...overrides });
        const data = {
            overrides: overrides,
            ...promoted,
        };
        if (resetStatus)
            data.status = "INACTIVE";
        const updated = await prisma.vendorWebsiteVariant.update({
            where: { id },
            data,
        });
        return res.json({ success: true, data: updated });
    }
    catch (e) {
        console.error(e);
        return res
            .status(500)
            .json({ success: false, message: "Failed to update" });
    }
};
export const updateWebsiteVariant = (req, res) => updateOwn(req, res, true);
export const saveStep = (req, res) => updateOwn(req, res, false);
// ---- Submit ----
export const submitWebsiteVariant = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const owned = await prisma.vendorWebsiteVariant.findFirst({
            where: { id, vendorId: req.vendor.vendorId },
            select: { id: true },
        });
        if (!owned)
            return res.status(404).json({ success: false, message: "Not found" });
        const updated = await prisma.vendorWebsiteVariant.update({
            where: { id },
            data: {
                isCompleted: true,
                status: "INACTIVE", // still pending until VendorAdmin toggles ACTIVE
                overrides: {
                    ...((await prisma.vendorWebsiteVariant.findUnique({ where: { id } }))
                        ?.overrides || {}),
                    agreed: true,
                },
            },
        });
        return res.json({
            success: true,
            data: updated,
            message: "Submitted. Waiting for VendorAdmin approval.",
        });
    }
    catch (e) {
        console.error(e);
        return res
            .status(500)
            .json({ success: false, message: "Failed to submit" });
    }
};
// ---- Delete ----
export const deleteWebsiteVariant = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const owned = await prisma.vendorWebsiteVariant.findFirst({
            where: { id, vendorId: req.vendor.vendorId },
            select: { id: true },
        });
        if (!owned)
            return res.status(404).json({ success: false, message: "Not found" });
        await prisma.vendorWebsiteVariant.delete({ where: { id } });
        return res.json({ success: true, message: "Deleted" });
    }
    catch (e) {
        console.error(e);
        return res
            .status(500)
            .json({ success: false, message: "Failed to delete" });
    }
};
//# sourceMappingURL=websiteVariant.js.map