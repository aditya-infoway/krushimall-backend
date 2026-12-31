import prisma from "../lib/prisma.js";
// ============================================================
// ADMIN HELPERS
// ============================================================
const getAdminContext = (req) => {
    const admin = req.admin || req.user || {};
    return {
        adminId: admin.adminId ?? admin.id ?? null,
        adminName: admin.name ?? admin.username ?? "ADMIN",
    };
};
const parseId = (req) => Number(req.params.id);
// ============================================================
// FIELD TYPE SETS
// ============================================================
export const INT_FIELDS = new Set([
    "currentStep",
    "categoryId",
    "brandId",
    "modelId",
    "modelYearId",
    "variantId",
    "requiredTractorHp",
    "rpm",
    "numberOfBlades",
    "numberOfRows",
    "nozzleCount",
    "rotorRpm",
    "numberOfBladesTinesRotors",
    "vendorId",
    "createdById",
    "enquiryCount",
]);
export const FLOAT_FIELDS = new Set([
    "weight",
    "length",
    "width",
    "height",
    "tankCapacity",
    "expectedPrice",
    "exShowroomPrice",
    "onRoadPrice",
    "gst",
    "tcsPercentage",
    "downPayment",
    "offerPrice",
    "latitude",
    "longitude",
]);
export const BOOL_FIELDS = new Set([
    "isUpcoming",
    "agreed",
    "isCompleted",
    "ownershipProofAvailable",
    "redColor",
    "blueColor",
    "greenColor",
    "orangeColor",
    "blackColor",
    "whiteColor",
    "customColor",
]);
export const JSON_FIELDS = [
    "mechanical",
    "electrical",
    "partsCondition",
    "attachments",
    "partsReplaced",
];
export const MECHANICAL_KEYS = [
    "mainMachineCondition",
    "driveSystem",
    "beltChainCondition",
    "bearingCondition",
    "gearboxCondition",
];
export const ELECTRICAL_KEYS = [
    "wiring",
    "motorStarter",
    "battery",
    "lights",
    "controlPanel",
];
// ============================================================
// NORMALIZE BODY (FormData strings -> Prisma types + nested JSON)
// ============================================================
export const mergeJsonFields = (body, existing) => {
    JSON_FIELDS.forEach((k) => {
        if (body[k] &&
            typeof body[k] === "object" &&
            existing?.[k] &&
            typeof existing[k] === "object") {
            body[k] = { ...existing[k], ...body[k] };
        }
    });
    return body;
};
export const normalizeBody = (raw) => {
    const bodyData = { ...raw };
    // --- Files (alag store, end me apply honge) ---
    const files = raw.__files;
    delete bodyData.__files;
    const fileData = {};
    if (files) {
        for (const fieldName of Object.keys(files)) {
            const file = files[fieldName]?.[0];
            if (file)
                fileData[fieldName] = file.path.replace(/\\/g, "/");
        }
    }
    // --- Parse JSON string fields ---
    JSON_FIELDS.forEach((k) => {
        if (typeof bodyData[k] === "string") {
            try {
                bodyData[k] = JSON.parse(bodyData[k]);
            }
            catch {
                bodyData[k] = null;
            }
        }
    });
    // --- Flat condition -> mechanical / electrical ---
    const mechanical = {};
    const electrical = {};
    MECHANICAL_KEYS.forEach((k) => {
        if (bodyData[k] !== undefined) {
            mechanical[k] = bodyData[k];
            delete bodyData[k];
        }
    });
    ELECTRICAL_KEYS.forEach((k) => {
        if (bodyData[k] === undefined)
            return;
        // controlPanel image path hai to electrical me mat daalo
        if (k === "controlPanel" &&
            typeof bodyData[k] === "string" &&
            bodyData[k].startsWith("uploads/"))
            return;
        electrical[k] = bodyData[k];
        delete bodyData[k];
    });
    if (Object.keys(mechanical).length) {
        bodyData.mechanical = {
            ...(bodyData.mechanical && typeof bodyData.mechanical === "object"
                ? bodyData.mechanical
                : {}),
            ...mechanical,
        };
    }
    if (Object.keys(electrical).length) {
        bodyData.electrical = {
            ...(bodyData.electrical && typeof bodyData.electrical === "object"
                ? bodyData.electrical
                : {}),
            ...electrical,
        };
    }
    // --- Int/Float fields ---
    INT_FIELDS.forEach((k) => {
        if (bodyData[k] === "" ||
            bodyData[k] === "null" ||
            bodyData[k] === undefined) {
            if (bodyData[k] !== undefined)
                bodyData[k] = null;
        }
        else if (typeof bodyData[k] === "string") {
            const n = Number(bodyData[k]);
            bodyData[k] = Number.isNaN(n) ? null : n;
        }
    });
    FLOAT_FIELDS.forEach((k) => {
        if (bodyData[k] === "" ||
            bodyData[k] === "null" ||
            bodyData[k] === undefined) {
            if (bodyData[k] !== undefined)
                bodyData[k] = null;
        }
        else if (typeof bodyData[k] === "string") {
            const n = Number(bodyData[k]);
            bodyData[k] = Number.isNaN(n) ? null : n;
        }
    });
    // --- Bool fields ---
    BOOL_FIELDS.forEach((k) => {
        if (typeof bodyData[k] === "string") {
            bodyData[k] = bodyData[k] === "true" || bodyData[k] === "1";
        }
    });
    // --- Date fields ---
    // --- Date fields ---
    if (bodyData.lastServiceDate !== undefined) {
        if (!bodyData.lastServiceDate) {
            bodyData.lastServiceDate = null;
        }
        else {
            const d = new Date(bodyData.lastServiceDate);
            bodyData.lastServiceDate = Number.isNaN(d.getTime()) ? null : d;
        }
    }
    // File fields last me: top-level image columns override karenge
    Object.assign(bodyData, fileData);
    return bodyData;
};
// ============================================================
// CREATE
// ============================================================
export const createEquipmentVariant = async (req, res) => {
    try {
        const admin = getAdminContext(req);
        const bodyData = normalizeBody({
            ...req.body,
            __files: req.files,
        });
        const variant = await prisma.equipmentVariant.create({
            data: {
                ...bodyData,
                status: req.body?.status || "DRAFT",
                createdById: admin.adminId,
                createdBy: admin.adminName,
                createdType: "ADMIN",
                vendorAdminId: null,
            },
        });
        return res.status(201).json({ success: true, data: variant });
    }
    catch (error) {
        console.error("Admin Create Equipment Variant:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create Equipment Variant",
        });
    }
};
// ============================================================
// LIST
// ============================================================
export const getEquipmentVariants = async (req, res) => {
    try {
        const { status, search } = req.query;
        const where = { vendorAdminId: null };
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
        // Master tables se naam nikalo (4 queries, N+1 nahi)
        const uniq = (arr) => Array.from(new Set(arr.filter((v) => v != null)));
        const [cats, brands, models, variantMasters] = await Promise.all([
            prisma.implementCategory.findMany({
                where: { id: { in: uniq(variants.map((v) => v.categoryId)) } },
                select: { id: true, categoryName: true },
            }),
            prisma.implementBrand.findMany({
                where: { id: { in: uniq(variants.map((v) => v.brandId)) } },
                select: { id: true, brandName: true },
            }),
            prisma.implementModel.findMany({
                where: { id: { in: uniq(variants.map((v) => v.modelId)) } },
                select: { id: true, modelName: true },
            }),
            prisma.implementVariantMaster.findMany({
                where: { id: { in: uniq(variants.map((v) => v.variantId)) } },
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
    catch (error) {
        console.error("Admin Get Equipment Variants:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch Equipment Variants",
        });
    }
};
// ============================================================
// GET BY ID
// ============================================================
// ============================================================
// GET BY ID
// ============================================================
export const getEquipmentVariantById = async (req, res) => {
    try {
        const id = parseId(req);
        if (!Number.isInteger(id)) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid equipment ID" });
        }
        const variant = await prisma.equipmentVariant.findFirst({
            where: { id, vendorAdminId: null },
        });
        if (!variant) {
            return res
                .status(404)
                .json({ success: false, message: "Equipment Variant not found" });
        }
        // Master tables se naam nikalo (preview/display ke liye)
        const [category, brand, model, variantMaster] = await Promise.all([
            variant.categoryId
                ? prisma.implementCategory.findUnique({
                    where: { id: variant.categoryId },
                    select: { categoryName: true },
                })
                : null,
            variant.brandId
                ? prisma.implementBrand.findUnique({
                    where: { id: variant.brandId },
                    select: { brandName: true },
                })
                : null,
            variant.modelId
                ? prisma.implementModel.findUnique({
                    where: { id: variant.modelId },
                    select: { modelName: true },
                })
                : null,
            variant.variantId
                ? prisma.implementVariantMaster.findUnique({
                    where: { id: variant.variantId },
                    select: { variantName: true },
                })
                : null,
        ]);
        return res.status(200).json({
            success: true,
            data: {
                ...variant,
                categoryName: category?.categoryName ?? null,
                // master mein na mile to vendor wale text columns ka fallback
                brandName: brand?.brandName ?? variant.brand ?? null,
                modelName: model?.modelName ?? variant.model ?? null,
                variantName: variantMaster?.variantName ?? variant.variant ?? null,
            },
        });
    }
    catch (error) {
        console.error("Admin Get Equipment Variant By ID:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch Equipment Variant",
        });
    }
};
// ============================================================
// UPDATE
// ============================================================
export const updateEquipmentVariant = async (req, res) => {
    try {
        const id = parseId(req);
        if (!Number.isInteger(id)) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid equipment ID" });
        }
        const existing = await prisma.equipmentVariant.findFirst({
            where: { id, vendorAdminId: null },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Equipment Variant not found" });
        }
        const bodyData = mergeJsonFields(normalizeBody({ ...req.body, __files: req.files }), existing);
        const updatedVariant = await prisma.equipmentVariant.update({
            where: { id },
            data: bodyData,
        });
        return res.status(200).json({
            success: true,
            message: "Equipment Variant updated successfully",
            data: updatedVariant,
        });
    }
    catch (error) {
        console.error("Admin Update Equipment Variant:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update Equipment Variant",
        });
    }
};
// ============================================================
// SAVE STEP
// ============================================================
export const saveStep = async (req, res) => {
    try {
        const id = parseId(req);
        if (!Number.isInteger(id)) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid equipment ID" });
        }
        const existing = await prisma.equipmentVariant.findFirst({
            where: { id, vendorAdminId: null },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Equipment Variant not found" });
        }
        const bodyData = mergeJsonFields(normalizeBody({ ...req.body, __files: req.files }), existing);
        const updatedVariant = await prisma.equipmentVariant.update({
            where: { id },
            data: bodyData,
        });
        return res.status(200).json({
            success: true,
            message: "Step saved successfully",
            data: updatedVariant,
        });
    }
    catch (error) {
        console.error("Admin Save Equipment Variant Step Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to save step",
        });
    }
};
// ============================================================
// SUBMIT
// ============================================================
export const submitEquipmentVariant = async (req, res) => {
    try {
        const id = parseId(req);
        if (!Number.isInteger(id)) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid equipment ID" });
        }
        const existing = await prisma.equipmentVariant.findFirst({
            where: { id, vendorAdminId: null },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Equipment Variant not found" });
        }
        const updatedVariant = await prisma.equipmentVariant.update({
            where: { id },
            data: {
                agreed: req.body?.agreed ?? true,
                isCompleted: true,
                status: "ACTIVE",
                currentStep: req.body?.currentStep ?? existing.currentStep,
            },
        });
        return res.status(200).json({
            success: true,
            message: "Equipment Variant submitted successfully",
            data: updatedVariant,
        });
    }
    catch (error) {
        console.error("Admin Submit Equipment Variant:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to submit Equipment Variant",
        });
    }
};
// ============================================================
// DELETE
// ============================================================
export const deleteEquipmentVariant = async (req, res) => {
    try {
        const id = parseId(req);
        if (!Number.isInteger(id)) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid equipment ID" });
        }
        const existing = await prisma.equipmentVariant.findFirst({
            where: { id, vendorAdminId: null },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Equipment Variant not found" });
        }
        await prisma.equipmentVariant.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Equipment Variant deleted successfully",
        });
    }
    catch (error) {
        console.error("Admin Delete Equipment Variant:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete Equipment Variant",
        });
    }
};
// ============================================================
// BULK DELETE
// ============================================================
export const bulkDeleteEquipmentVariants = async (req, res) => {
    try {
        const ids = Array.isArray(req.body?.ids)
            ? req.body.ids.map((v) => Number(v)).filter(Number.isInteger)
            : [];
        if (!ids.length) {
            return res
                .status(400)
                .json({ success: false, message: "No IDs provided" });
        }
        await prisma.equipmentVariant.deleteMany({
            where: { id: { in: ids }, vendorAdminId: null },
        });
        return res.status(200).json({
            success: true,
            message: `${ids.length} Equipment Variants deleted successfully`,
        });
    }
    catch (error) {
        console.error("Admin Bulk Delete Equipment Variants:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to bulk delete Equipment Variants",
        });
    }
};
// ============================================================
// TOGGLE STATUS
// ============================================================
export const toggleEquipmentVariantStatus = async (req, res) => {
    try {
        const id = parseId(req);
        if (!Number.isInteger(id)) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid equipment ID" });
        }
        const existing = await prisma.equipmentVariant.findFirst({
            where: { id, vendorAdminId: null },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Equipment Variant not found" });
        }
        const updatedVariant = await prisma.equipmentVariant.update({
            where: { id },
            data: {
                status: existing.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
            },
        });
        return res.status(200).json({
            success: true,
            message: "Status updated successfully",
            data: updatedVariant,
        });
    }
    catch (error) {
        console.error("Admin Toggle Equipment Variant Status:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to toggle status",
        });
    }
};
// ============================================================
// PUBLIC GET BY ID
// ============================================================
export const getPublicEquipmentVariantById = async (req, res) => {
    try {
        const current = await prisma.equipmentVariant.findFirst({
            where: { id: parseId(req), status: "ACTIVE" },
        });
        if (!current) {
            return res
                .status(404)
                .json({ success: false, message: "Equipment not found" });
        }
        const similarProducts = await prisma.equipmentVariant.findMany({
            where: {
                id: { not: current.id },
                status: "ACTIVE",
                brandId: current.brandId,
                categoryId: current.categoryId,
            },
            take: 4,
        });
        if (similarProducts.length < 4) {
            const extraProducts = await prisma.equipmentVariant.findMany({
                where: {
                    id: { notIn: [current.id, ...similarProducts.map((i) => i.id)] },
                    status: "ACTIVE",
                    categoryId: current.categoryId,
                },
                take: 4 - similarProducts.length,
            });
            similarProducts.push(...extraProducts);
        }
        const relatedProducts = await prisma.equipmentVariant.findMany({
            where: {
                id: { not: current.id },
                status: "ACTIVE",
                categoryId: current.categoryId,
            },
            take: 8,
        });
        return res.status(200).json({
            success: true,
            data: { ...current, similarProducts, relatedProducts },
        });
    }
    catch (error) {
        console.error("Admin Get Public Equipment Variant By ID:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch equipment",
        });
    }
};
export const IMPORT_COLUMNS = {
    // Step 1: Basic
    "Implement Type": { key: "implementType", type: "str" },
    "Display Name": { key: "displayName", type: "str" },
    "Manufacturing Year": { key: "manufacturingYear", type: "str" },
    "Purchase Year": { key: "purchaseYear", type: "str" },
    "Implement Condition": { key: "equipmentCondition", type: "str" },
    "Serial Number": { key: "serialNumber", type: "str" },
    "Product Code": { key: "productCode", type: "str" },
    Color: { key: "color", type: "str" },
    "Highlight 1": { key: "highlight1", type: "str" },
    "Highlight 2": { key: "highlight2", type: "str" },
    "Highlight 3": { key: "highlight3", type: "str" },
    "Highlight 4": { key: "highlight4", type: "str" },
    "Highlight 5": { key: "highlight5", type: "str" },
    Country: { key: "country", type: "str" },
    State: { key: "state", type: "str" },
    District: { key: "district", type: "str" },
    Taluka: { key: "taluka", type: "str" },
    Village: { key: "village", type: "str" },
    "Seller Type": { key: "sellerType", type: "str" },
    "Owner Type": { key: "ownerType", type: "str" },
    "Ownership Proof Available": { key: "ownershipProofAvailable", type: "bool" },
    Usage: { key: "usage", type: "str" },
    // Step 2: Specifications
    "Power Source": { key: "powerSource", type: "str" },
    "PTO Requirement": { key: "powerRequirement", type: "str" },
    "Required Tractor HP": { key: "requiredTractorHp", type: "int" },
    "Working Width": { key: "workingWidth", type: "str" },
    "Working Capacity": { key: "workingCapacity", type: "str" },
    "Working Speed": { key: "workingSpeed", type: "str" },
    "Working Depth": { key: "workingDepth", type: "str" },
    Weight: { key: "weight", type: "float" },
    Length: { key: "length", type: "float" },
    Width: { key: "width", type: "float" },
    Height: { key: "height", type: "float" },
    "Production Capacity": { key: "productionCapacity", type: "str" },
    "Fuel Consumption": { key: "fuelConsumption", type: "str" },
    RPM: { key: "rpm", type: "int" },
    "Blades Tines Rotors": { key: "numberOfBladesTinesRotors", type: "int" },
    "Number of Rows": { key: "numberOfRows", type: "int" },
    "Tank Capacity": { key: "tankCapacity", type: "float" },
    "Threshing Capacity": { key: "threshingCapacity", type: "str" },
    "Crop Type": { key: "cropType", type: "str" },
    "Drum Size": { key: "drumSize", type: "str" },
    "Fan Type": { key: "fanType", type: "str" },
    "Cleaning System": { key: "cleaningSystem", type: "str" },
    "Rotor RPM": { key: "rotorRpm", type: "int" },
    "Spray Width": { key: "sprayWidth", type: "str" },
    "Pump Type": { key: "pumpType", type: "str" },
    "Nozzle Count": { key: "nozzleCount", type: "int" },
    Pressure: { key: "pressure", type: "str" },
    // Step 3: Condition
    "Overall Condition": { key: "overallCondition", type: "str" },
    "Oil Leakage": { key: "oilLeakage", type: "str" },
    "Working Condition": { key: "workingCondition", type: "str" },
    "Main Machine Condition": {
        key: "mainMachineCondition",
        type: "str",
        json: "mechanical",
    },
    "Drive System": { key: "driveSystem", type: "str", json: "mechanical" },
    "Belt Chain Condition": {
        key: "beltChainCondition",
        type: "str",
        json: "mechanical",
    },
    "Bearing Condition": {
        key: "bearingCondition",
        type: "str",
        json: "mechanical",
    },
    "Gearbox Condition": {
        key: "gearboxCondition",
        type: "str",
        json: "mechanical",
    },
    Wiring: { key: "wiring", type: "str", json: "electrical" },
    "Motor Starter": { key: "motorStarter", type: "str", json: "electrical" },
    Battery: { key: "battery", type: "str", json: "electrical" },
    Lights: { key: "lights", type: "str", json: "electrical" },
    "Control Panel Condition": {
        key: "controlPanel",
        type: "str",
        json: "electrical",
    },
    // Step 4: Parts & Service
    "Blades Condition": { key: "blades", type: "str", json: "partsCondition" },
    "Belts Condition": { key: "belts", type: "str", json: "partsCondition" },
    "Bearings Condition": {
        key: "bearings",
        type: "str",
        json: "partsCondition",
    },
    "Chains Condition": { key: "chains", type: "str", json: "partsCondition" },
    "Gears Condition": { key: "gears", type: "str", json: "partsCondition" },
    "Rollers Condition": { key: "rollers", type: "str", json: "partsCondition" },
    "Nozzles Condition": { key: "nozzles", type: "str", json: "partsCondition" },
    "Attachment Rotavator": {
        key: "rotavator",
        type: "bool",
        json: "attachments",
    },
    "Attachment Cultivator": {
        key: "cultivator",
        type: "bool",
        json: "attachments",
    },
    "Attachment Trailer": { key: "trailer", type: "bool", json: "attachments" },
    "Attachment Trolley": { key: "trolley", type: "bool", json: "attachments" },
    "Attachment MB Plough": {
        key: "mbPlough",
        type: "bool",
        json: "attachments",
    },
    "Attachment Seed Drill": {
        key: "seedDrill",
        type: "bool",
        json: "attachments",
    },
    "Attachment Sprayer": { key: "sprayer", type: "bool", json: "attachments" },
    "Attachment Dozer": { key: "dozer", type: "bool", json: "attachments" },
    "Attachment Loader": { key: "loader", type: "bool", json: "attachments" },
    "Attachment Other": { key: "other", type: "bool", json: "attachments" },
    "Other Attachment Name": { key: "otherAttachmentName", type: "str" },
    "Last Service Date": { key: "lastServiceDate", type: "date" },
    "Major Repair": { key: "majorRepair", type: "str" },
    "Gearbox Repaired": {
        key: "gearboxRepaired",
        type: "str",
        json: "partsReplaced",
    },
    "Belt Chain Changed": {
        key: "beltChainChanged",
        type: "str",
        json: "partsReplaced",
    },
    "Bearing Changed": {
        key: "bearingChanged",
        type: "str",
        json: "partsReplaced",
    },
    "Accident Damage": { key: "accidentDamage", type: "str" },
    "Flood Damage": { key: "floodDamage", type: "str" },
    // Step 5: Price & Location
    "Expected Price": { key: "expectedPrice", type: "float" },
    Negotiable: { key: "negotiable", type: "str" },
    "Exchange Available": { key: "exchangeAvailable", type: "str" },
    "Finance Available": { key: "financeAvailable", type: "str" },
    Pincode: { key: "pincode", type: "str" },
    Landmark: { key: "landmark", type: "str" },
    Latitude: { key: "latitude", type: "float" },
    Longitude: { key: "longitude", type: "float" },
    // Implement website variant fields
    "Implement Status": { key: "implementStatus", type: "str" },
    "SKU Code": { key: "skuCode", type: "str" },
    "Launch Year": { key: "launchYear", type: "str" },
    "Short Description": { key: "shortDescription", type: "str" },
    Upcoming: { key: "isUpcoming", type: "bool" },
    "Variant Code": { key: "variantCode", type: "str" },
    "Available States": { key: "availableStates", type: "list" },
    "Available Districts": { key: "availableDistricts", type: "list" },
    "Dealer Name": { key: "dealerName", type: "str" },
    "Dealer Mobile": { key: "dealerMobile", type: "str" },
    "Dealer Email": { key: "dealerEmail", type: "str" },
    "Dealer GST No": { key: "dealerGstNo", type: "str" },
    "Dealer Address": { key: "dealerAddress", type: "str" },
    "Stock Status": { key: "stockStatus", type: "str" },
    "SEO Title": { key: "seoTitle", type: "str" },
    "SEO URL": { key: "seoUrl", type: "str" },
    "Meta Description": { key: "metaDescription", type: "str" },
    Keywords: { key: "keywords", type: "str" },
    Red: { key: "redColor", type: "bool" },
    Blue: { key: "blueColor", type: "bool" },
    Green: { key: "greenColor", type: "bool" },
    Orange: { key: "orangeColor", type: "bool" },
    Black: { key: "blackColor", type: "bool" },
    White: { key: "whiteColor", type: "bool" },
    "Custom Color": { key: "customColor", type: "bool" },
    "Custom Color Name": { key: "customColorName", type: "str" },
    "Custom Color Code": { key: "customColorCode", type: "str" },
    "Ex-Showroom Price": { key: "exShowroomPrice", type: "float" },
    "On-Road Price": { key: "onRoadPrice", type: "float" },
    Currency: { key: "currency", type: "str" },
    "GST (%)": { key: "gst", type: "float" },
    "TCS Applicable": { key: "tcsApplicable", type: "str" },
    "TCS (%)": { key: "tcsPercentage", type: "float" },
    "EMI Available": { key: "emiAvailable", type: "str" },
    "Down Payment": { key: "downPayment", type: "float" },
    "Offer Price": { key: "offerPrice", type: "float" },
    "Full Address": { key: "fullAddress", type: "str" },
};
const MASTER_HEADERS = ["Category", "Brand", "Model", "Variant"];
export const isBlank = (v) => v === undefined || v === null || String(v).trim() === "";
export const castCell = (v, type) => {
    if (isBlank(v))
        return undefined;
    switch (type) {
        case "int": {
            const n = Number(v);
            if (Number.isNaN(n))
                throw new Error(`"${v}" number nahi hai`);
            return Math.round(n);
        }
        case "float": {
            const n = Number(v);
            if (Number.isNaN(n))
                throw new Error(`"${v}" number nahi hai`);
            return n;
        }
        case "bool":
            return ["yes", "true", "1", "y"].includes(String(v).trim().toLowerCase());
        case "list":
            return String(v)
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
        case "date": {
            // Excel serial number ya normal date string dono chalenge
            const d = typeof v === "number"
                ? new Date(Math.round((v - 25569) * 86400 * 1000))
                : new Date(String(v));
            if (Number.isNaN(d.getTime()))
                throw new Error(`"${v}" valid date nahi hai`);
            return d;
        }
        default:
            return String(v).trim();
    }
};
export const importEquipmentVariants = async (req, res) => {
    try {
        const admin = getAdminContext(req);
        const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
        if (!rows.length) {
            return res
                .status(400)
                .json({ success: false, message: "No rows provided" });
        }
        const knownHeaders = new Set([
            ...MASTER_HEADERS,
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
            const rowNo = i + 2; // Excel me header row 1 hai
            try {
                const catName = String(row["Category"] ?? "").trim();
                const brandName = String(row["Brand"] ?? "").trim();
                const modelName = String(row["Model"] ?? "").trim();
                const variantName = String(row["Variant"] ?? "").trim();
                if (!catName)
                    throw new Error("Category required hai");
                if (!brandName)
                    throw new Error("Brand required hai");
                if (!modelName)
                    throw new Error("Model required hai");
                if (isBlank(row["Implement Type"]))
                    throw new Error("Implement Type required hai");
                if (isBlank(row["Display Name"]))
                    throw new Error("Display Name required hai");
                // Master lookup (parent ke andar)
                const category = await prisma.implementCategory.findFirst({
                    where: { categoryName: eq(catName), vendorId: null },
                });
                if (!category)
                    throw new Error(`Category "${catName}" master me nahi mila`);
                const brand = await prisma.implementBrand.findFirst({
                    where: {
                        brandName: eq(brandName),
                        categoryId: category.id,
                        vendorId: null,
                    },
                });
                if (!brand)
                    throw new Error(`Brand "${brandName}" is category me nahi mila`);
                const model = await prisma.implementModel.findFirst({
                    where: {
                        modelName: eq(modelName),
                        brandId: brand.id,
                        vendorId: null,
                    },
                });
                if (!model)
                    throw new Error(`Model "${modelName}" is brand me nahi mila`);
                // Variant optional (schema me nullable)
                let variantMaster = null;
                if (variantName) {
                    variantMaster = await prisma.implementVariantMaster.findFirst({
                        where: {
                            variantName: eq(variantName),
                            modelId: model.id,
                            vendorId: null,
                        },
                    });
                    if (!variantMaster)
                        throw new Error(`Variant "${variantName}" is model me nahi mila`);
                }
                // Columns -> flat data + nested json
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
                        createdById: admin.adminId,
                        createdBy: admin.adminName,
                        createdType: "ADMIN",
                        vendorAdminId: null,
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
    catch (error) {
        console.error("Admin Import Equipment Variants:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to import Equipment Variants",
        });
    }
};
// ============================================================
// IMPORT MASTER DATA (Excel dependent dropdowns ke liye)
// ============================================================
export const getImportMasterData = async (_req, res) => {
    try {
        const [cats, brands, models, variants] = await Promise.all([
            prisma.implementCategory.findMany({
                where: { vendorId: null },
                select: { id: true, categoryName: true },
            }),
            prisma.implementBrand.findMany({
                where: { vendorId: null },
                select: { id: true, brandName: true, categoryId: true },
            }),
            prisma.implementModel.findMany({
                where: { vendorId: null },
                select: { id: true, modelName: true, brandId: true },
            }),
            prisma.implementVariantMaster.findMany({
                where: { vendorId: null },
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
                // variant na ho to bhi model dropdown me aaye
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
    catch (error) {
        console.error("Import master data:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to load master data" });
    }
};
//# sourceMappingURL=equipmentVariant.js.map