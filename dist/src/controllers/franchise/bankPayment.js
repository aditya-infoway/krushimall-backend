import prisma from "../../lib/prisma.js";
import { generateFranchiseBankPaymentVoucher } from "../../utils/generateFranchiseBankPaymentVoucher.js";
import { getFranchiseId, sendError, parseId } from "./utils.js";
import ExcelJS from "exceljs";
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
    battery: { type: "BPBP", field: "batteryPurchaseId" },
    tyre: { type: "TYBP", field: "tyrePurchaseId" },
    implement: { type: "IPBP", field: "implementPurchaseId" },
    irrigation: { type: "IRBP", field: "irrigationPurchaseId" },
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
// ================= LIST =================
export const getBankPayments = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const data = await prisma.bankPayment.findMany({
            where: { franchiseId },
            orderBy: { id: "desc" },
            include: {
                bankAccount: { select: { id: true, accountName: true, mobile: true } },
                oppAccount: { select: { id: true, accountName: true, mobile: true } },
                batteryPurchase: { select: { id: true, billNo: true } },
                tyrePurchase: { select: { id: true, billNo: true } },
                implementPurchase: { select: { id: true, billNo: true } },
                irrigationPurchase: { select: { id: true, billNo: true } },
            },
        });
        res.json(data);
    }
    catch (err) {
        console.error(err);
        sendError(res, 500, "Failed to fetch bank payments");
    }
};
// ================= GET BY ID =================
export const getBankPaymentById = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const payment = await prisma.bankPayment.findFirst({
            where: { id, franchiseId },
            include: {
                bankAccount: true,
                oppAccount: true,
                batteryPurchase: true,
                tyrePurchase: true,
                implementPurchase: true,
                irrigationPurchase: true,
            },
        });
        if (!payment)
            return sendError(res, 404, "Bank Payment not found");
        res.json(payment);
    }
    catch (err) {
        console.error(err);
        sendError(res, 500, "Failed to fetch bank payment");
    }
};
// ================= CREATE =================
export const createBankPayment = async (req, res) => {
    const paymentProof = getProofPath(req.file);
    try {
        const franchiseId = getFranchiseId(req);
        const { companyId, financialYearId, date, bankAccountId, oppAccountId, purchaseType, purchaseId, amount, narration, paymentMode, chequeNo, chequeDate, clearDate, } = req.body;
        const paymentAmount = Number(amount || 0);
        if (paymentAmount <= 0) {
            removeProofFile(paymentProof);
            return sendError(res, 400, "Amount must be greater than zero");
        }
        if (Number(bankAccountId) === Number(oppAccountId)) {
            removeProofFile(paymentProof);
            return sendError(res, 400, "Bank Account and Opp. Account cannot be the same");
        }
        // Purchase linkage
        let paymentType = "BP";
        const purchaseLinks = {
            batteryPurchaseId: null,
            tyrePurchaseId: null,
            implementPurchaseId: null,
            irrigationPurchaseId: null,
        };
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
            // The bill must belong to the selected party and have Credit terms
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
        // Bank account (franchise-owned)
        const bankAccount = await prisma.account.findFirst({
            where: { id: Number(bankAccountId), franchiseId },
            select: { id: true, accountName: true, closingBalance: true, drCr: true },
        });
        if (!bankAccount) {
            removeProofFile(paymentProof);
            return sendError(res, 404, "Selected bank account was not found");
        }
        const availableBalance = bankAccount.drCr === "Dr" ? Number(bankAccount.closingBalance || 0) : 0;
        if (availableBalance < paymentAmount) {
            removeProofFile(paymentProof);
            return sendError(res, 400, `Insufficient balance in ${bankAccount.accountName}. Available: ₹${availableBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`);
        }
        // Opp account ownership
        const oppAccount = await prisma.account.findFirst({
            where: { id: Number(oppAccountId), franchiseId },
            select: { id: true },
        });
        if (!oppAccount) {
            removeProofFile(paymentProof);
            return sendError(res, 404, "Selected opposite account not found");
        }
        const voucherNo = await generateFranchiseBankPaymentVoucher(Number(companyId), Number(financialYearId), franchiseId);
        const { name } = getCreatorInfo(req.franchise);
        const payment = await prisma.$transaction(async (tx) => {
            const created = await tx.bankPayment.create({
                data: {
                    companyId: Number(companyId),
                    financialYearId: Number(financialYearId),
                    voucherNo,
                    type: paymentType,
                    date: new Date(date),
                    bankAccountId: Number(bankAccountId),
                    oppAccountId: Number(oppAccountId),
                    ...purchaseLinks,
                    amount: paymentAmount,
                    narration,
                    paymentProof,
                    paymentMode: paymentMode || null,
                    chequeNo: chequeNo || null,
                    chequeDate: chequeDate ? new Date(chequeDate) : null,
                    clearDate: clearDate ? new Date(clearDate) : null,
                    createdById: null,
                    createdBy: name,
                    createdType: "FRANCHISE",
                    franchiseId,
                },
            });
            await tx.account.update({
                where: { id: Number(bankAccountId) },
                data: { closingBalance: { decrement: paymentAmount } },
            });
            // Reduce the supplier's payable balance (Dr = plus, Cr = minus)
            const opp = await tx.account.findUniqueOrThrow({
                where: { id: Number(oppAccountId) },
                select: { closingBalance: true, drCr: true },
            });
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
    catch (err) {
        console.error(err);
        removeProofFile(paymentProof);
        sendError(res, 500, "Unable to create Bank Payment");
    }
};
// ================= UPDATE =================
export const updateBankPayment = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.bankPayment.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Bank Payment not found");
        const { date, type, bankAccountId, oppAccountId, batteryPurchaseId, tyrePurchaseId, implementPurchaseId, amount, narration, paymentMode, chequeNo, chequeDate, clearDate, } = req.body;
        const updated = await prisma.bankPayment.update({
            where: { id },
            data: {
                date: date ? new Date(date) : undefined,
                type,
                bankAccountId: Number(bankAccountId),
                oppAccountId: Number(oppAccountId),
                batteryPurchaseId: batteryPurchaseId ? Number(batteryPurchaseId) : null,
                tyrePurchaseId: tyrePurchaseId ? Number(tyrePurchaseId) : null,
                implementPurchaseId: implementPurchaseId
                    ? Number(implementPurchaseId)
                    : null,
                amount: Number(amount),
                narration,
                paymentMode: paymentMode || null,
                chequeNo: chequeNo || null,
                chequeDate: chequeDate ? new Date(chequeDate) : null,
                clearDate: clearDate ? new Date(clearDate) : null,
            },
        });
        res.json(updated);
    }
    catch (err) {
        console.error(err);
        sendError(res, 500, "Unable to update Bank Payment");
    }
};
// ================= DELETE =================
export const deleteBankPayment = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.bankPayment.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Bank Payment not found");
        await prisma.bankPayment.delete({ where: { id } });
        res.json({ message: "Deleted successfully" });
    }
    catch (err) {
        console.error(err);
        sendError(res, 500, "Unable to delete Bank Payment");
    }
};
// ================= VOUCHER NO (preview) =================
export const getBankPaymentVoucher = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const { companyId, financialYearId } = req.query;
        if (!companyId || !financialYearId)
            return sendError(res, 400, "Company ID and Financial Year ID are required");
        const voucherNo = await generateFranchiseBankPaymentVoucher(Number(companyId), Number(financialYearId), franchiseId);
        res.json({ success: true, voucherNo });
    }
    catch (err) {
        console.error(err);
        sendError(res, 500, "Unable to generate voucher");
    }
};
// ================= EXPORT EXCEL =================
export const exportBankPaymentExcel = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const data = await prisma.bankPayment.findMany({
            where: { franchiseId },
            orderBy: { id: "desc" },
            include: {
                bankAccount: { select: { accountName: true } },
                oppAccount: { select: { accountName: true } },
            },
        });
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Bank Payment Register");
        worksheet.columns = [
            { header: "Sr No", key: "sr", width: 10 },
            { header: "Date", key: "date", width: 18 },
            { header: "Voucher No", key: "voucherNo", width: 22 },
            { header: "Type", key: "type", width: 12 },
            { header: "Bank Account", key: "bankAccount", width: 30 },
            { header: "Opp. Account", key: "oppAccount", width: 30 },
            { header: "Amount", key: "amount", width: 15 },
            { header: "Payment Mode", key: "paymentMode", width: 18 },
            { header: "Cheque No", key: "chequeNo", width: 18 },
            { header: "Cheque Date", key: "chequeDate", width: 18 },
            { header: "Clear Date", key: "clearDate", width: 18 },
            { header: "Narration", key: "narration", width: 40 },
            { header: "Created Type", key: "createdType", width: 18 },
            { header: "Created By", key: "createdBy", width: 20 },
        ];
        worksheet.getRow(1).font = { bold: true };
        data.forEach((item, index) => {
            worksheet.addRow({
                sr: index + 1,
                date: item.date ? new Date(item.date).toLocaleDateString("en-GB") : "",
                voucherNo: item.voucherNo,
                type: item.type,
                bankAccount: item.bankAccount?.accountName || "",
                oppAccount: item.oppAccount?.accountName || "",
                amount: Number(item.amount),
                paymentMode: item.paymentMode || "",
                chequeNo: item.chequeNo || "",
                chequeDate: item.chequeDate
                    ? new Date(item.chequeDate).toLocaleDateString("en-GB")
                    : "",
                clearDate: item.clearDate
                    ? new Date(item.clearDate).toLocaleDateString("en-GB")
                    : "",
                narration: item.narration || "",
                createdType: item.createdType || "",
                createdBy: item.createdBy || "",
            });
        });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", 'attachment; filename="BankPaymentRegister.xlsx"');
        await workbook.xlsx.write(res);
        res.end();
    }
    catch (err) {
        console.error(err);
        sendError(res, 500, "Unable to export Bank Payment");
    }
};
//# sourceMappingURL=bankPayment.js.map