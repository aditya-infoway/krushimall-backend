import prisma from "../../lib/prisma.js";
const INCLUDE = {
    vendor: {
        select: { id: true, name: true, email: true, number: true, brandId: true },
    },
    masterWebsiteVariant: {
        include: {
            category: true,
            brand: true,
            model: true,
            variant: true,
            modelYear: true,
        },
    },
};
// merge master + promoted columns + overrides → what the UI/card should show
const merge = (r) => {
    const master = r.masterWebsiteVariant ?? {};
    const ov = r.overrides && typeof r.overrides === "object" ? r.overrides : {};
    const merged = { ...master, ...ov };
    // promoted columns win if set
    const promoted = [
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
    for (const k of promoted)
        if (r[k] !== null && r[k] !== undefined)
            merged[k] = r[k];
    if (r.isUpcoming !== undefined && r.isUpcoming !== null)
        merged.isUpcoming = r.isUpcoming;
    merged.enquiryCount = r.enquiryCount ?? master.enquiryCount ?? 0;
    // ids/status for convenience
    merged.id = r.id;
    merged.requestId = r.id;
    merged.masterWebsiteVariantId = r.masterWebsiteVariantId;
    merged.status = r.status;
    merged.isCompleted = r.isCompleted;
    merged.vendor = r.vendor;
    merged.createdAt = r.createdAt;
    merged.updatedAt = r.updatedAt;
    return merged;
};
// GET /vendoradmin/website-variant-requests?status=&search=&page=&limit=
export const listVendorWebsiteVariants = async (req, res) => {
    try {
        const vendorAdminId = req.vendor.vendorId;
        const { status, search } = req.query;
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Number(req.query.limit) || 20);
        const where = { vendorAdminId };
        if (status)
            where.status = String(status).toUpperCase();
        if (search) {
            const s = String(search);
            where.OR = [
                { productName: { contains: s, mode: "insensitive" } },
                { variantCode: { contains: s, mode: "insensitive" } },
                { vendor: { name: { contains: s, mode: "insensitive" } } },
                {
                    masterWebsiteVariant: {
                        productName: { contains: s, mode: "insensitive" },
                    },
                },
            ];
        }
        const [total, items] = await prisma.$transaction([
            prisma.vendorWebsiteVariant.count({ where }),
            prisma.vendorWebsiteVariant.findMany({
                where,
                include: INCLUDE,
                orderBy: { id: "desc" },
                skip: (page - 1) * limit,
                take: limit,
            }),
        ]);
        return res.json({
            success: true,
            data: items.map(merge),
            meta: { page, limit, total },
        });
    }
    catch (e) {
        console.error("listVendorWebsiteVariants:", e);
        return res.status(500).json({ success: false, message: "Failed to list" });
    }
};
// GET /vendoradmin/website-variant-requests/:id
export const getVendorWebsiteVariantById = async (req, res) => {
    try {
        const item = await prisma.vendorWebsiteVariant.findFirst({
            where: { id: Number(req.params.id), vendorAdminId: req.vendor.vendorId },
            include: INCLUDE,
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
// PATCH /vendoradmin/website-variant-requests/:id/toggle-status
// THE approve / unapprove action
export const toggleVendorWebsiteVariantStatus = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const existing = await prisma.vendorWebsiteVariant.findFirst({
            where: { id, vendorAdminId: req.vendor.vendorId },
            select: { id: true, status: true },
        });
        if (!existing)
            return res.status(404).json({ success: false, message: "Not found" });
        const newStatus = existing.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
        const updated = await prisma.vendorWebsiteVariant.update({
            where: { id },
            data: { status: newStatus, isCompleted: true },
        });
        return res.json({
            success: true,
            message: `Status changed to ${newStatus}`,
            data: { id: updated.id, status: updated.status },
        });
    }
    catch (e) {
        console.error(e);
        return res
            .status(500)
            .json({ success: false, message: "Failed to toggle" });
    }
};
//# sourceMappingURL=vendorWebsiteVariant.js.map