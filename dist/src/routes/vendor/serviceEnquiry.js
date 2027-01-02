import { Router } from "express";
import * as ServiceEnquiryController from "../../controllers/vendor/ServiceEnquiry.js";
import { verifyVendorToken } from "../../middleware/verifyVendorToken.js";
const router = Router();
// Vendor Panel
router.get("/", verifyVendorToken, ServiceEnquiryController.getServiceEnquiries);
router.get("/:id", verifyVendorToken, ServiceEnquiryController.getServiceEnquiry);
export default router;
//# sourceMappingURL=serviceEnquiry.js.map