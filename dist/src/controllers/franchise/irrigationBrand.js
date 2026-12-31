import prisma from "../../lib/prisma.js";
const getFranchiseId = (req) => req.franchise.id;
const findOwnBrand = (req) => prisma.irrigationBrand.findFirst({
    where: { id: Number(req.params.id) || 0, franchiseId: getFranchiseId(req) },
});
const nameTaken = (franchiseId, brandName, excludeId) => prisma.irrigationBrand.findFirst({
    where: {
        franchiseId,
        brandName: { equals: brandName, mode: "insensitive" },
        ...(excludeId && { id: { not: excludeId } }),
    },
});
const fail = (res, status, message) => res.status(status).json({ success: false, message });
export const createIrrigationBrand = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const brandName = String(req.body.brandName || req.body.name || "").trim();
        if (!brandName)
            return fail(res, 400, "Brand name is required");
        if (await nameTaken(franchiseId, brandName)) {
            return fail(res, 400, "Irrigation brand already exists");
        }
        const brand = await prisma.irrigationBrand.create({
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
        return fail(res, 500, "Failed to create irrigation brand");
    }
};
export const getIrrigationBrands = async (req, res) => {
    try {
        const brands = await prisma.irrigationBrand.findMany({
            where: { franchiseId: getFranchiseId(req) },
            orderBy: { id: "desc" },
        });
        return res.json({ success: true, data: brands });
    }
    catch (error) {
        console.error(error);
        return fail(res, 500, "Failed to fetch irrigation brands");
    }
};
export const getActiveIrrigationBrands = async (req, res) => {
    try {
        const brands = await prisma.irrigationBrand.findMany({
            where: { franchiseId: getFranchiseId(req), status: "ACTIVE" },
            orderBy: { id: "desc" },
        });
        return res.json({ success: true, data: brands });
    }
    catch (error) {
        console.error(error);
        return fail(res, 500, "Failed to fetch active irrigation brands");
    }
};
export const getIrrigationBrandById = async (req, res) => {
    try {
        const brand = await findOwnBrand(req);
        if (!brand)
            return fail(res, 404, "Irrigation brand not found");
        return res.json({ success: true, data: brand });
    }
    catch (error) {
        console.error(error);
        return fail(res, 500, "Failed to fetch irrigation brand");
    }
};
export const updateIrrigationBrand = async (req, res) => {
    try {
        const existing = await findOwnBrand(req);
        if (!existing)
            return fail(res, 404, "Irrigation brand not found");
        const brandName = String(req.body.brandName || req.body.name || "").trim() ||
            existing.brandName;
        if (await nameTaken(getFranchiseId(req), brandName, existing.id)) {
            return fail(res, 400, "Irrigation brand already exists");
        }
        const updated = await prisma.irrigationBrand.update({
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
        return fail(res, 500, "Failed to update irrigation brand");
    }
};
export const deleteIrrigationBrand = async (req, res) => {
    try {
        const existing = await findOwnBrand(req);
        if (!existing)
            return fail(res, 404, "Irrigation brand not found");
        await prisma.irrigationBrand.delete({ where: { id: existing.id } });
        return res.json({
            success: true,
            message: "Irrigation brand deleted successfully",
        });
    }
    catch (error) {
        if (error.code === "P2003") {
            return fail(res, 400, "This brand is used by irrigation items");
        }
        console.error(error);
        return fail(res, 500, "Failed to delete irrigation brand");
    }
};
//# sourceMappingURL=irrigationBrand.js.map