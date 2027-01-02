import prisma from "../../lib/prisma.js";
import { generateFranchiseCashPaymentVoucher } from "../../utils/generateFranchiseCashPaymentVoucher.js";
import { getFranchiseId, sendError, parseId } from "./utils.js";
import fs from "fs";
import path from "path";
const getProofPath = (file) => file ? `/uploads/${file.filename}` : null;
const removeProofFile = (filePath) => {
    if (!filePath)
        return;
    const fullPath = path.join(process.cwd(), filePath.replace(/^\//, ""));
    fs.unlink(fullPath, () => { });
};
const PURCHASE_TYPE_CONFIG = {
    battery: { type: "BPCP", field: "batteryPurchaseId" },
    tyre: { type: "TYCP", field: "tyrePurchaseId" },
    implement: { type: "IPCP", field: "implementPurchaseId" },
    irrigation: { type: "IRCP", field: "irrigationPurchaseId" },
};
const getPurchasePending = async (purchaseType, id, franchiseId) => {
    const include = { cashPayments: true, bankPayments: true };
    let purchase = null;
    switch (purchaseType) {
        case "battery":
            purchase = await prisma.batteryPurchase.findFirst({
                where: { id, franchiseId },
                include,
            });
            break;
        case "tyre":
            purchase = await prisma.tyrePurchase.findFirst({
                where: { id, franchiseId },
                include,
            });
            break;
        case "implement":
            purchase = await prisma.implementPurchase.findFirst({
                where: { id, franchiseId },
                include,
            });
            break;
        case "irrigation":
            purchase = await prisma.irrigationPurchase.findFirst({
                where: { id, franchiseId },
                include,
            });
            break;
    }
    if (!purchase)
        return null;
    const paid = purchase.cashPayments.reduce((s, i) => s + Number(i.amount || 0), 0) +
        purchase.bankPayments.reduce((s, i) => s + Number(i.amount || 0), 0);
    return Math.max(Number(purchase.grandTotal || 0) - paid, 0);
};
const getCreatorInfo = (franchise) => ({
    name: franchise?.name || "Franchise",
});
export const getCashPayments = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const payments = await prisma.cashPayment.findMany({
            where: { franchiseId },
            orderBy: { id: "desc" },
            include: {
                cashAccount: { select: { id: true, accountName: true, mobile: true } },
                oppAccount: { select: { id: true, accountName: true, mobile: true } },
                batteryPurchase: { select: { id: true, billNo: true } },
                tyrePurchase: { select: { id: true, billNo: true } },
                implementPurchase: { select: { id: true, billNo: true } },
                irrigationPurchase: { select: { id: true, billNo: true } },
            },
        });
        res.json(payments);
    }
    catch (error) {
        console.error(error);
        sendError(res, 500, "Failed to fetch cash payments");
    }
};
export const getCashPaymentById = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const payment = await prisma.cashPayment.findFirst({
            where: { id, franchiseId },
            include: {
                cashAccount: true,
                oppAccount: true,
                batteryPurchase: true,
                tyrePurchase: true,
                implementPurchase: true,
                irrigationPurchase: true,
            },
        });
        if (!payment)
            return sendError(res, 404, "Cash Payment not found");
        res.json(payment);
    }
    catch (error) {
        console.error(error);
        sendError(res, 500, "Something went wrong");
    }
};
export const createCashPayment = async (req, res) => {
    const paymentProof = getProofPath(req.file);
    try {
        const franchiseId = getFranchiseId(req);
        const { companyId, financialYearId, date, cashAccountId, oppAccountId, purchaseType, purchaseId, leadId, amount, narration, } = req.body;
        if (!financialYearId) {
            removeProofFile(paymentProof);
            return sendError(res, 400, "Financial Year is required");
        }
        const paymentAmount = Number(amount || 0);
        if (paymentAmount <= 0) {
            removeProofFile(paymentProof);
            return sendError(res, 400, "Amount must be greater than zero");
        }
        if (Number(cashAccountId) === Number(oppAccountId)) {
            removeProofFile(paymentProof);
            return sendError(res, 400, "Cash Account and Opp. Account cannot be the same");
        }
        const purchaseLinks = {
            batteryPurchaseId: null,
            tyrePurchaseId: null,
            implementPurchaseId: null,
            irrigationPurchaseId: null,
        };
        let paymentType = "CP";
        if (purchaseId) {
            const config = PURCHASE_TYPE_CONFIG[purchaseType];
            if (!config) {
                removeProofFile(paymentProof);
                return sendError(res, 400, "Invalid purchase type");
            }
            const pending = await getPurchasePending(purchaseType, Number(purchaseId), franchiseId);
            if (pending === null) {
                removeProofFile(paymentProof);
                return sendError(res, 404, "Purchase bill not found");
            }
            if (paymentAmount > pending) {
                removeProofFile(paymentProof);
                return sendError(res, 400, `Amount cannot exceed pending amount ₹${pending.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`);
            }
            const bill = await prisma[`${purchaseType}Purchase`].findFirst({
                where: { id: Number(purchaseId), franchiseId },
                select: { accountId: true, terms: true },
            });
            if (bill?.accountId !== Number(oppAccountId) ||
                bill?.terms?.toLowerCase() !== "credit") {
                removeProofFile(paymentProof);
                return sendError(res, 400, "This is not a credit bill of the selected party");
            }
            paymentType = config.type;
            purchaseLinks[config.field] = Number(purchaseId);
        }
        const cashAccount = await prisma.account.findFirst({
            where: { id: Number(cashAccountId), franchiseId },
            select: {
                id: true,
                accountName: true,
                closingBalance: true,
                drCr: true,
            },
        });
        if (!cashAccount) {
            removeProofFile(paymentProof);
            return sendError(res, 404, "Selected cash account was not found");
        }
        const availableBalance = cashAccount.drCr === "Dr" ? Number(cashAccount.closingBalance || 0) : 0;
        if (availableBalance < paymentAmount) {
            removeProofFile(paymentProof);
            return sendError(res, 400, `Insufficient balance in ${cashAccount.accountName}. Available: ₹${availableBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`);
        }
        // Opp account must belong to franchise
        const oppAccount = await prisma.account.findFirst({
            where: { id: Number(oppAccountId), franchiseId },
            select: { id: true },
        });
        if (!oppAccount) {
            removeProofFile(paymentProof);
            return sendError(res, 404, "Selected opposite account not found");
        }
        const voucherNo = await generateFranchiseCashPaymentVoucher(Number(companyId), Number(financialYearId), franchiseId);
        const { name } = getCreatorInfo(req.franchise);
        const payment = await prisma.$transaction(async (tx) => {
            const created = await tx.cashPayment.create({
                data: {
                    companyId: Number(companyId),
                    financialYearId: Number(financialYearId),
                    voucherNo,
                    date: new Date(date),
                    type: paymentType,
                    cashAccountId: Number(cashAccountId),
                    oppAccountId: Number(oppAccountId),
                    ...purchaseLinks,
                    leadId: leadId ? Number(leadId) : null,
                    amount: paymentAmount,
                    narration,
                    paymentProof,
                    createdById: null,
                    createdBy: name,
                    createdType: "FRANCHISE",
                    franchiseId,
                },
            });
            await tx.account.update({
                where: { id: Number(cashAccountId) },
                data: { closingBalance: { decrement: paymentAmount } },
            });
            // 👇 yahan se naya code (purane increment wale update ki jagah)
            const opp = await tx.account.findUniqueOrThrow({
                where: { id: Number(oppAccountId) },
                select: { closingBalance: true, drCr: true },
            });
            // Dr = plus, Cr = minus
            const balance = (opp.drCr === "Cr" ? -1 : 1) * Number(opp.closingBalance || 0) +
                paymentAmount;
            await tx.account.update({
                where: { id: Number(oppAccountId) },
                data: {
                    closingBalance: Math.abs(balance),
                    drCr: balance < 0 ? "Cr" : "Dr",
                },
            });
            return created;
        });
        res.status(201).json(payment);
    }
    catch (error) {
        console.error(error);
        removeProofFile(paymentProof);
        sendError(res, 500, "Unable to create cash payment");
    }
};
export const updateCashPayment = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.cashPayment.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Cash Payment not found");
        const { date, type, cashAccountId, oppAccountId, batteryPurchaseId, tyrePurchaseId, implementPurchaseId, leadId, amount, narration, } = req.body;
        const payment = await prisma.cashPayment.update({
            where: { id },
            data: {
                date: new Date(date),
                type,
                cashAccountId: Number(cashAccountId),
                oppAccountId: Number(oppAccountId),
                batteryPurchaseId: batteryPurchaseId ? Number(batteryPurchaseId) : null,
                tyrePurchaseId: tyrePurchaseId ? Number(tyrePurchaseId) : null,
                implementPurchaseId: implementPurchaseId
                    ? Number(implementPurchaseId)
                    : null,
                leadId: leadId ? Number(leadId) : null,
                amount: Number(amount),
                narration,
            },
        });
        res.json(payment);
    }
    catch (error) {
        console.error(error);
        sendError(res, 500, "Unable to update cash payment");
    }
};
export const deleteCashPayment = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.cashPayment.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Cash Payment not found");
        await prisma.cashPayment.delete({ where: { id } });
        res.json({ message: "Cash Payment deleted successfully" });
    }
    catch (error) {
        console.error(error);
        sendError(res, 500, "Unable to delete cash payment");
    }
};
export const getCashPaymentVoucher = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const { companyId, financialYearId } = req.query;
        if (!companyId || !financialYearId)
            return sendError(res, 400, "Company ID and Financial Year ID are required");
        const voucherNo = await generateFranchiseCashPaymentVoucher(Number(companyId), Number(financialYearId), franchiseId);
        res.status(200).json({ success: true, voucherNo });
    }
    catch (error) {
        console.error(error);
        sendError(res, 500, "Failed to generate voucher no");
    }
};
//# sourceMappingURL=cashPayment.js.map