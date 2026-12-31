import prisma from "../../lib/prisma.js";
// set by verifyFranchise, never taken from the frontend
const getFranchiseId = (req) => req.franchise.id;
// only returns the brand if this franchise owns it
const findOwnBrand = (req) => prisma.batteryBrand.findFirst({
    where: { id: Number(req.params.id) || 0, franchiseId: getFranchiseId(req) },
});
const nameTaken = (franchiseId, brandName, excludeId) => prisma.batteryBrand.findFirst({
    where: {
        franchiseId,
        brandName: { equals: brandName, mode: "insensitive" },
        ...(excludeId && { id: { not: excludeId } }),
    },
});
const fail = (res, status, message) => res.status(status).json({ success: false, message });
export const createBatteryBrand = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const brandName = String(req.body.brandName || req.body.name || "").trim();
        if (!brandName)
            return fail(res, 400, "Brand name is required");
        if (await nameTaken(franchiseId, brandName)) {
            return fail(res, 400, "Battery brand already exists");
        }
        const brand = await prisma.batteryBrand.create({
            data: {
                brandName,
                status: req.body.status || "ACTIVE",
                image: req.file?.filename || null,
                franchiseId,
            },
        });
        return res.status(201).json({ success: true, data: brand });
    }
    catch (error) {
        console.error(error);
        return fail(res, 500, "Failed to create battery brand");
    }
};
export const getBatteryBrands = async (req, res) => {
    try {
        const brands = await prisma.batteryBrand.findMany({
            where: { franchiseId: getFranchiseId(req) },
            orderBy: { id: "desc" },
        });
        return res.json({ success: true, data: brands });
    }
    catch (error) {
        console.error(error);
        return fail(res, 500, "Failed to fetch battery brands");
    }
};
export const getActiveBatteryBrands = async (req, res) => {
    try {
        const brands = await prisma.batteryBrand.findMany({
            where: { franchiseId: getFranchiseId(req), status: "ACTIVE" },
            orderBy: { id: "desc" },
        });
        return res.json({ success: true, data: brands });
    }
    catch (error) {
        console.error(error);
        return fail(res, 500, "Failed to fetch active battery brands");
    }
};
export const getBatteryBrandById = async (req, res) => {
    try {
        const brand = await findOwnBrand(req);
        if (!brand)
            return fail(res, 404, "Battery brand not found");
        return res.json({ success: true, data: brand });
    }
    catch (error) {
        console.error(error);
        return fail(res, 500, "Failed to fetch battery brand");
    }
};
export const updateBatteryBrand = async (req, res) => {
    try {
        const existing = await findOwnBrand(req);
        if (!existing)
            return fail(res, 404, "Battery brand not found");
        const brandName = String(req.body.brandName || req.body.name || "").trim() ||
            existing.brandName;
        if (await nameTaken(getFranchiseId(req), brandName, existing.id)) {
            return fail(res, 400, "Battery brand already exists");
        }
        const updated = await prisma.batteryBrand.update({
            where: { id: existing.id },
            data: {
                brandName,
                status: req.body.status || existing.status,
                ...(req.file && { image: req.file.filename }),
            },
        });
        return res.json({ success: true, data: updated });
    }
    catch (error) {
        console.error(error);
        return fail(res, 500, "Failed to update battery brand");
    }
};
export const deleteBatteryBrand = async (req, res) => {
    try {
        const existing = await findOwnBrand(req);
        if (!existing)
            return fail(res, 404, "Battery brand not found");
        await prisma.batteryBrand.delete({ where: { id: existing.id } });
        return res.json({
            success: true,
            message: "Battery brand deleted successfully",
        });
    }
    catch (error) {
        if (error.code === "P2003") {
            return fail(res, 400, "This brand is used by battery items");
        }
        console.error(error);
        return fail(res, 500, "Failed to delete battery brand");
    }
};
//# sourceMappingURL=batteryBrand.js.map