import * as XLSX from "xlsx";
import ExcelJS from "exceljs";
import prisma from "../../lib/prisma.js";
// ==================== SKU GENERATOR ====================
const generateSku = async () => {
    const rand = () => Math.random().toString(36).substring(2, 8).toUpperCase();
    let sku = `PROD-${rand()}`;
    for (let i = 0; i < 6; i++) {
        const exists = await prisma.product.findUnique({ where: { sku } });
        if (!exists)
            return sku;
        sku = `PROD-${rand()}`;
    }
    return `PROD-${Date.now()}-${rand()}`;
};
// ==================== COLUMNS (header names) ====================
const HEADERS = [
    "productName",
    "categoryName",
    "subCategoryName",
    "subSubCategoryName",
    "brandName",
    "partNumber",
    "oemNumber",
    "countryOfOrigin",
    "productType",
    "stock",
    "keywords",
    "shortDescription",
    "keyFeatures",
    "mrp",
    "sellingPrice",
    "tax",
    "discount",
    "stockQuantity",
    "barcode",
    "unit",
    "weight",
    "maxOrderQuantity",
    "productCondition",
    "manufacturingDate",
    "expiryDate",
    "returnPolicy",
    "estimatedDeliveryTime",
    "freeShipping",
    "warrantyPeriod",
    "warrantyDetails",
    "specifications",
];
// ==================== GET TEMPLATE ====================
// ==================== GET TEMPLATE (with real Excel dropdowns) ====================
export const getProductImportTemplate = async (req, res) => {
    try {
        const vendorId = req.vendor?.vendorId;
        if (!vendorId) {
            return res
                .status(401)
                .json({ success: false, message: "Authentication required" });
        }
        const [categories, subCategories, subSubCategories, brands] = await Promise.all([
            prisma.vendorCategory.findMany({
                select: { id: true, categoryName: true },
            }),
            prisma.vendorSubCategory.findMany({
                select: { id: true, subCategoryName: true, categoryId: true },
            }),
            prisma.vendorSubSubCategory.findMany({
                select: { id: true, subSubCategoryName: true, subCategoryId: true },
            }),
            prisma.vendorBrand.findMany({ select: { id: true, brandName: true } }),
        ]);
        const categoryNames = categories.map((c) => c.categoryName).filter(Boolean);
        const subCategoryNames = [
            ...new Set(subCategories.map((s) => s.subCategoryName)),
        ].filter(Boolean);
        const subSubCategoryNames = [
            ...new Set(subSubCategories.map((s) => s.subSubCategoryName)),
        ].filter(Boolean);
        const brandNames = brands.map((b) => b.brandName).filter(Boolean);
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet("Products");
        // Use the same header order as your `xlsx` reader expects
        const HEADERS = [
            "productName",
            "categoryName",
            "subCategoryName",
            "subSubCategoryName",
            "brandName",
            "partNumber",
            "oemNumber",
            "countryOfOrigin",
            "productType",
            "stock",
            "keywords",
            "shortDescription",
            "keyFeatures",
            "mrp",
            "sellingPrice",
            "tax",
            "discount",
            "stockQuantity",
            "barcode",
            "unit",
            "weight",
            "maxOrderQuantity",
            "productCondition",
            "manufacturingDate",
            "expiryDate",
            "returnPolicy",
            "estimatedDeliveryTime",
            "freeShipping",
            "warrantyPeriod",
            "warrantyDetails",
            "specifications",
        ];
        // Header row
        // Header row (no fill, normal)
        sheet.addRow(HEADERS);
        const headerRow = sheet.getRow(1);
        headerRow.font = { bold: true };
        headerRow.alignment = { vertical: "middle", horizontal: "center" };
        headerRow.height = 22;
        // Example row — leave category/brand cells empty so it looks clean
        sheet.addRow([
            "Example Product",
            "", // categoryName (dropdown)
            "", // subCategoryName (dropdown)
            "", // subSubCategoryName (dropdown)
            "", // brandName (dropdown)
            "PN-001",
            "OEM-001",
            "India",
            "SIMPLE",
            "IN_STOCK",
            "example, sample",
            "Short description here",
            "Feature one | Feature two",
            1000,
            900,
            18,
            10,
            50,
            "1234567890123",
            "pieces",
            "500g",
            5,
            "NEW",
            "2025-01-01",
            "",
            "DAYS_7",
            "3-5 business days",
            "TRUE",
            "1 Year",
            "Manufacturer warranty",
            "Color:Black | Size:Medium",
        ]);
        // ---------- Helper list columns on the SAME sheet, far right ----------
        // 31 data columns (A..AE). Put lists starting at column AN (40).
        const LIST_START = 40;
        const lists = [
            { col: LIST_START, values: categoryNames },
            { col: LIST_START + 1, values: subCategoryNames },
            { col: LIST_START + 2, values: subSubCategoryNames },
            { col: LIST_START + 3, values: brandNames },
        ];
        lists.forEach(({ col, values }) => {
            values.forEach((v, i) => {
                sheet.getCell(i + 2, col).value = v;
            });
            sheet.getColumn(col).hidden = true;
        });
        // Helper: convert column index → Excel letter
        const colLetter = (n) => {
            let s = "";
            while (n > 0) {
                const m = (n - 1) % 26;
                s = String.fromCharCode(65 + m) + s;
                n = Math.floor((n - 1) / 26);
            }
            return s;
        };
        // Apply same-sheet dropdown validation
        const applyList = (targetCol, listCol, count) => {
            if (!count)
                return;
            const L = colLetter(listCol);
            const formula = `$${L}$2:$${L}$${count + 1}`;
            for (let r = 2; r <= 1000; r++) {
                sheet.getCell(`${targetCol}${r}`).dataValidation = {
                    type: "list",
                    allowBlank: true,
                    formulae: [formula],
                };
            }
        };
        applyList("B", LIST_START, categoryNames.length);
        applyList("C", LIST_START + 1, subCategoryNames.length);
        applyList("D", LIST_START + 2, subSubCategoryNames.length);
        applyList("E", LIST_START + 3, brandNames.length);
        // Static dropdowns
        const staticList = (targetCol, list) => {
            const formula = `"${list.join(",")}"`;
            for (let r = 2; r <= 1000; r++) {
                sheet.getCell(`${targetCol}${r}`).dataValidation = {
                    type: "list",
                    allowBlank: true,
                    formulae: [formula],
                };
            }
        };
        staticList("I", ["SIMPLE", "VARIABLE"]);
        staticList("J", ["IN_STOCK", "OUT_OF_STOCK"]);
        staticList("W", ["NEW", "USED"]);
        staticList("Z", ["NONE", "DAYS_7", "DAYS_15", "DAYS_30"]);
        staticList("AC", ["TRUE", "FALSE"]);
        // Column widths
        // Just set widths — do NOT use sheet.columns with header: ""
        HEADERS.forEach((h, i) => {
            sheet.getColumn(i + 1).width = Math.max(14, h.length + 4);
        });
        sheet.views = [{ state: "frozen", ySplit: 1 }];
        const buffer = await workbook.xlsx.writeBuffer();
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", "attachment; filename=product-import-template.xlsx");
        return res.end(Buffer.from(buffer));
    }
    catch (error) {
        console.error("Template generation error:", error);
        return res.status(500).json({
            success: false,
            message: error?.message || "Failed to generate template",
        });
    }
};
// ==================== IMPORT ====================
export const importProducts = async (req, res) => {
    try {
        const vendorId = req.vendor?.vendorId;
        if (!vendorId) {
            return res
                .status(401)
                .json({ success: false, message: "Authentication required" });
        }
        const file = req.file;
        if (!file) {
            return res
                .status(400)
                .json({ success: false, message: "Excel file is required" });
        }
        const workbook = XLSX.read(file.buffer, { type: "buffer" });
        const sheetName = workbook.SheetNames.includes("Products")
            ? "Products"
            : workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) {
            return res
                .status(400)
                .json({ success: false, message: "No worksheet found" });
        }
        const rawRows = XLSX.utils.sheet_to_json(sheet, {
            defval: "",
            raw: false,
        });
        if (!rawRows.length) {
            return res
                .status(400)
                .json({ success: false, message: "No data rows found in the file" });
        }
        const headersPresent = Object.keys(rawRows[0] || {});
        const requiredHeaders = [
            "productName",
            "categoryName",
            "mrp",
            "sellingPrice",
        ];
        const missingHeaders = requiredHeaders.filter((h) => !headersPresent.includes(h));
        if (missingHeaders.length) {
            return res.status(400).json({
                success: false,
                message: `Missing required columns: ${missingHeaders.join(", ")}`,
            });
        }
        const [categories, subCategories, subSubCategories, brands] = await Promise.all([
            prisma.vendorCategory.findMany({
                select: { id: true, categoryName: true },
            }),
            prisma.vendorSubCategory.findMany({
                select: { id: true, subCategoryName: true, categoryId: true },
            }),
            prisma.vendorSubSubCategory.findMany({
                select: { id: true, subSubCategoryName: true, subCategoryId: true },
            }),
            prisma.vendorBrand.findMany({ select: { id: true, brandName: true } }),
        ]);
        const catByName = new Map(categories.map((c) => [c.categoryName.toLowerCase(), c]));
        const subCatByName = new Map(subCategories.map((s) => [s.subCategoryName.toLowerCase(), s]));
        const subSubCatByName = new Map(subSubCategories.map((s) => [s.subSubCategoryName.toLowerCase(), s]));
        const brandByName = new Map(brands.map((b) => [b.brandName.toLowerCase(), b]));
        const str = (v) => (v == null ? "" : String(v).trim());
        const num = (v) => {
            if (v === "" || v == null)
                return null;
            const n = Number(v);
            return Number.isFinite(n) ? n : null;
        };
        const bool = (v) => {
            const s = String(v).toLowerCase().trim();
            return s === "true" || s === "1" || s === "yes";
        };
        const parseDate = (v) => {
            if (!v)
                return null;
            if (v instanceof Date)
                return v;
            const d = new Date(String(v));
            return isNaN(d.getTime()) ? null : d;
        };
        const errors = [];
        let successCount = 0;
        for (let i = 0; i < rawRows.length; i++) {
            const data = rawRows[i];
            const rowNum = i + 2; // header is row 1
            const productName = str(data.productName);
            if (!productName) {
                // skip completely empty rows
                const anyVal = HEADERS.some((h) => str(data[h]));
                if (!anyVal)
                    continue;
                errors.push({ row: rowNum, message: "productName is required" });
                continue;
            }
            try {
                const categoryName = str(data.categoryName);
                if (!categoryName) {
                    errors.push({ row: rowNum, message: "categoryName is required" });
                    continue;
                }
                const category = catByName.get(categoryName.toLowerCase());
                if (!category) {
                    errors.push({
                        row: rowNum,
                        message: `Category "${categoryName}" not found`,
                    });
                    continue;
                }
                let subCategoryId = null;
                const subCategoryName = str(data.subCategoryName);
                if (subCategoryName) {
                    const sc = subCatByName.get(subCategoryName.toLowerCase());
                    if (!sc) {
                        errors.push({
                            row: rowNum,
                            message: `SubCategory "${subCategoryName}" not found`,
                        });
                        continue;
                    }
                    if (sc.categoryId !== category.id) {
                        errors.push({
                            row: rowNum,
                            message: `SubCategory "${subCategoryName}" does not belong to "${categoryName}"`,
                        });
                        continue;
                    }
                    subCategoryId = sc.id;
                }
                let subSubCategoryId = null;
                const subSubCategoryName = str(data.subSubCategoryName);
                if (subSubCategoryName) {
                    const ssc = subSubCatByName.get(subSubCategoryName.toLowerCase());
                    if (!ssc) {
                        errors.push({
                            row: rowNum,
                            message: `SubSubCategory "${subSubCategoryName}" not found`,
                        });
                        continue;
                    }
                    if (subCategoryId && ssc.subCategoryId !== subCategoryId) {
                        errors.push({
                            row: rowNum,
                            message: `SubSubCategory "${subSubCategoryName}" does not belong to "${subCategoryName}"`,
                        });
                        continue;
                    }
                    subSubCategoryId = ssc.id;
                }
                let brandId = null;
                const brandName = str(data.brandName);
                if (brandName) {
                    const b = brandByName.get(brandName.toLowerCase());
                    if (!b) {
                        errors.push({
                            row: rowNum,
                            message: `Brand "${brandName}" not found`,
                        });
                        continue;
                    }
                    brandId = b.id;
                }
                const mrp = num(data.mrp);
                const sellingPrice = num(data.sellingPrice);
                if (mrp === null || mrp < 0) {
                    errors.push({
                        row: rowNum,
                        message: "mrp must be a non-negative number",
                    });
                    continue;
                }
                if (sellingPrice === null || sellingPrice < 0) {
                    errors.push({
                        row: rowNum,
                        message: "sellingPrice must be a non-negative number",
                    });
                    continue;
                }
                const tax = num(data.tax) ?? 0;
                const discount = num(data.discount) ?? 0;
                const stockQuantity = num(data.stockQuantity) ?? 0;
                const maxOrderQuantity = num(data.maxOrderQuantity) ?? 1;
                const taxIncluded = sellingPrice + (sellingPrice * tax) / 100;
                const finalPrice = taxIncluded - (taxIncluded * discount) / 100;
                const productTypeRaw = str(data.productType).toUpperCase();
                const productType = ["SIMPLE", "VARIABLE"].includes(productTypeRaw)
                    ? productTypeRaw
                    : "SIMPLE";
                const stockRaw = str(data.stock).toUpperCase();
                const stock = ["IN_STOCK", "OUT_OF_STOCK"].includes(stockRaw)
                    ? stockRaw
                    : "IN_STOCK";
                const conditionRaw = str(data.productCondition).toUpperCase();
                const productCondition = ["NEW", "USED"].includes(conditionRaw)
                    ? conditionRaw
                    : "NEW";
                const returnPolicyRaw = str(data.returnPolicy).toUpperCase();
                const returnPolicy = ["NONE", "DAYS_7", "DAYS_15", "DAYS_30"].includes(returnPolicyRaw)
                    ? returnPolicyRaw
                    : "NONE";
                const keyFeaturesRaw = str(data.keyFeatures);
                const keyFeatures = keyFeaturesRaw
                    ? keyFeaturesRaw
                        .split("|")
                        .map((s) => s.trim())
                        .filter(Boolean)
                    : [];
                const specsRaw = str(data.specifications);
                const specifications = specsRaw
                    ? specsRaw
                        .split("|")
                        .map((pair) => {
                        const idx = pair.indexOf(":");
                        if (idx === -1)
                            return null;
                        const title = pair.slice(0, idx).trim();
                        const value = pair.slice(idx + 1).trim();
                        return title && value ? { title, value } : null;
                    })
                        .filter(Boolean)
                    : [];
                const sku = await generateSku();
                await prisma.product.create({
                    data: {
                        vendorId,
                        productName,
                        sku,
                        partNumber: str(data.partNumber) || null,
                        oemNumber: str(data.oemNumber) || null,
                        countryOfOrigin: str(data.countryOfOrigin) || null,
                        categoryId: category.id,
                        subCategoryId,
                        subSubCategoryId,
                        brandId,
                        productType,
                        stock,
                        keywords: str(data.keywords) || null,
                        shortDescription: str(data.shortDescription) || null,
                        keyFeatures,
                        videoUrl: null,
                        mrp,
                        sellingPrice,
                        tax,
                        discount,
                        finalPrice,
                        stockQuantity,
                        barcode: str(data.barcode) || null,
                        unit: str(data.unit) || null,
                        weight: str(data.weight) || null,
                        maxOrderQuantity,
                        mainImage: null,
                        thumbnailImage: null,
                        additionalImages: [],
                        productCondition,
                        manufacturingDate: parseDate(data.manufacturingDate),
                        expiryDate: parseDate(data.expiryDate),
                        returnPolicy,
                        estimatedDeliveryTime: str(data.estimatedDeliveryTime) || null,
                        freeShipping: bool(data.freeShipping),
                        warrantyPeriod: str(data.warrantyPeriod) || null,
                        warrantyDetails: str(data.warrantyDetails) || null,
                        specifications,
                        verificationStatus: "PENDING",
                    },
                });
                successCount++;
            }
            catch (rowErr) {
                console.error(`Row ${rowNum} import error:`, rowErr);
                errors.push({
                    row: rowNum,
                    message: rowErr?.message?.includes("Unique constraint")
                        ? "Duplicate SKU (retry)"
                        : "Failed to create product for this row",
                });
            }
        }
        return res.json({
            success: true,
            message: `Import complete. ${successCount} succeeded, ${errors.length} failed.`,
            successCount,
            failedCount: errors.length,
            errors,
        });
    }
    catch (error) {
        console.error("Import products error:", error);
        return res.status(500).json({
            success: false,
            message: error?.message || "Failed to import products",
        });
    }
};
//# sourceMappingURL=vendorProduct.js.map