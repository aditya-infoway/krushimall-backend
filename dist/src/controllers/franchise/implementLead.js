import prisma from "../../lib/prisma.js";
import { sendError, parseId, getFranchiseId } from "./utils.js";
import { generateFranchiseCashReceiptVoucher } from "../../utils/generateFranchiseCashReceiptVoucher.js";
import { generateFranchiseBankReceiptVoucher } from "../../utils/generateFranchiseBankReceiptVoucher.js";
import { generateFranchiseImplementQuotationNo } from "../../utils/generateFranchiseImplementQuotationNo.js";
// ─── helpers ────────────────────────────────────────────
const toDate = (v) => (v ? new Date(v) : null);
const toNum = (v) => v === "" || v === null || v === undefined || Number.isNaN(Number(v))
    ? null
    : Number(v);
const toInt = (v) => {
    const n = toNum(v);
    return n === null ? null : Math.trunc(n);
};
const getFranchise = (req) => req.franchise;
// ─── CREATE ─────────────────────────────────────────────
export const createImplementLead = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const franchise = getFranchise(req);
        const b = req.body;
        // company + FY must belong to this franchise
        const companyId = toInt(b.companyId);
        const financialYearId = toInt(b.financialYearId);
        if (!companyId || !financialYearId) {
            return sendError(res, 400, "Company and Financial Year are required");
        }
        const company = await prisma.company.findFirst({
            where: { id: companyId, franchises: { some: { id: franchiseId } } },
            select: { id: true },
        });
        if (!company) {
            return sendError(res, 400, "Invalid company for this franchise");
        }
        const fy = await prisma.financialYear.findFirst({
            where: { id: financialYearId, companyId },
            select: { id: true },
        });
        if (!fy) {
            return sendError(res, 400, "Invalid financial year for this company");
        }
        // Initial quotation total: variant ka salesPrice
        let quotationGrandTotal = 0;
        const variantId = toInt(b.implementVariantId);
        if (variantId) {
            const variant = await prisma.implementVariant.findFirst({
                where: { id: variantId, franchiseId },
                select: { salesPrice: true },
            });
            if (!variant) {
                return sendError(res, 400, "Invalid implement variant for this franchise");
            }
            quotationGrandTotal = Number(variant.salesPrice) || 0;
        }
        // Validate customer (Account) belongs to franchise
        const customerId = toInt(b.customerId);
        if (customerId) {
            const customer = await prisma.account.findFirst({
                where: { id: customerId, franchiseId },
                select: { id: true },
            });
            if (!customer) {
                return sendError(res, 400, "Invalid customer for this franchise");
            }
        }
        const wantsFinance = !!b.wantsFinance;
        const isFinance = b.purchaseType === "Finance";
        const quotationNo = await generateFranchiseImplementQuotationNo(franchiseId, companyId, financialYearId);
        const lead = await prisma.implementLead.create({
            data: {
                quotationNo,
                quotationGrandTotal,
                implementCategoryId: toInt(b.implementCategoryId),
                implementBrandId: toInt(b.implementBrandId),
                implementModelId: toInt(b.implementModelId),
                implementVariantId: variantId,
                implementColourId: toInt(b.implementColourId),
                customerId: customerId,
                accountId: customerId,
                executiveId: toInt(b.executiveId),
                // Change current vehicle: checkbox OFF ho to sab null
                wantsFinance,
                existingCustomerModel: wantsFinance
                    ? b.existingCustomerModel || null
                    : null,
                existingCustomerVariant: wantsFinance
                    ? b.existingCustomerVariant || null
                    : null,
                existingVehicleYear: wantsFinance
                    ? b.existingVehicleYear || null
                    : null,
                customerExpectedPrice: wantsFinance
                    ? toNum(b.customerExpectedPrice)
                    : null,
                marketPrice: wantsFinance ? toNum(b.marketPrice) : null,
                chassisNo: wantsFinance ? b.chassisNo || null : null,
                companyShare: wantsFinance ? toNum(b.companyShare) : null,
                dealerShares: wantsFinance ? toNum(b.dealerShares) : null,
                rcNo: wantsFinance ? b.rcNo || null : null,
                insurance: wantsFinance ? toNum(b.insurance) : null,
                vehicleNo: wantsFinance ? b.vehicleNo || null : null,
                // Finance sirf purchaseType = Finance par
                financeDoneBy: isFinance ? b.financeDoneBy || null : null,
                financeAmount: isFinance ? toNum(b.financeAmount) : null,
                emi: isFinance ? toNum(b.emi) : null,
                tenureMonths: isFinance ? toInt(b.tenureMonths) : null,
                processingCharge: isFinance ? toNum(b.processingCharge) : null,
                loanROI: isFinance ? toNum(b.loanROI) : null,
                marginMoney: isFinance ? toNum(b.marginMoney) : null,
                // Review summary
                expectedPurchaseDate: toDate(b.expectedPurchaseDate),
                expectedDeliveryDate: toDate(b.expectedDeliveryDate),
                expectedDeliveryTime: b.expectedDeliveryTime || null,
                purchaseType: b.purchaseType || null,
                professionId: toInt(b.profession),
                enquiryTypeId: toInt(b.enquiryType),
                enquirySourceId: toInt(b.enquirySource),
                enquiryStatusId: toInt(b.enquiryStatus),
                bookingDate: toDate(b.bookingDate),
                customerType: b.customerType || null,
                followUpDate: toDate(b.followUpDate),
                dmsEnquiryNo: b.dmsEnquiryNo || null,
                dmsEnquiryDate: toDate(b.dmsEnquiryDate),
                otherModel: b.otherModel || null,
                competitorTestRide: b.competitorTestRide || null,
                salesManagerRemarks: b.salesManagerRemarks || null,
                dealerRemarks: b.dealerRemarks || null,
                // Advance payment
                advancePayment: !!b.advancePayment,
                listOfBooking: toNum(b.listOfBooking),
                paymentMode: b.paymentMode || null,
                bankMode: b.bankMode || null,
                narration: b.narration || null,
                chequeNo: b.chequeNo || null,
                chequeDate: toDate(b.chequeDate),
                chequeClearDate: toDate(b.chequeClearDate),
                companyId,
                financialYearId,
                branchId: null,
                teamLeadId: toInt(b.teamLeadId),
                createdType: "FRANCHISE",
                createdBy: franchise?.name || null,
                franchiseId,
            },
        });
        // ─── Advance payment -> Cash / Bank receipt (franchise-scoped) ───
        const amount = Number(b.listOfBooking);
        const selectAccount = toInt(b.selectAccount);
        if (b.advancePayment && amount > 0 && selectAccount) {
            // Customer is mandatory for a receipt (oppAccountId is non-null in schema)
            if (!customerId) {
                return sendError(res, 400, "Customer is required for advance payment receipt");
            }
            // Account must belong to franchise
            const account = await prisma.account.findFirst({
                where: { id: selectAccount, franchiseId },
                select: { id: true },
            });
            if (!account) {
                return sendError(res, 400, "Invalid account for this franchise");
            }
            // Now customerId is guaranteed non-null
            const oppAccountId = customerId;
            if (b.paymentMode === "CASH") {
                await prisma.cashReceipt.create({
                    data: {
                        voucherNo: await generateFranchiseCashReceiptVoucher(franchiseId, companyId, financialYearId),
                        date: new Date(),
                        companyId,
                        financialYearId,
                        cashAccountId: selectAccount,
                        oppAccountId, // ✅ number
                        implementLeadId: lead.id,
                        amount,
                        narration: b.narration,
                        type: "ILCR",
                        createdById: null,
                        createdType: "FRANCHISE",
                        createdBy: franchise?.name || null,
                        franchiseId,
                    },
                });
                await prisma.account.update({
                    where: { id: selectAccount },
                    data: { closingBalance: { increment: amount } },
                });
            }
            if (b.paymentMode === "BANK") {
                await prisma.bankReceipt.create({
                    data: {
                        voucherNo: await generateFranchiseBankReceiptVoucher(franchiseId, companyId, financialYearId),
                        date: new Date(),
                        companyId,
                        financialYearId,
                        bankAccountId: selectAccount,
                        oppAccountId, // ✅ number
                        implementLeadId: lead.id,
                        amount,
                        paymentType: b.bankMode || "UPI",
                        chequeNo: b.chequeNo || null,
                        chequeDate: toDate(b.chequeDate),
                        chequeClearDate: toDate(b.chequeClearDate),
                        narration: b.narration,
                        type: "LBR",
                        createdById: null,
                        createdType: "FRANCHISE",
                        createdBy: franchise?.name || null,
                        franchiseId,
                    },
                });
                await prisma.account.update({
                    where: { id: selectAccount },
                    data: { closingBalance: { increment: amount } },
                });
            }
        }
        return res.status(201).json({ success: true, data: lead });
    }
    catch (error) {
        console.error("CREATE IMPLEMENT LEAD ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create implement lead",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
};
// ─── LIST ───────────────────────────────────────────────
export const getImplementLeads = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const leads = await prisma.implementLead.findMany({
            where: { franchiseId },
            include: {
                customer: true,
                executive: true,
                teamLead: false,
                profession: true,
                enquiryTypeMaster: true,
                enquirySourceMaster: true,
                enquiryStatus: true,
                implementCategory: true,
                implementBrand: true,
                implementModel: true,
                implementVariant: true,
                implementColour: true,
            },
            orderBy: { createdAt: "desc" },
        });
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const data = await Promise.all(leads.map(async (lead) => {
            let leadTemperature = "Cold";
            let leadColor = "sky";
            if (lead.expectedPurchaseDate) {
                const expected = new Date(lead.expectedPurchaseDate);
                expected.setHours(0, 0, 0, 0);
                const diffDays = Math.ceil((expected.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                if (diffDays <= 7) {
                    leadTemperature = "Hot";
                    leadColor = "red";
                }
                else if (diffDays <= 15) {
                    leadTemperature = "Warm";
                    leadColor = "orange";
                }
            }
            const [cash, bank] = await Promise.all([
                prisma.cashReceipt.aggregate({
                    where: { implementLeadId: lead.id, franchiseId },
                    _sum: { amount: true },
                }),
                prisma.bankReceipt.aggregate({
                    where: { implementLeadId: lead.id, franchiseId },
                    _sum: { amount: true },
                }),
            ]);
            const totalReceived = Number(cash._sum.amount || 0) + Number(bank._sum.amount || 0);
            const quotationAmount = Number(lead.quotationGrandTotal || 0);
            const isBooked = quotationAmount > 0 && totalReceived >= quotationAmount;
            return {
                ...lead,
                leadTemperature,
                leadColor,
                totalReceived,
                quotationAmount,
                leadStatus: isBooked ? "Booked" : leadTemperature,
            };
        }));
        return res.json({ success: true, data });
    }
    catch (error) {
        console.error("GET IMPLEMENT LEADS ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch implement leads" });
    }
};
// ─── GET BY ID ──────────────────────────────────────────
export const getImplementLeadById = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid lead ID");
        const lead = await prisma.implementLead.findFirst({
            where: { id, franchiseId },
            include: {
                customer: true,
                executive: true,
                implementCategory: true,
                implementBrand: true,
                implementModel: true,
                implementVariant: true,
                implementColour: true,
            },
        });
        if (!lead) {
            return sendError(res, 404, "Implement lead not found");
        }
        return res.json({ success: true, data: lead });
    }
    catch (error) {
        console.error("GET IMPLEMENT LEAD BY ID ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch implement lead" });
    }
};
// ─── DELETE ─────────────────────────────────────────────
export const deleteImplementLead = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid lead ID");
        // Ensure lead belongs to franchise
        const lead = await prisma.implementLead.findFirst({
            where: { id, franchiseId },
            select: { id: true },
        });
        if (!lead) {
            return sendError(res, 404, "Implement lead not found");
        }
        const [cash, bank] = await Promise.all([
            prisma.cashReceipt.count({ where: { implementLeadId: id, franchiseId } }),
            prisma.bankReceipt.count({ where: { implementLeadId: id, franchiseId } }),
        ]);
        if (cash + bank > 0) {
            return sendError(res, 400, "Cannot delete: payment receipts exist for this lead");
        }
        await prisma.implementLead.delete({ where: { id } });
        return res.json({ success: true, message: "Implement lead deleted" });
    }
    catch (error) {
        console.error("DELETE IMPLEMENT LEAD ERROR:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to delete implement lead" });
    }
};
// ─── UPDATE QUOTATION (R1, R2, ...) ─────────────────────
export const updateImplementQuotation = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const franchise = getFranchise(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid lead ID");
        const categoryId = toInt(req.body.implementCategoryId ?? req.body.categoryId);
        const brandId = toInt(req.body.implementBrandId ?? req.body.brandId);
        const modelId = toInt(req.body.implementModelId ?? req.body.modelId);
        const variantId = toInt(req.body.implementVariantId ?? req.body.variantId);
        const colourId = toInt(req.body.implementColourId ?? req.body.colourId);
        if (!categoryId || !brandId || !modelId || !variantId || !colourId) {
            return sendError(res, 400, "Category, brand, model, variant and colour are required");
        }
        const existing = await prisma.implementLead.findFirst({
            where: { id, franchiseId },
            select: {
                id: true,
                quotationNo: true,
                quotationRevision: true,
                branchId: true,
                teamLeadId: true,
            },
        });
        if (!existing) {
            return sendError(res, 404, "Implement lead not found");
        }
        // Selected variant: franchise ownership + hierarchy check + saved pricing
        const variant = await prisma.implementVariant.findFirst({
            where: { id: variantId, franchiseId },
            select: {
                categoryId: true,
                brandId: true,
                modelId: true,
                variantName: true,
                salesPrice: true,
                rtoTaxPercent: true,
                rtoCharge: true,
                category: { select: { categoryName: true } },
                brand: { select: { brandName: true } },
                model: { select: { modelName: true } },
            },
        });
        if (!variant ||
            variant.categoryId !== categoryId ||
            variant.brandId !== brandId ||
            variant.modelId !== modelId) {
            return sendError(res, 400, "Selected variant does not match category, brand and model");
        }
        const colour = await prisma.implementColour.findFirst({
            where: { id: colourId, franchiseId },
            select: { variantId: true, colourName: true },
        });
        if (!colour || colour.variantId !== variantId) {
            return sendError(res, 400, "Selected colour does not belong to this variant");
        }
        const quotationGrandTotal = Number(variant.salesPrice) || 0;
        const rtoSelected = variant.rtoTaxPercent !== null && variant.rtoTaxPercent !== undefined;
        const nextRevision = (existing.quotationRevision || 0) + 1;
        const result = await prisma.$transaction(async (tx) => {
            const updatedLead = await tx.implementLead.update({
                where: { id },
                data: {
                    implementCategoryId: categoryId,
                    implementBrandId: brandId,
                    implementModelId: modelId,
                    implementVariantId: variantId,
                    implementColourId: colourId,
                    quotationGrandTotal,
                    quotationRevision: nextRevision,
                },
                include: {
                    customer: true,
                    implementCategory: true,
                    implementBrand: true,
                    implementModel: true,
                    implementVariant: true,
                    implementColour: true,
                },
            });
            const history = await tx.implementQuotationHistory.create({
                data: {
                    leadId: id,
                    quotationNo: existing.quotationNo || "",
                    revisionNo: nextRevision,
                    categoryName: variant.category?.categoryName ?? null,
                    brandName: variant.brand?.brandName ?? null,
                    modelName: variant.model?.modelName ?? null,
                    variantName: variant.variantName,
                    colourName: colour.colourName,
                    variantId,
                    colourId,
                    rtoAmount: rtoSelected ? Number(variant.rtoCharge) || 0 : null,
                    grandTotal: quotationGrandTotal,
                    updatedBy: franchise?.name || "Franchise",
                    createdById: null,
                    createdType: "FRANCHISE",
                    branchId: existing.branchId,
                    teamLeadId: existing.teamLeadId ?? null,
                },
            });
            return { updatedLead, history };
        });
        return res.status(200).json({
            success: true,
            message: `Quotation updated successfully to R${nextRevision}`,
            quotationDisplayNo: `${existing.quotationNo}/R${nextRevision}`,
            data: result.updatedLead,
            history: result.history,
        });
    }
    catch (error) {
        console.error("UPDATE IMPLEMENT QUOTATION ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update implement quotation",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
};
// ─── QUOTATION HISTORY LIST ─────────────────────────────
export const getImplementQuotationHistoryList = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const leads = await prisma.implementLead.findMany({
            where: { franchiseId, quotationRevision: { gt: 0 } },
            select: {
                id: true,
                quotationNo: true,
                quotationRevision: true,
                updatedAt: true,
                customer: { select: { accountName: true, mobile: true } },
                _count: { select: { quotationHistories: true } },
            },
            orderBy: { updatedAt: "desc" },
        });
        const data = leads.map((lead) => ({
            id: lead.id,
            customerName: lead.customer?.accountName || "-",
            mobile: lead.customer?.mobile || "-",
            quotationNo: lead.quotationNo || "-",
            revisionCount: lead._count.quotationHistories,
            updatedAt: lead.updatedAt,
        }));
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.error("GET IMPLEMENT QUOTATION HISTORY LIST ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch quotation history",
        });
    }
};
// ─── QUOTATION HISTORY BY LEAD ID ───────────────────────
export const getImplementQuotationHistoryByLeadId = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const leadId = parseId(req.params.id);
        if (!leadId)
            return sendError(res, 400, "Invalid lead ID");
        const lead = await prisma.implementLead.findFirst({
            where: { id: leadId, franchiseId },
            select: {
                id: true,
                quotationNo: true,
                quotationRevision: true,
                createdAt: true,
                createdBy: true,
                customer: {
                    select: { accountName: true, mobile: true, city: true },
                },
                quotationHistories: {
                    orderBy: { revisionNo: "asc" },
                },
            },
        });
        if (!lead) {
            return sendError(res, 404, "Lead not found");
        }
        const history = [
            {
                id: `original-${lead.id}`,
                leadId: lead.id,
                revisionNo: 0,
                revisionName: "Original Quotation",
                quotationNo: lead.quotationNo || "-",
                categoryName: "-",
                brandName: "-",
                modelName: "-",
                variantName: "-",
                colourName: "-",
                totalAmount: null,
                createdBy: lead.createdBy || "-",
                createdAt: lead.createdAt,
                isOriginal: true,
            },
            ...lead.quotationHistories.map((item) => ({
                id: item.id,
                leadId: lead.id,
                revisionNo: item.revisionNo,
                revisionName: `Revision ${item.revisionNo}`,
                quotationNo: lead.quotationNo
                    ? `${lead.quotationNo}-R${item.revisionNo}`
                    : "-",
                categoryName: item.categoryName || "-",
                brandName: item.brandName || "-",
                modelName: item.modelName || "-",
                variantName: item.variantName || "-",
                colourName: item.colourName || "-",
                totalAmount: Number(item.grandTotal) || 0,
                createdBy: item.updatedBy || "-",
                createdAt: item.createdAt,
                isOriginal: false,
            })),
        ];
        return res.status(200).json({
            success: true,
            customer: {
                customerName: lead.customer?.accountName || "-",
                mobile: lead.customer?.mobile || "-",
                city: lead.customer?.city || "-",
            },
            data: history,
        });
    }
    catch (error) {
        console.error("GET IMPLEMENT QUOTATION HISTORY ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch quotation history details",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
};
// ─── LEAD PAYMENTS ──────────────────────────────────────
export const getImplementLeadPayments = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const leadId = parseId(req.params.id);
        if (!leadId)
            return sendError(res, 400, "Invalid lead ID");
        const lead = await prisma.implementLead.findFirst({
            where: { id: leadId, franchiseId },
            select: { id: true, quotationGrandTotal: true },
        });
        if (!lead) {
            return sendError(res, 404, "Lead not found");
        }
        const [cashReceipts, bankReceipts] = await Promise.all([
            prisma.cashReceipt.findMany({
                where: { implementLeadId: leadId, franchiseId },
                select: {
                    id: true,
                    voucherNo: true,
                    date: true,
                    amount: true,
                    narration: true,
                    createdBy: true,
                    createdType: true,
                },
            }),
            prisma.bankReceipt.findMany({
                where: { implementLeadId: leadId, franchiseId },
                select: {
                    id: true,
                    voucherNo: true,
                    date: true,
                    amount: true,
                    paymentType: true,
                    chequeNo: true,
                    narration: true,
                    createdBy: true,
                    createdType: true,
                },
            }),
        ]);
        let combined = [
            ...cashReceipts.map((r) => ({
                id: `cash-${r.id}`,
                voucherNo: r.voucherNo,
                createdAt: r.date,
                paidAmount: Number(r.amount) || 0,
                paymentMode: "Cash",
                narration: r.narration || "",
                createdBy: r.createdBy || "-",
                createdType: r.createdType || "-",
            })),
            ...bankReceipts.map((r) => ({
                id: `bank-${r.id}`,
                voucherNo: r.voucherNo,
                createdAt: r.date,
                paidAmount: Number(r.amount) || 0,
                paymentMode: r.paymentType || "Bank Transfer",
                narration: r.narration || "",
                createdBy: r.createdBy || "-",
                createdType: r.createdType || "-",
            })),
        ];
        combined = combined.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        const invoiceAmount = Number(lead.quotationGrandTotal) || 0;
        let runningPaid = 0;
        const withPending = combined.map((p) => {
            runningPaid += p.paidAmount;
            return {
                ...p,
                pendingAmount: Math.max(invoiceAmount - runningPaid, 0),
            };
        });
        const payments = [...withPending].reverse();
        return res.status(200).json({
            success: true,
            data: {
                leadId,
                invoiceAmount,
                totalPaid: runningPaid,
                pendingAmount: Math.max(invoiceAmount - runningPaid, 0),
                payments,
            },
        });
    }
    catch (error) {
        console.error("GET IMPLEMENT LEAD PAYMENTS ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch lead payments",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
};
//# sourceMappingURL=implementLead.js.map