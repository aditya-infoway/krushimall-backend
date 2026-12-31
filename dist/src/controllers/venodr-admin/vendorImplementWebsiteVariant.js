import prisma from "../../lib/prisma.js";
import { parseId, sendError, ownerWhere, ownerWhereEquipment, ownerDataEquipment, assertOwnedEquipment, } from "./utils.js";
import { normalizeBody, mergeJsonFields, IMPORT_COLUMNS, castCell, isBlank, } from "../equipmentVariant.js";
// ─── CREATE ────────────────────────────────────────────────
export const createImplementWebsiteVariant = async (req, res) => {
    try {
        const bodyData = normalizeBody({ ...req.body, __files: req.files });
        const variant = await prisma.equipmentVariant.create({
            data: {
                ...bodyData,
                ...ownerDataEquipment(req),
                status: req.body?.status || "DRAFT",
                createdType: "VENDOR_ADMIN",
            },
        });
        return res.status(201).json({ success: true, data: variant });
    }
    catch (e) {
        console.error("createImplementWebsiteVariant:", e);
        return sendError(res, 500, "Failed to create implement website variant");
    }
};
// ─── LIST ──────────────────────────────────────────────────
export const getImplementWebsiteVariants = async (req, res) => {
    try {
        const { status, search } = req.query;
        const where = { ...ownerWhereEquipment(req) };
        if (status && status !== "All")
            where.status = String(status);
        if (search) {
            const q = String(search);
            where.OR = [
                { displayName: { contains: q, mode: "insensitive" } },
                { productName: { contains: q, mode: "insensitive" } },
                { productCode: { contains: q, mode: "insensitive" } },
                { brand: { contains: q, mode: "insensitive" } },
                { model: { contains: q, mode: "insensitive" } },
                { variant: { contains: q, mode: "insensitive" } },
                { equipmentType: { contains: q, mode: "insensitive" } },
            ];
        }
        const variants = await prisma.equipmentVariant.findMany({
            where,
            orderBy: { id: "desc" },
        });
        const uniq = (arr) => Array.from(new Set(arr.filter((v) => v != null)));
        const [cats, brands, models, variantMasters] = await Promise.all([
            prisma.implementCategory.findMany({
                where: {
                    id: { in: uniq(variants.map((v) => v.categoryId)) },
                    ...ownerWhere(req),
                },
                select: { id: true, categoryName: true },
            }),
            prisma.implementBrand.findMany({
                where: {
                    id: { in: uniq(variants.map((v) => v.brandId)) },
                    ...ownerWhere(req),
                },
                select: { id: true, brandName: true },
            }),
            prisma.implementModel.findMany({
                where: {
                    id: { in: uniq(variants.map((v) => v.modelId)) },
                    ...ownerWhere(req),
                },
                select: { id: true, modelName: true },
            }),
            prisma.implementVariantMaster.findMany({
                where: {
                    id: { in: uniq(variants.map((v) => v.variantId)) },
                    ...ownerWhere(req),
                },
                select: { id: true, variantName: true },
            }),
        ]);
        const catMap = new Map(cats.map((c) => [c.id, c.categoryName]));
        const brandMap = new Map(brands.map((b) => [b.id, b.brandName]));
        const modelMap = new Map(models.map((m) => [m.id, m.modelName]));
        const variantMap = new Map(variantMasters.map((v) => [v.id, v.variantName]));
        const data = variants.map((v) => ({
            ...v,
            categoryName: v.categoryId ? (catMap.get(v.categoryId) ?? null) : null,
            brandName: (v.brandId && brandMap.get(v.brandId)) || v.brand || null,
            modelName: (v.modelId && modelMap.get(v.modelId)) || v.model || null,
            variantName: (v.variantId && variantMap.get(v.variantId)) || v.variant || null,
        }));
        return res.status(200).json({ success: true, data });
    }
    catch (e) {
        console.error("getImplementWebsiteVariants:", e);
        return sendError(res, 500, "Failed to fetch implement website variants");
    }
};
// ─── GET BY ID ─────────────────────────────────────────────
export const getImplementWebsiteVariantById = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const variant = await prisma.equipmentVariant.findFirst({
            where: { id, ...ownerWhereEquipment(req) },
        });
        if (!variant)
            return sendError(res, 404, "Implement Website Variant not found");
        const [category, brand, model, variantMaster] = await Promise.all([
            variant.categoryId
                ? prisma.implementCategory.findFirst({
                    where: { id: variant.categoryId, ...ownerWhere(req) },
                    select: { categoryName: true },
                })
                : null,
            variant.brandId
                ? prisma.implementBrand.findFirst({
                    where: { id: variant.brandId, ...ownerWhere(req) },
                    select: { brandName: true },
                })
                : null,
            variant.modelId
                ? prisma.implementModel.findFirst({
                    where: { id: variant.modelId, ...ownerWhere(req) },
                    select: { modelName: true },
                })
                : null,
            variant.variantId
                ? prisma.implementVariantMaster.findFirst({
                    where: { id: variant.variantId, ...ownerWhere(req) },
                    select: { variantName: true },
                })
                : null,
        ]);
        return res.status(200).json({
            success: true,
            data: {
                ...variant,
                categoryName: category?.categoryName ?? null,
                brandName: brand?.brandName ?? variant.brand ?? null,
                modelName: model?.modelName ?? variant.model ?? null,
                variantName: variantMaster?.variantName ?? variant.variant ?? null,
            },
        });
    }
    catch (e) {
        console.error("getImplementWebsiteVariantById:", e);
        return sendError(res, 500, "Failed to fetch implement website variant");
    }
};
// ─── UPDATE ────────────────────────────────────────────────
export const updateImplementWebsiteVariant = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.equipmentVariant.findFirst({
            where: { id, ...ownerWhereEquipment(req) },
        });
        if (!(await assertOwnedEquipment(existing, req, res, "Implement Website Variant")))
            return;
        const bodyData = mergeJsonFields(normalizeBody({ ...req.body, __files: req.files }), existing);
        const updated = await prisma.equipmentVariant.update({
            where: { id },
            data: bodyData,
        });
        return res.status(200).json({ success: true, data: updated });
    }
    catch (e) {
        console.error("updateImplementWebsiteVariant:", e);
        return sendError(res, 500, "Failed to update implement website variant");
    }
};
// ─── SAVE STEP ─────────────────────────────────────────────
export const saveImplementWebsiteVariantStep = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.equipmentVariant.findFirst({
            where: { id, ...ownerWhereEquipment(req) },
        });
        if (!(await assertOwnedEquipment(existing, req, res, "Implement Website Variant")))
            return;
        const bodyData = mergeJsonFields(normalizeBody({ ...req.body, __files: req.files }), existing);
        const updated = await prisma.equipmentVariant.update({
            where: { id },
            data: bodyData,
        });
        return res.status(200).json({ success: true, data: updated });
    }
    catch (e) {
        console.error("saveImplementWebsiteVariantStep:", e);
        return sendError(res, 500, "Failed to save step");
    }
};
// ─── SUBMIT ────────────────────────────────────────────────
export const submitImplementWebsiteVariant = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.equipmentVariant.findFirst({
            where: { id, ...ownerWhereEquipment(req) },
        });
        if (!(await assertOwnedEquipment(existing, req, res, "Implement Website Variant")))
            return;
        const updated = await prisma.equipmentVariant.update({
            where: { id },
            data: {
                agreed: req.body?.agreed ?? true,
                isCompleted: true,
                status: "ACTIVE",
                currentStep: req.body?.currentStep ?? existing.currentStep,
            },
        });
        return res.status(200).json({ success: true, data: updated });
    }
    catch (e) {
        console.error("submitImplementWebsiteVariant:", e);
        return sendError(res, 500, "Failed to submit implement website variant");
    }
};
// ─── DELETE ────────────────────────────────────────────────
export const deleteImplementWebsiteVariant = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.equipmentVariant.findFirst({
            where: { id, ...ownerWhereEquipment(req) },
        });
        if (!(await assertOwnedEquipment(existing, req, res, "Implement Website Variant")))
            return;
        await prisma.equipmentVariant.delete({ where: { id } });
        return res
            .status(200)
            .json({ success: true, message: "Implement Website Variant deleted" });
    }
    catch (e) {
        console.error("deleteImplementWebsiteVariant:", e);
        return sendError(res, 500, "Failed to delete implement website variant");
    }
};
// ─── BULK DELETE ───────────────────────────────────────────
export const bulkDeleteImplementWebsiteVariants = async (req, res) => {
    try {
        const ids = Array.isArray(req.body?.ids)
            ? req.body.ids.map((v) => Number(v)).filter(Number.isInteger)
            : [];
        if (!ids.length)
            return sendError(res, 400, "No IDs provided");
        await prisma.equipmentVariant.deleteMany({
            where: { id: { in: ids }, ...ownerWhereEquipment(req) },
        });
        return res.status(200).json({
            success: true,
            message: `${ids.length} Implement Website Variants deleted`,
        });
    }
    catch (e) {
        console.error("bulkDeleteImplementWebsiteVariants:", e);
        return sendError(res, 500, "Failed to bulk delete");
    }
};
// ─── TOGGLE STATUS ─────────────────────────────────────────
export const toggleImplementWebsiteVariantStatus = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.equipmentVariant.findFirst({
            where: { id, ...ownerWhereEquipment(req) },
        });
        if (!(await assertOwnedEquipment(existing, req, res, "Implement Website Variant")))
            return;
        const updated = await prisma.equipmentVariant.update({
            where: { id },
            data: {
                status: existing.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
            },
        });
        return res.status(200).json({ success: true, data: updated });
    }
    catch (e) {
        console.error("toggleImplementWebsiteVariantStatus:", e);
        return sendError(res, 500, "Failed to toggle status");
    }
};
// ─── IMPORT (Excel) ────────────────────────────────────────
export const importImplementWebsiteVariants = async (req, res) => {
    try {
        const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
        if (!rows.length)
            return sendError(res, 400, "No rows provided");
        const knownHeaders = new Set([
            "Category",
            "Brand",
            "Model",
            "Variant",
            ...Object.keys(IMPORT_COLUMNS),
        ]);
        const ignoredColumns = Object.keys(rows[0] || {}).filter((h) => !knownHeaders.has(h));
        const eq = (name) => ({
            equals: name,
            mode: "insensitive",
        });
        let created = 0;
        const errors = [];
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const rowNo = i + 2;
            try {
                const catName = String(row["Category"] ?? "").trim();
                const brandName = String(row["Brand"] ?? "").trim();
                const modelName = String(row["Model"] ?? "").trim();
                const variantName = String(row["Variant"] ?? "").trim();
                if (!catName)
                    throw new Error("Category required");
                if (!brandName)
                    throw new Error("Brand required");
                if (!modelName)
                    throw new Error("Model required");
                if (isBlank(row["Implement Type"]))
                    throw new Error("Implement Type required");
                if (isBlank(row["Display Name"]))
                    throw new Error("Display Name required");
                // Scoped master lookups (owner ka apna data)
                const category = await prisma.implementCategory.findFirst({
                    where: { categoryName: eq(catName), ...ownerWhere(req) },
                });
                if (!category)
                    throw new Error(`Category "${catName}" not found`);
                const brand = await prisma.implementBrand.findFirst({
                    where: {
                        brandName: eq(brandName),
                        categoryId: category.id,
                        ...ownerWhere(req),
                    },
                });
                if (!brand)
                    throw new Error(`Brand "${brandName}" not found in category`);
                const model = await prisma.implementModel.findFirst({
                    where: {
                        modelName: eq(modelName),
                        brandId: brand.id,
                        ...ownerWhere(req),
                    },
                });
                if (!model)
                    throw new Error(`Model "${modelName}" not found in brand`);
                let variantMaster = null;
                if (variantName) {
                    variantMaster = await prisma.implementVariantMaster.findFirst({
                        where: {
                            variantName: eq(variantName),
                            modelId: model.id,
                            ...ownerWhere(req),
                        },
                    });
                    if (!variantMaster)
                        throw new Error(`Variant "${variantName}" not found in model`);
                }
                const data = {};
                const jsonData = {};
                for (const [header, cfg] of Object.entries(IMPORT_COLUMNS)) {
                    const val = castCell(row[header], cfg.type);
                    if (val === undefined)
                        continue;
                    if (cfg.json) {
                        jsonData[cfg.json] = jsonData[cfg.json] || {};
                        jsonData[cfg.json][cfg.key] = val;
                    }
                    else {
                        data[cfg.key] = val;
                    }
                }
                await prisma.equipmentVariant.create({
                    data: {
                        ...data,
                        ...jsonData,
                        categoryId: category.id,
                        brandId: brand.id,
                        modelId: model.id,
                        variantId: variantMaster?.id ?? null,
                        brand: brand.brandName,
                        model: model.modelName,
                        variant: variantMaster?.variantName ?? null,
                        status: "ACTIVE",
                        isCompleted: true,
                        agreed: true,
                        currentStep: 6,
                        createdType: "VENDOR_ADMIN",
                        ...ownerDataEquipment(req),
                    },
                });
                created++;
            }
            catch (err) {
                errors.push({ row: rowNo, message: err?.message || "Unknown error" });
            }
        }
        return res.status(200).json({
            success: true,
            data: { created, failed: errors.length, errors, ignoredColumns },
        });
    }
    catch (e) {
        console.error("importImplementWebsiteVariants:", e);
        return sendError(res, 500, "Failed to import");
    }
};
// ─── IMPORT MASTER DATA (owner-scoped) ─────────────────────
export const getImplementWebsiteVariantImportMaster = async (req, res) => {
    try {
        const [cats, brands, models, variants] = await Promise.all([
            prisma.implementCategory.findMany({
                where: ownerWhere(req),
                select: { id: true, categoryName: true },
            }),
            prisma.implementBrand.findMany({
                where: ownerWhere(req),
                select: { id: true, brandName: true, categoryId: true },
            }),
            prisma.implementModel.findMany({
                where: ownerWhere(req),
                select: { id: true, modelName: true, brandId: true },
            }),
            prisma.implementVariantMaster.findMany({
                where: ownerWhere(req),
                select: { id: true, variantName: true, modelId: true },
            }),
        ]);
        const catMap = new Map(cats.map((c) => [c.id, c.categoryName]));
        const brandMap = new Map(brands.map((b) => [b.id, b]));
        const variantsByModel = new Map();
        variants.forEach((v) => {
            const arr = variantsByModel.get(v.modelId) || [];
            arr.push(v.variantName);
            variantsByModel.set(v.modelId, arr);
        });
        const rows = [];
        for (const m of models) {
            const b = brandMap.get(m.brandId);
            const c = b ? catMap.get(b.categoryId) : undefined;
            if (!b || !c)
                continue;
            const vList = variantsByModel.get(m.id);
            if (vList?.length) {
                vList.forEach((vn) => rows.push({
                    category: c,
                    brand: b.brandName,
                    model: m.modelName,
                    variant: vn,
                }));
            }
            else {
                rows.push({
                    category: c,
                    brand: b.brandName,
                    model: m.modelName,
                    variant: "",
                });
            }
        }
        return res.status(200).json({ success: true, data: rows });
    }
    catch (e) {
        console.error("getImplementWebsiteVariantImportMaster:", e);
        return sendError(res, 500, "Failed to load master data");
    }
};
//# sourceMappingURL=vendorImplementWebsiteVariant.js.map