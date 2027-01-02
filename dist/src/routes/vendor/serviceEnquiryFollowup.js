import { Router } from "express";
import * as ServiceEnquiryController from "../../controllers/vendor/ServiceEnquiry.js";
import { verifyVendorToken } from "../../middleware/verifyVendorToken.js";
const router = Router();
router.post("/", verifyVendorToken, ServiceEnquiryController.createServiceFollowup);
router.get("/today", verifyVendorToken, ServiceEnquiryController.getTodayServiceFollowups);
router.get("/enquiry/:enquiryId", verifyVendorToken, ServiceEnquiryController.getServiceFollowups);
router.put("/:id", verifyVendorToken, ServiceEnquiryController.updateServiceFollowup);
router.delete("/:id", verifyVendorToken, ServiceEnquiryController.deleteServiceFollowup);
export default router;
//# sourceMappingURL=serviceEnquiryFollowup.js.map