import { Router } from "express";
import * as C from "../../controllers/venodr-admin/vendorImplementWebsiteVariant.js";
import { upload } from "../../middleware/upload.js";
import { verifyVendorToken } from "../../middleware/verifyVendorAdminToken.js";
const router = Router();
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
router.post("/", verifyVendorToken, mediaUpload, C.createImplementWebsiteVariant);
router.get("/", verifyVendorToken, C.getImplementWebsiteVariants);
router.post("/bulk-delete", verifyVendorToken, C.bulkDeleteImplementWebsiteVariants);
router.get("/import-master", verifyVendorToken, C.getImplementWebsiteVariantImportMaster);
router.post("/import", verifyVendorToken, C.importImplementWebsiteVariants);
router.get("/:id", verifyVendorToken, C.getImplementWebsiteVariantById);
router.put("/:id", verifyVendorToken, upload.any(), C.updateImplementWebsiteVariant);
router.put("/:id/save-step", verifyVendorToken, mediaUpload, C.saveImplementWebsiteVariantStep);
router.put("/:id/submit", verifyVendorToken, C.submitImplementWebsiteVariant);
router.patch("/:id/toggle-status", verifyVendorToken, C.toggleImplementWebsiteVariantStatus);
router.delete("/:id", verifyVendorToken, C.deleteImplementWebsiteVariant);
export default router;
//# sourceMappingURL=vendorImplementWebsiteVariant.js.map