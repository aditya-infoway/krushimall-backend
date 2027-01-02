// src/routes/webAuth.ts
import { verifyWebToken } from "../middleware/verifyWebToken.js";
import { Router } from "express";
import { register, verifyOTP, resendOTP, login, forgotPassword, resetPassword, getVendorBrands, getServiceCenters, getCurrentUser, updateProfile, } from "../controllers/webauth.js";
import { createServiceEnquiry } from "../controllers/vendor/ServiceEnquiry.js";
import { upload } from "../middleware/upload.js";
const router = Router();
// Public routes
router.post("/register", register);
router.post("/verify-otp", verifyOTP);
router.post("/resend-otp", resendOTP);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/service-enquiry", verifyWebToken, createServiceEnquiry);
router.get("/vendor-brands", getVendorBrands);
router.get("/service-centers", getServiceCenters);
router.get("/me", verifyWebToken, getCurrentUser);
router.put("/profile", verifyWebToken, upload.single("avatar"), updateProfile);
export default router;
//# sourceMappingURL=webauth.js.map