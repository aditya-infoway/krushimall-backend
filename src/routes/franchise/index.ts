import { Router } from "express";
import batteryBrandRoutes from "./batteryBrand.js";
import batteryItemRoutes from "./batteryItem.js";
import tyreBrandRoutes from "./tyreBrand.js";
import tyreItemRoutes from "./tyreItem.js";
import accountRoutes from "./account.js";
import implementCategoryRoutes from "./implementCategory.js";
import implementBrandRoutes from "./implementBrand.js";
import implementModelRoutes from "./implementModel.js";
import implementVariantMasterRoutes from "./implementVariantMaster.js";
import implementVariantRoutes from "./implementVariant.js";
import implementColourRoutes from "./implementColour.js";
import implementRoutes from "./implement.js";
import implementWebsiteVariantRoutes from "./implementWebsiteVariant.js";
import batteryPurchaseRoutes from "./batteryPurchase.js";
import tyrePurchaseRoutes from "./tyrePurchase.js";
import implementPurchaseRoutes from "./implementPurchase.js";
import cashPaymentRoutes from "./cashPayment.js";
import bankPaymentRoutes from "./bankPayment.js";
import cashReceiptRoutes from "./cashReceipt.js";
import bankReceiptRoutes from "./bankReceipt.js";
import contraRoutes from "./contra.js";
import ledgerRoutes from "./ledger.js";
import implementLeadRoutes from "./implementLead.js";
import employeeRoutes from "./employee.js";
import enquiryTypeRoutes from "./enquiryType.js";
import enquirySourceRoutes from "./enquirySource.js";
import professionRoutes from "./profession.js";

import bankerRoutes from "./banker.js";

import enquiryStatusRoutes from "./enquiryStatus.js";

import financeRoutes from "./finance.js";


const router = Router();

router.use("/battery-brands", batteryBrandRoutes);
router.use("/battery-items", batteryItemRoutes);
router.use("/battery-purchases", batteryPurchaseRoutes);
router.use("/tyre-brands", tyreBrandRoutes);
router.use("/tyre-items", tyreItemRoutes);
router.use("/tyre-purchases", tyrePurchaseRoutes);
router.use("/accounts", accountRoutes);
router.use("/implement-category", implementCategoryRoutes);
router.use("/implement-brand", implementBrandRoutes);
router.use("/implement-model", implementModelRoutes);
router.use("/implement-variant-master", implementVariantMasterRoutes);
router.use("/implement-variant", implementVariantRoutes);
router.use("/implement-colour", implementColourRoutes);
router.use("/implement", implementRoutes);
router.use("/implement-website-variant", implementWebsiteVariantRoutes);
router.use("/implement-purchases", implementPurchaseRoutes);
router.use("/cash-payments", cashPaymentRoutes);
router.use("/cash-receipts", cashReceiptRoutes);
router.use("/bank-payments", bankPaymentRoutes);
router.use("/bank-receipts", bankReceiptRoutes);
router.use("/contras", contraRoutes);
router.use("/ledger", ledgerRoutes);
router.use("/implement-leads", implementLeadRoutes);
router.use("/employees", employeeRoutes);

router.use("/enquiry-types", enquiryTypeRoutes);
router.use("/enquiry-sources", enquirySourceRoutes);
router.use("/professions", professionRoutes);
router.use("/bankers", bankerRoutes);
router.use("/enquiry-statuses", enquiryStatusRoutes);
router.use("/finances", financeRoutes);
export default router;
