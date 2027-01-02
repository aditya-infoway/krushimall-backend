import prisma from "../../lib/prisma.js";
import { parseId, sendError, ownerWhere, ownerData, assertOwnedByReq, } from "./utils.js";
export const createImplement = async (req, res) => {
    try {
        const operationType = String(req.body.operationType || "").trim();
        const categoryId = parseId(req.body.categoryId);
        const brandId = parseId(req.body.brandId);
        const modelId = parseId(req.body.modelId);
        const variantId = parseId(req.body.variantId);
        const colourId = parseId(req.body.colourId);
        const itemCode = String(req.body.itemCode || "").trim();
        const itemName = String(req.body.itemName || "").trim();
        if (!operationType ||
            !categoryId ||
            !brandId ||
            !modelId ||
            !variantId ||
            !colourId ||
            !itemCode ||
            !itemName)
            return sendError(res, 400, "All required fields must be provided");
        const category = await prisma.implementCategory.findFirst({
            where: { id: categoryId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(category, req, res, "Category")))
            return;
        const brand = await prisma.implementBrand.findFirst({
            where: { id: brandId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(brand, req, res, "Brand")))
            return;
        if (brand.categoryId !== categoryId)
            return sendError(res, 400, "Brand does not belong to this category");
        const model = await prisma.implementModel.findFirst({
            where: { id: modelId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(model, req, res, "Model")))
            return;
        if (model.brandId !== brandId || model.categoryId !== categoryId)
            return sendError(res, 400, "Model does not belong to this brand/category");
        const variant = await prisma.implementVariant.findFirst({
            where: { id: variantId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(variant, req, res, "Variant")))
            return;
        if (variant.modelId !== modelId ||
            variant.brandId !== brandId ||
            variant.categoryId !== categoryId)
            return sendError(res, 400, "Variant does not belong to this model/brand/category");
        const colour = await prisma.implementColour.findFirst({
            where: { id: colourId, ...ownerWhere(req) },
        });
        if (!(await assertOwnedByReq(colour, req, res, "Colour")))
            return;
        if (colour.variantId !== variantId ||
            colour.modelId !== modelId ||
            colour.brandId !== brandId ||
            colour.categoryId !== categoryId)
            return sendError(res, 400, "Colour does not belong to this variant/model/brand/category");
        const existing = await prisma.implement.findFirst({
            where: {
                ...ownerWhere(req),
                OR: [{ itemCode }, { itemName }],
            },
        });
        if (existing) {
            const field = existing.itemCode === itemCode ? "Item Code" : "Item Name";
            return sendError(res, 400, `${field} already exists`);
        }
        const implement = await prisma.implement.create({
            data: {
                ...ownerData(req),
                operationType,
                categoryId,
                brandId,
                modelId,
                variantId,
                colourId,
                itemCode,
                itemName,
                hsnCode: req.body.hsnCode || null,
                taxSlab: req.body.taxSlab || null,
                unit: req.body.unit || null,
                purchasePrice: req.body.purchasePrice
                    ? Number(req.body.purchasePrice)
                    : 0,
                salesPrice: req.body.salesPrice ? Number(req.body.salesPrice) : 0,
                mrp: req.body.mrp ? Number(req.body.mrp) : 0,
                status: req.body.status || "ACTIVE",
            },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantName: true } },
                colour: { select: { id: true, colourName: true, colourCode: true } },
            },
        });
        return res.status(201).json({ success: true, data: implement });
    }
    catch (e) {
        console.error("createImplement:", e);
        return sendError(res, 500, "Failed to create implement");
    }
};
export const getImplements = async (req, res) => {
    try {
        const implementsList = await prisma.implement.findMany({
            where: ownerWhere(req),
            orderBy: { id: "desc" },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantName: true } },
                colour: { select: { id: true, colourName: true, colourCode: true } },
            },
        });
        return res.status(200).json({ success: true, data: implementsList });
    }
    catch (e) {
        console.error("getImplements:", e);
        return sendError(res, 500, "Failed to fetch implements");
    }
};
export const getImplementById = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const implement = await prisma.implement.findFirst({
            where: { id, ...ownerWhere(req) },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantName: true } },
                colour: { select: { id: true, colourName: true, colourCode: true } },
            },
        });
        if (!implement)
            return sendError(res, 404, "Implement not found");
        return res.status(200).json({ success: true, data: implement });
    }
    catch (e) {
        console.error("getImplementById:", e);
        return sendError(res, 500, "Failed to fetch implement");
    }
};
export const updateImplement = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implement.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement")))
            return;
        const data = {};
        let targetCategoryId = existing.categoryId;
        let targetBrandId = existing.brandId;
        let targetModelId = existing.modelId;
        let targetVariantId = existing.variantId;
        let targetColourId = existing.colourId;
        if (req.body.categoryId !== undefined) {
            const categoryId = parseId(req.body.categoryId);
            if (!categoryId)
                return sendError(res, 400, "Invalid categoryId");
            const category = await prisma.implementCategory.findFirst({
                where: { id: categoryId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(category, req, res, "Category")))
                return;
            targetCategoryId = categoryId;
            data.categoryId = categoryId;
        }
        if (req.body.brandId !== undefined) {
            const brandId = parseId(req.body.brandId);
            if (!brandId)
                return sendError(res, 400, "Invalid brandId");
            const brand = await prisma.implementBrand.findFirst({
                where: { id: brandId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(brand, req, res, "Brand")))
                return;
            targetBrandId = brandId;
            data.brandId = brandId;
        }
        if (req.body.modelId !== undefined) {
            const modelId = parseId(req.body.modelId);
            if (!modelId)
                return sendError(res, 400, "Invalid modelId");
            const model = await prisma.implementModel.findFirst({
                where: { id: modelId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(model, req, res, "Model")))
                return;
            targetModelId = modelId;
            data.modelId = modelId;
        }
        if (req.body.variantId !== undefined) {
            const variantId = parseId(req.body.variantId);
            if (!variantId)
                return sendError(res, 400, "Invalid variantId");
            const variant = await prisma.implementVariant.findFirst({
                where: { id: variantId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(variant, req, res, "Variant")))
                return;
            targetVariantId = variantId;
            data.variantId = variantId;
        }
        if (req.body.colourId !== undefined) {
            const colourId = parseId(req.body.colourId);
            if (!colourId)
                return sendError(res, 400, "Invalid colourId");
            const colour = await prisma.implementColour.findFirst({
                where: { id: colourId, ...ownerWhere(req) },
            });
            if (!(await assertOwnedByReq(colour, req, res, "Colour")))
                return;
            targetColourId = colourId;
            data.colourId = colourId;
        }
        // Validate full hierarchy if any of the chain fields changed
        if (req.body.categoryId !== undefined ||
            req.body.brandId !== undefined ||
            req.body.modelId !== undefined ||
            req.body.variantId !== undefined ||
            req.body.colourId !== undefined) {
            const brand = await prisma.implementBrand.findFirst({
                where: { id: targetBrandId, ...ownerWhere(req) },
            });
            if (!brand || brand.categoryId !== targetCategoryId)
                return sendError(res, 400, "Brand does not belong to this category");
            const model = await prisma.implementModel.findFirst({
                where: { id: targetModelId, ...ownerWhere(req) },
            });
            if (!model ||
                model.brandId !== targetBrandId ||
                model.categoryId !== targetCategoryId)
                return sendError(res, 400, "Model does not belong to this brand/category");
            const variant = await prisma.implementVariant.findFirst({
                where: { id: targetVariantId, ...ownerWhere(req) },
            });
            if (!variant ||
                variant.modelId !== targetModelId ||
                variant.brandId !== targetBrandId ||
                variant.categoryId !== targetCategoryId)
                return sendError(res, 400, "Variant does not belong to this model/brand/category");
            const colour = await prisma.implementColour.findFirst({
                where: { id: targetColourId, ...ownerWhere(req) },
            });
            if (!colour ||
                colour.variantId !== targetVariantId ||
                colour.modelId !== targetModelId ||
                colour.brandId !== targetBrandId ||
                colour.categoryId !== targetCategoryId)
                return sendError(res, 400, "Colour does not belong to this variant/model/brand/category");
        }
        if (req.body.itemCode !== undefined) {
            const code = String(req.body.itemCode).trim();
            if (!code)
                return sendError(res, 400, "itemCode cannot be empty");
            const dup = await prisma.implement.findFirst({
                where: { ...ownerWhere(req), itemCode: code, NOT: { id } },
            });
            if (dup)
                return sendError(res, 400, "Item Code already exists");
            data.itemCode = code;
        }
        if (req.body.itemName !== undefined) {
            const name = String(req.body.itemName).trim();
            if (!name)
                return sendError(res, 400, "itemName cannot be empty");
            const dup = await prisma.implement.findFirst({
                where: { ...ownerWhere(req), itemName: name, NOT: { id } },
            });
            if (dup)
                return sendError(res, 400, "Item Name already exists");
            data.itemName = name;
        }
        if (req.body.operationType !== undefined)
            data.operationType = req.body.operationType;
        if (req.body.hsnCode !== undefined)
            data.hsnCode = req.body.hsnCode || null;
        if (req.body.taxSlab !== undefined)
            data.taxSlab = req.body.taxSlab || null;
        if (req.body.unit !== undefined)
            data.unit = req.body.unit || null;
        if (req.body.purchasePrice !== undefined)
            data.purchasePrice = Number(req.body.purchasePrice) || 0;
        if (req.body.salesPrice !== undefined)
            data.salesPrice = Number(req.body.salesPrice) || 0;
        if (req.body.mrp !== undefined)
            data.mrp = Number(req.body.mrp) || 0;
        if (req.body.status !== undefined)
            data.status = req.body.status;
        const implement = await prisma.implement.update({
            where: { id },
            data,
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantName: true } },
                colour: { select: { id: true, colourName: true, colourCode: true } },
            },
        });
        return res.status(200).json({ success: true, data: implement });
    }
    catch (e) {
        console.error("updateImplement:", e);
        return sendError(res, 500, "Failed to update implement");
    }
};
export const deleteImplement = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implement.findFirst({
            where: { id, ...ownerWhere(req) },
        });
        if (!existing)
            return sendError(res, 404, "Implement not found");
        if (!(await assertOwnedByReq(existing, req, res, "Implement")))
            return;
        await prisma.implement.delete({ where: { id } });
        return res
            .status(200)
            .json({ success: true, message: "Implement deleted successfully" });
    }
    catch (e) {
        console.error("deleteImplement:", e);
        return sendError(res, 500, "Failed to delete implement");
    }
};
export const getActiveImplements = async (req, res) => {
    try {
        const implementsList = await prisma.implement.findMany({
            where: { ...ownerWhere(req), status: "ACTIVE" },
            orderBy: { id: "desc" },
            include: {
                category: { select: { id: true, categoryName: true } },
                brand: { select: { id: true, brandName: true } },
                model: { select: { id: true, modelName: true } },
                variant: { select: { id: true, variantName: true } },
                colour: { select: { id: true, colourName: true, colourCode: true } },
            },
        });
        const data = implementsList.map((item) => ({
            id: item.id,
            operationType: item.operationType,
            itemName: item.itemName,
            itemCode: item.itemCode,
            hsnCode: item.hsnCode,
            unit: item.unit,
            taxSlab: item.taxSlab,
            categoryId: item.categoryId,
            categoryName: item.category?.categoryName ?? "",
            brandId: item.brandId,
            brandName: item.brand?.brandName ?? "",
            modelId: item.modelId,
            modelName: item.model?.modelName ?? "",
            variantId: item.variantId,
            variantName: item.variant?.variantName ?? "",
            colourId: item.colourId,
            colourName: item.colour?.colourName ?? "",
            colourCode: item.colour?.colourCode ?? "",
            purchasePrice: item.purchasePrice,
            salesPrice: item.salesPrice,
            mrp: item.mrp,
            status: item.status,
        }));
        return res.status(200).json({ success: true, data });
    }
    catch (e) {
        console.error("getActiveImplements:", e);
        return sendError(res, 500, "Failed to fetch active implements");
    }
};
//# sourceMappingURL=implement.js.map