import prisma from "../lib/prisma.js";
import { generateCashReceiptVoucher } from "../utils/generateCashReceiptVoucher.js";
import { generateBankReceiptVoucher } from "../utils/generateBankReceiptVoucher.js";
import { generateImplementQuotationNo } from "../utils/generateImplementQuotationNo.js";
// ─── helpers ────────────────────────────────────────────
const toDate = (v) => (v ? new Date(v) : null);
const toNum = (v) => v === "" || v === null || v === undefined || Number.isNaN(Number(v))
    ? null
    : Number(v);
const toInt = (v) => {
    const n = toNum(v);
    return n === null ? null : Math.trunc(n);
};
// ─── CREATE ─────────────────────────────────────────────
export const createImplementLead = async (req, res) => {
    try {
        const user = req.user;
        const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
        const b = req.body;
        // Logged-in employee (team lead resolve karne ke liye)
        let employee = null;
        if (user?.id) {
            employee = await prisma.employee.findUnique({
                where: { id: Number(user.id) },
                select: { id: true, teamLeadId: true },
            });
        }
        let teamLeadId = null;
        if (role === "TEAM_LEAD") {
            teamLeadId = employee?.id ?? null;
        }
        if (role === "SALES_EXECUTIVE") {
            teamLeadId = employee?.teamLeadId ? Number(employee.teamLeadId) : null;
            if (!teamLeadId) {
                return res.status(400).json({
                    success: false,
                    message: "Team Lead is not assigned to this Sales Executive",
                });
            }
        }
        if (role === "BRANCH" && !user?.branchId) {
            return res.status(400).json({
                success: false,
                message: "Branch ID missing from token — cannot create lead",
            });
        }
        const companyId = Number(b.companyId);
        const financialYearId = Number(b.financialYearId);
        // Initial quotation total: Implement master ki salesPrice + tax
        // Initial quotation total: variant ka salesPrice (RTO select hua ho tabhi included)
        let quotationGrandTotal = 0;
        if (b.implementVariantId) {
            const variant = await prisma.implementVariant.findUnique({
                where: { id: Number(b.implementVariantId) },
                select: { salesPrice: true },
            });
            quotationGrandTotal = Number(variant?.salesPrice) || 0;
        }
        const wantsFinance = !!b.wantsFinance;
        const isFinance = b.purchaseType === "Finance";
        const quotationNo = await generateImplementQuotationNo();
        const lead = await prisma.implementLead.create({
            data: {
                quotationNo,
                quotationGrandTotal,
                implementCategoryId: toInt(b.implementCategoryId),
                implementBrandId: toInt(b.implementBrandId),
                implementModelId: toInt(b.implementModelId),
                implementVariantId: toInt(b.implementVariantId),
                implementColourId: toInt(b.implementColourId),
                customerId: toInt(b.customerId),
                accountId: toInt(b.customerId),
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
                branchId: user?.branchId ? Number(user.branchId) : null,
                teamLeadId,
                createdType: role,
                createdBy: b.createdBy || user?.employeeName || user?.name,
            },
        });
        // ─── Advance payment -> Cash / Bank receipt ───
        const amount = Number(b.listOfBooking);
        if (b.advancePayment && amount > 0 && b.selectAccount) {
            if (b.paymentMode === "CASH") {
                await prisma.cashReceipt.create({
                    data: {
                        voucherNo: await generateCashReceiptVoucher(companyId, financialYearId),
                        date: new Date(),
                        companyId,
                        financialYearId,
                        cashAccountId: Number(b.selectAccount),
                        oppAccountId: Number(b.customerId),
                        implementLeadId: lead.id,
                        amount,
                        narration: b.narration,
                        type: "ILCR",
                        createdType: user?.role,
                        createdBy: user?.name,
                    },
                });
                await prisma.account.update({
                    where: { id: Number(b.selectAccount) },
                    data: { closingBalance: { increment: amount } },
                });
            }
            if (b.paymentMode === "BANK") {
                await prisma.bankReceipt.create({
                    data: {
                        voucherNo: await generateBankReceiptVoucher(companyId, financialYearId),
                        date: new Date(),
                        companyId,
                        financialYearId,
                        bankAccountId: Number(b.selectAccount),
                        oppAccountId: Number(b.customerId),
                        implementLeadId: lead.id,
                        amount,
                        paymentType: b.bankMode || "UPI",
                        chequeNo: b.chequeNo || null,
                        chequeDate: toDate(b.chequeDate),
                        chequeClearDate: toDate(b.chequeClearDate),
                        narration: b.narration,
                        type: "ILBR",
                        createdType: user?.role,
                        createdBy: user?.name,
                    },
                });
                await prisma.account.update({
                    where: { id: Number(b.selectAccount) },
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
        const user = req.user;
        const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
        const whereClause = {};
        if (role === "BRANCH")
            whereClause.branchId = Number(user.branchId);
        else if (role === "SALES_EXECUTIVE")
            whereClause.executiveId = Number(user.id);
        else if (role === "TEAM_LEAD")
            whereClause.teamLeadId = Number(user.id);
        // Admin: no filter
        const leads = await prisma.implementLead.findMany({
            where: whereClause,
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
                    where: { implementLeadId: lead.id },
                    _sum: { amount: true },
                }),
                prisma.bankReceipt.aggregate({
                    where: { implementLeadId: lead.id },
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
        const id = Number(req.params.id);
        const user = req.user;
        const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
        const where = { id };
        if (role === "BRANCH")
            where.branchId = Number(user.branchId);
        else if (role === "SALES_EXECUTIVE")
            where.executiveId = Number(user.id);
        else if (role === "TEAM_LEAD")
            where.teamLeadId = Number(user.id);
        const lead = await prisma.implementLead.findFirst({
            where,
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
            return res
                .status(404)
                .json({ success: false, message: "Implement lead not found" });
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
        const id = Number(req.params.id);
        const [cash, bank] = await Promise.all([
            prisma.cashReceipt.count({ where: { implementLeadId: id } }),
            prisma.bankReceipt.count({ where: { implementLeadId: id } }),
        ]);
        if (cash + bank > 0) {
            return res.status(400).json({
                success: false,
                message: "Cannot delete: payment receipts exist for this lead",
            });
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
// ─── UPDATE QUOTATION ───────────────────────────────────
// ─── UPDATE QUOTATION (R1, R2, ...) ─────────────────────
export const updateImplementQuotation = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const user = req.user;
        const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
        const categoryId = toInt(req.body.implementCategoryId ?? req.body.categoryId);
        const brandId = toInt(req.body.implementBrandId ?? req.body.brandId);
        const modelId = toInt(req.body.implementModelId ?? req.body.modelId);
        const variantId = toInt(req.body.implementVariantId ?? req.body.variantId);
        const colourId = toInt(req.body.implementColourId ?? req.body.colourId);
        if (!id || !categoryId || !brandId || !modelId || !variantId || !colourId) {
            return res.status(400).json({
                success: false,
                message: "Category, brand, model, variant and colour are required",
            });
        }
        // Role ke hisaab se lead access
        const where = { id };
        if (role === "BRANCH")
            where.branchId = Number(user.branchId);
        else if (role === "SALES_EXECUTIVE")
            where.executiveId = Number(user.id);
        else if (role === "TEAM_LEAD")
            where.teamLeadId = Number(user.id);
        const existing = await prisma.implementLead.findFirst({
            where,
            select: {
                id: true,
                quotationNo: true,
                quotationRevision: true,
                branchId: true,
                teamLeadId: true,
            },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Implement lead not found" });
        }
        // Selected variant: hierarchy check + saved pricing
        const variant = await prisma.implementVariant.findUnique({
            where: { id: variantId },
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
            return res.status(400).json({
                success: false,
                message: "Selected variant does not match category, brand and model",
            });
        }
        const colour = await prisma.implementColour.findUnique({
            where: { id: colourId },
            select: { variantId: true, colourName: true },
        });
        if (!colour || colour.variantId !== variantId) {
            return res.status(400).json({
                success: false,
                message: "Selected colour does not belong to this variant",
            });
        }
        // Variant ka saved salesPrice (RTO select hua ho to included), koi recalculation nahi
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
                    updatedBy: req.body.createdBy || user?.employeeName || user?.name || "Admin",
                    createdById: user?.id ? Number(user.id) : null,
                    createdType: role,
                    branchId: user?.branchId ? Number(user.branchId) : existing.branchId,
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
// ─── QUOTATION HISTORY LIST (sirf wo leads jinme revision hua) ───
export const getImplementQuotationHistoryList = async (req, res) => {
    try {
        const user = req.user;
        const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
        const where = { quotationRevision: { gt: 0 } };
        if (role === "BRANCH")
            where.branchId = Number(user.branchId);
        else if (role === "TEAM_LEAD")
            where.teamLeadId = Number(user.id);
        else if (role === "SALES_EXECUTIVE")
            where.executiveId = Number(user.id);
        // Admin: no filter
        const leads = await prisma.implementLead.findMany({
            where,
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
// ─── QUOTATION HISTORY BY LEAD ID (R0, R1, R2 ...) ───
export const getImplementQuotationHistoryByLeadId = async (req, res) => {
    try {
        const leadId = Number(req.params.id);
        if (!leadId || Number.isNaN(leadId)) {
            return res
                .status(400)
                .json({ success: false, message: "Invalid lead ID" });
        }
        const user = req.user;
        const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
        const where = { id: leadId };
        if (role === "BRANCH")
            where.branchId = Number(user.branchId);
        else if (role === "TEAM_LEAD")
            where.teamLeadId = Number(user.id);
        else if (role === "SALES_EXECUTIVE")
            where.executiveId = Number(user.id);
        const lead = await prisma.implementLead.findFirst({
            where,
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
            return res
                .status(404)
                .json({ success: false, message: "Lead not found" });
        }
        const history = [
            // Original quotation: lead ke selections revision ke saath badalte rehte hain,
            // isliye original ke naam/amount save nahi hain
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
            // Revisions: save kiye hue snapshot, koi recalculation nahi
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
// ─── LEAD PAYMENTS (cash + bank receipts) ───
export const getImplementLeadPayments = async (req, res) => {
    try {
        const leadId = Number(req.params.id);
        if (!leadId || Number.isNaN(leadId)) {
            return res.status(400).json({ success: false, message: "Invalid lead ID" });
        }
        const user = req.user;
        const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
        // Role ke hisaab se lead access
        const where = { id: leadId };
        if (role === "BRANCH")
            where.branchId = Number(user.branchId);
        else if (role === "TEAM_LEAD")
            where.teamLeadId = Number(user.id);
        else if (role === "SALES_EXECUTIVE")
            where.executiveId = Number(user.id);
        const lead = await prisma.implementLead.findFirst({
            where,
            select: { id: true, quotationGrandTotal: true },
        });
        if (!lead) {
            return res.status(404).json({ success: false, message: "Lead not found" });
        }
        const [cashReceipts, bankReceipts] = await Promise.all([
            prisma.cashReceipt.findMany({
                where: { implementLeadId: leadId },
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
                where: { implementLeadId: leadId },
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
        // Oldest first, taaki running pending sahi nikle
        combined = combined.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        // Implement me order module nahi hai, to invoice = lead ka saved quotation total
        const invoiceAmount = Number(lead.quotationGrandTotal) || 0;
        let runningPaid = 0;
        const withPending = combined.map((p) => {
            runningPaid += p.paidAmount;
            return { ...p, pendingAmount: Math.max(invoiceAmount - runningPaid, 0) };
        });
        // Newest pehle (drawer me latest upar dikhta hai)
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
//# sourceMappingURL=implementLeadController.js.map