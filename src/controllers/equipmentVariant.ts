import { Request, Response } from "express";
import prisma from "../lib/prisma.js";

// ============================================================
// ADMIN HELPERS
// ============================================================
const getAdminContext = (req: Request) => {
  const admin = (req as any).admin || (req as any).user || {};
  return {
    adminId: admin.adminId ?? admin.id ?? null,
    adminName: admin.name ?? admin.username ?? "ADMIN",
  };
};

const parseId = (req: Request) => Number(req.params.id);

// ============================================================
// FIELD TYPE SETS
// ============================================================
const INT_FIELDS = new Set([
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

const FLOAT_FIELDS = new Set([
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

const BOOL_FIELDS = new Set([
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

const JSON_FIELDS = [
  "mechanical",
  "electrical",
  "partsCondition",
  "attachments",
  "partsReplaced",
];

const MECHANICAL_KEYS = [
  "mainMachineCondition",
  "driveSystem",
  "beltChainCondition",
  "bearingCondition",
  "gearboxCondition",
];

const ELECTRICAL_KEYS = [
  "wiring",
  "motorStarter",
  "battery",
  "lights",
  "controlPanel",
];

// ============================================================
// NORMALIZE BODY (FormData strings -> Prisma types + nested JSON)
// ============================================================
const normalizeBody = (raw: Record<string, any>) => {
  const bodyData: Record<string, any> = { ...raw };

  // --- Files ---
  const files = raw.__files as
    | { [fieldname: string]: Express.Multer.File[] }
    | undefined;
  delete bodyData.__files;
  if (files) {
    for (const fieldName of Object.keys(files)) {
      const file = files[fieldName]?.[0];
      if (file) bodyData[fieldName] = file.path.replace(/\\/g, "/");
    }
  }

  // --- Parse JSON string fields ---
  JSON_FIELDS.forEach((k) => {
    if (typeof bodyData[k] === "string") {
      try {
        bodyData[k] = JSON.parse(bodyData[k]);
      } catch {
        bodyData[k] = null;
      }
    }
  });

  // --- Flat condition -> mechanical / electrical ---
  const mechanical: Record<string, any> = {};
  const electrical: Record<string, any> = {};

  MECHANICAL_KEYS.forEach((k) => {
    if (bodyData[k] !== undefined) {
      mechanical[k] = bodyData[k];
      delete bodyData[k];
    }
  });
  ELECTRICAL_KEYS.forEach((k) => {
    if (bodyData[k] !== undefined) {
      electrical[k] = bodyData[k];
      delete bodyData[k];
    }
  });

  if (Object.keys(mechanical).length) {
    bodyData.mechanical = {
      ...(bodyData.mechanical &&
      typeof bodyData.mechanical === "object"
        ? bodyData.mechanical
        : {}),
      ...mechanical,
    };
  }
  if (Object.keys(electrical).length) {
    bodyData.electrical = {
      ...(bodyData.electrical &&
      typeof bodyData.electrical === "object"
        ? bodyData.electrical
        : {}),
      ...electrical,
    };
  }

  // --- Int/Float fields ---
  INT_FIELDS.forEach((k) => {
    if (bodyData[k] === "" || bodyData[k] === "null" || bodyData[k] === undefined) {
      if (bodyData[k] !== undefined) bodyData[k] = null;
    } else if (typeof bodyData[k] === "string") {
      const n = Number(bodyData[k]);
      bodyData[k] = Number.isNaN(n) ? null : n;
    }
  });
  FLOAT_FIELDS.forEach((k) => {
    if (bodyData[k] === "" || bodyData[k] === "null" || bodyData[k] === undefined) {
      if (bodyData[k] !== undefined) bodyData[k] = null;
    } else if (typeof bodyData[k] === "string") {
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
  if (bodyData.lastServiceDate !== undefined) {
    if (!bodyData.lastServiceDate) {
      bodyData.lastServiceDate = null;
    } else {
      const d = new Date(bodyData.lastServiceDate);
      bodyData.lastServiceDate = Number.isNaN(d.getTime()) ? null : d;
    }
  }

  return bodyData;
};

// ============================================================
// CREATE
// ============================================================
export const createEquipmentVariant = async (
  req: Request,
  res: Response,
) => {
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
      },
    });

    return res.status(201).json({ success: true, data: variant });
  } catch (error) {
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
export const getEquipmentVariants = async (req: Request, res: Response) => {
  try {
    const { status, search } = req.query;
    const where: any = {};

    if (status && status !== "All") where.status = String(status);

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

    return res.status(200).json({ success: true, data: variants });
  } catch (error) {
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
export const getEquipmentVariantById = async (req: Request, res: Response) => {
  try {
    const id = parseId(req);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ success: false, message: "Invalid equipment ID" });
    }

    const variant = await prisma.equipmentVariant.findUnique({ where: { id } });
    if (!variant) {
      return res.status(404).json({ success: false, message: "Equipment Variant not found" });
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
  } catch (error) {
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
export const updateEquipmentVariant = async (req: Request, res: Response) => {
  try {
    const id = parseId(req);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ success: false, message: "Invalid equipment ID" });
    }

    const existing = await prisma.equipmentVariant.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Equipment Variant not found" });
    }

    const bodyData = normalizeBody({
      ...req.body,
      __files: req.files,
    });

    const updatedVariant = await prisma.equipmentVariant.update({
      where: { id },
      data: bodyData,
    });

    return res.status(200).json({
      success: true,
      message: "Equipment Variant updated successfully",
      data: updatedVariant,
    });
  } catch (error) {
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
export const saveStep = async (req: Request, res: Response) => {
  try {
    const id = parseId(req);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ success: false, message: "Invalid equipment ID" });
    }

    const existing = await prisma.equipmentVariant.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Equipment Variant not found" });
    }

    const bodyData = normalizeBody({
      ...req.body,
      __files: req.files,
    });

    const updatedVariant = await prisma.equipmentVariant.update({
      where: { id },
      data: bodyData,
    });

    return res.status(200).json({
      success: true,
      message: "Step saved successfully",
      data: updatedVariant,
    });
  } catch (error) {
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
export const submitEquipmentVariant = async (req: Request, res: Response) => {
  try {
    const id = parseId(req);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ success: false, message: "Invalid equipment ID" });
    }

    const existing = await prisma.equipmentVariant.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Equipment Variant not found" });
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
  } catch (error) {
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
export const deleteEquipmentVariant = async (req: Request, res: Response) => {
  try {
    const id = parseId(req);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ success: false, message: "Invalid equipment ID" });
    }

    const existing = await prisma.equipmentVariant.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Equipment Variant not found" });
    }

    await prisma.equipmentVariant.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: "Equipment Variant deleted successfully",
    });
  } catch (error) {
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
export const bulkDeleteEquipmentVariants = async (
  req: Request,
  res: Response,
) => {
  try {
    const ids = Array.isArray(req.body?.ids)
      ? req.body.ids.map((v: any) => Number(v)).filter(Number.isInteger)
      : [];

    if (!ids.length) {
      return res.status(400).json({ success: false, message: "No IDs provided" });
    }

    await prisma.equipmentVariant.deleteMany({ where: { id: { in: ids } } });

    return res.status(200).json({
      success: true,
      message: `${ids.length} Equipment Variants deleted successfully`,
    });
  } catch (error) {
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
export const toggleEquipmentVariantStatus = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = parseId(req);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ success: false, message: "Invalid equipment ID" });
    }

    const existing = await prisma.equipmentVariant.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Equipment Variant not found" });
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
  } catch (error) {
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
export const getPublicEquipmentVariantById = async (
  req: Request,
  res: Response,
) => {
  try {
    const current = await prisma.equipmentVariant.findFirst({
      where: { id: parseId(req), status: "ACTIVE" },
    });

    if (!current) {
      return res.status(404).json({ success: false, message: "Equipment not found" });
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
  } catch (error) {
    console.error("Admin Get Public Equipment Variant By ID:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch equipment",
    });
  }
};