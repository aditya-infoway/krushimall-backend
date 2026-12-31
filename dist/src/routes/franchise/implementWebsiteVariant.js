import { Router } from "express";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
import { upload } from "../../middleware/upload.js";
import { createImplementWebsiteVariant, getImplementWebsiteVariants, getImplementWebsiteVariantById, updateImplementWebsiteVariant, saveImplementWebsiteVariantStep, submitImplementWebsiteVariant, deleteImplementWebsiteVariant, bulkDeleteImplementWebsiteVariants, toggleImplementWebsiteVariantStatus, importImplementWebsiteVariants, getImplementWebsiteVariantImportMaster, } from "../../controllers/venodr-admin/vendorImplementWebsiteVariant.js";
const router = Router();
router.use(verifyFranchise);
// Same fields as vendor route
const mediaUpload = upload.fields([
    { name: "frontView", maxCount: 1 },
    { name: "leftView", maxCount: 1 },
    { name: "rightView", maxCount: 1 },
    { name: "rearView", maxCount: 1 },
    { name: "mainEquipment", maxCount: 1 },
    { name: "mainImplement", maxCount: 1 },
    { name: "workingMechanism", maxCount: 1 },
    { name: "controlPanel", maxCount: 1 },
    { name: "serialNumberImage", maxCount: 1 },
    { name: "attachmentsImage", maxCount: 1 },
    { name: "tyresWheels", maxCount: 1 },
    { name: "additionalImage1", maxCount: 1 },
    { name: "additionalImage2", maxCount: 1 },
    { name: "additionalImage3", maxCount: 1 },
    { name: "additionalImage4", maxCount: 1 },
    { name: "additionalImage5", maxCount: 1 },
    { name: "walkaroundVideo", maxCount: 1 },
    { name: "workingVideo", maxCount: 1 },
    { name: "machineStartVideo", maxCount: 1 },
    { name: "ptoWorkingVideo", maxCount: 1 },
    { name: "hydraulicWorkingVideo", maxCount: 1 },
    { name: "brochure", maxCount: 1 },
    { name: "purchaseInvoice", maxCount: 1 },
    { name: "ownershipProof", maxCount: 1 },
    { name: "warrantyDocument", maxCount: 1 },
    { name: "insurance", maxCount: 1 },
    { name: "serviceRecords", maxCount: 1 },
    { name: "otherDocuments", maxCount: 1 },
]);
router.get("/", getImplementWebsiteVariants);
router.post("/", mediaUpload, createImplementWebsiteVariant);
router.post("/bulk-delete", bulkDeleteImplementWebsiteVariants);
router.get("/import-master", getImplementWebsiteVariantImportMaster);
router.post("/import", importImplementWebsiteVariants);
router.get("/:id", getImplementWebsiteVariantById);
router.put("/:id", upload.any(), updateImplementWebsiteVariant);
// ✅ PUT for save-step (matches frontend apiHelper.put)
router.put("/:id/save-step", mediaUpload, saveImplementWebsiteVariantStep);
// ✅ PUT for submit (matches frontend apiHelper.put)
router.put("/:id/submit", submitImplementWebsiteVariant);
// ✅ PATCH for toggle-status
router.patch("/:id/toggle-status", toggleImplementWebsiteVariantStatus);
router.delete("/:id", deleteImplementWebsiteVariant);
export default router;
//# sourceMappingURL=implementWebsiteVariant.js.map