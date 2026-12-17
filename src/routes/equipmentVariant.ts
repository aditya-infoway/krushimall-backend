import { Router } from "express";
import * as EquipmentVariantController from "../controllers/equipmentVariant.js";
import { verifyToken } from "../middleware/middleware.js";
import { upload } from "../middleware/upload.js";

const router = Router();

// ============================================================
// MEDIA UPLOAD — Equipment + Implement dono fields
// ============================================================
const mediaUpload = upload.fields([
  // ─── Images (equipment + implement) ───
  { name: "frontView", maxCount: 1 },
  { name: "leftView", maxCount: 1 },
  { name: "rightView", maxCount: 1 },
  { name: "rearView", maxCount: 1 },
  { name: "mainEquipment", maxCount: 1 },
  { name: "mainImplement", maxCount: 1 }, // ✅ implement key
  { name: "workingMechanism", maxCount: 1 },
  { name: "controlPanel", maxCount: 1 },
  { name: "serialNumberImage", maxCount: 1 },
  { name: "attachmentsImage", maxCount: 1 },
  { name: "tyresWheels", maxCount: 1 },
  { name: "additionalImage1", maxCount: 1 }, // ✅
  { name: "additionalImage2", maxCount: 1 },
  { name: "additionalImage3", maxCount: 1 },
  { name: "additionalImage4", maxCount: 1 },
  { name: "additionalImage5", maxCount: 1 },

  // ─── Videos ───
  { name: "walkaroundVideo", maxCount: 1 },
  { name: "workingVideo", maxCount: 1 },
  { name: "machineStartVideo", maxCount: 1 },
  { name: "ptoWorkingVideo", maxCount: 1 },
  { name: "hydraulicWorkingVideo", maxCount: 1 },

  // ─── Documents ───
  { name: "brochure", maxCount: 1 }, // ✅ implement
  { name: "purchaseInvoice", maxCount: 1 },
  { name: "ownershipProof", maxCount: 1 },
  { name: "warrantyDocument", maxCount: 1 },
  { name: "insurance", maxCount: 1 },
  { name: "serviceRecords", maxCount: 1 },
  { name: "otherDocuments", maxCount: 1 },
]);

// ============================================================
// CREATE
// ============================================================
router.post(
  "/",
  verifyToken,
  mediaUpload,
  EquipmentVariantController.createEquipmentVariant,
);

// ============================================================
// LIST
// ============================================================
router.get(
  "/",
  verifyToken,
  EquipmentVariantController.getEquipmentVariants,
);

// ============================================================
// BULK DELETE
// ============================================================
router.post(
  "/bulk-delete",
  verifyToken,
  EquipmentVariantController.bulkDeleteEquipmentVariants,
);

// ============================================================
// PUBLIC LIST
// ============================================================
router.get(
  "/public",
  EquipmentVariantController.getEquipmentVariants,
);
// ============================================================
// IMPORT (Excel)
// ============================================================
router.get(
  "/import-master",
  verifyToken,
  EquipmentVariantController.getImportMasterData,
);

router.post(
  "/import",
  verifyToken,
  EquipmentVariantController.importEquipmentVariants,
);
// ============================================================
// GET BY ID
// ============================================================
router.get(
  "/:id",
  verifyToken,
  EquipmentVariantController.getEquipmentVariantById,
);

// ============================================================
// UPDATE
// ============================================================
router.put(
  "/:id",
  verifyToken,
  upload.any(),
  EquipmentVariantController.updateEquipmentVariant,
);

// ============================================================
// SAVE STEP
// ============================================================
router.put(
  "/:id/save-step",
  verifyToken,
  mediaUpload,
  EquipmentVariantController.saveStep,
);

// ============================================================
// SUBMIT
// ============================================================
router.put(
  "/:id/submit",
  verifyToken,
  EquipmentVariantController.submitEquipmentVariant,
);

// ============================================================
// TOGGLE STATUS
// ============================================================
router.patch(
  "/:id/toggle-status",
  verifyToken,
  EquipmentVariantController.toggleEquipmentVariantStatus,
);

// ============================================================
// DELETE
// ============================================================
router.delete(
  "/:id",
  verifyToken,
  EquipmentVariantController.deleteEquipmentVariant,
);

export default router;