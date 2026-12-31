import prisma from "../../lib/prisma.js";
import { getVendorId, parseId, sendError, assertOwned } from "./utils.js";
export const createBrand = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categoryId = parseId(req.body.categoryId);
        const brandName = String(req.body.brandName || "").trim();
        if (!categoryId)
            return sendError(res, 400, "categoryId is required");
        if (!brandName)
            return sendError(res, 400, "brandName is required");
        const category = await prisma.category.findUnique({
            where: { id: categoryId },
        });
        if (!(await assertOwned(category, vendorId, res, "Category")))
            return;
        const existing = await prisma.brand.findFirst({
            where: { vendorId, categoryId, brandName },
        });
        if (existing)
            return sendError(res, 400, "Brand already exists in this category");
        const brand = await prisma.brand.create({
            data: {
                vendorId,
                categoryId,
                brandName,
                image: req.file?.filename || null,
                status: req.body.status || "ACTIVE",
            },
        });
        return res.status(201).json({ success: true, data: brand });
    }
    catch (e) {
        console.error("createBrand:", e);
        return sendError(res, 500, "Failed to create brand");
    }
};
export const getBrands = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const brands = await prisma.brand.findMany({
            where: { vendorId },
            include: { category: true },
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: brands });
    }
    catch (e) {
        console.error("getBrands:", e);
        return sendError(res, 500, "Failed to fetch brands");
    }
};
export const getActiveBrands = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const categoryId = req.query.categoryId
            ? parseId(req.query.categoryId)
            : null;
        const brands = await prisma.brand.findMany({
            where: {
                vendorId,
                status: "ACTIVE",
                ...(categoryId ? { categoryId } : {}),
            },
            orderBy: { brandName: "asc" },
        });
        return res.status(200).json({ success: true, data: brands });
    }
    catch (e) {
        console.error("getActiveBrands:", e);
        return sendError(res, 500, "Failed to fetch active brands");
    }
};
export const getBrandById = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const brand = await prisma.brand.findFirst({
            where: { id, vendorId },
            include: { category: true },
        });
        if (!brand)
            return sendError(res, 404, "Brand not found");
        return res.status(200).json({ success: true, data: brand });
    }
    catch (e) {
        console.error("getBrandById:", e);
        return sendError(res, 500, "Failed to fetch brand");
    }
};
export const updateBrand = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.brand.findFirst({ where: { id, vendorId } });
        if (!existing)
            return sendError(res, 404, "Brand not found");
        const data = {};
        if (req.body.categoryId !== undefined) {
            const categoryId = parseId(req.body.categoryId);
            if (!categoryId)
                return sendError(res, 400, "Invalid categoryId");
            const category = await prisma.category.findUnique({
                where: { id: categoryId },
            });
            if (!(await assertOwned(category, vendorId, res, "Category")))
                return;
            data.categoryId = categoryId;
        }
        if (req.body.brandName !== undefined) {
            const name = String(req.body.brandName).trim();
            if (!name)
                return sendError(res, 400, "brandName cannot be empty");
            const targetCategoryId = data.categoryId ?? existing.categoryId;
            const dup = await prisma.brand.findFirst({
                where: {
                    vendorId,
                    categoryId: targetCategoryId,
                    brandName: name,
                    NOT: { id },
                },
            });
            if (dup)
                return sendError(res, 400, "Brand already exists in this category");
            data.brandName = name;
        }
        if (req.body.status !== undefined)
            data.status = req.body.status;
        if (req.file)
            data.image = req.file.filename;
        const brand = await prisma.brand.update({ where: { id }, data });
        return res.status(200).json({ success: true, data: brand });
    }
    catch (e) {
        console.error("updateBrand:", e);
        return sendError(res, 500, "Failed to update brand");
    }
};
export const deleteBrand = async (req, res) => {
    try {
        const vendorId = getVendorId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.brand.findFirst({ where: { id, vendorId } });
        if (!existing)
            return sendError(res, 404, "Brand not found");
        await prisma.brand.delete({ where: { id } });
        return res.status(200).json({ success: true, message: "Brand deleted" });
    }
    catch (e) {
        console.error("deleteBrand:", e);
        return sendError(res, 500, "Failed to delete brand");
    }
};
//# sourceMappingURL=brand.js.map