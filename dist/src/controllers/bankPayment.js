import prisma from "../lib/prisma.js";
import { generateBankPaymentVoucher } from "../utils/generateBankPaymentVoucher.js";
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
const NON_EMPLOYEE_ROLES = ["ADMIN", "SUPERADMIN", "BRANCH"];
const PURCHASE_TYPE_CONFIG = {
    tractor: { type: "TPBP", field: "purchaseId" },
    accessories: { type: "APBP", field: "accessoriesPurchaseId" },
    sparepart: { type: "SPBP", field: "sparePartsPurchaseId" },
    implement: { type: "IPBP", field: "implementPurchaseId" },
};
const getPurchasePending = async (purchaseType, id) => {
    const include = { cashPayments: true, bankPayments: true };
    let purchase = null;
    switch (purchaseType) {
        case "tractor":
            purchase = await prisma.purchase.findUnique({ where: { id }, include });
            break;
        case "accessories":
            purchase = await prisma.accessoriesPurchase.findUnique({
                where: { id },
                include,
            });
            break;
        case "sparepart":
            purchase = await prisma.sparePartsPurchase.findUnique({
                where: { id },
                include,
            });
            break;
        case "implement":
            purchase = await prisma.implementPurchase.findUnique({
                where: { id },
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
export const getBankPayments = async (req, res) => {
    try {
        const user = req.user;
        const role = user?.role?.toUpperCase();
        const whereClause = { franchiseId: null };
        if (role === "BRANCH") {
            whereClause.branchId = Number(user.branchId);
        }
        const data = await prisma.bankPayment.findMany({
            where: whereClause,
            orderBy: {
                id: "desc",
            },
            include: {
                bankAccount: {
                    select: {
                        id: true,
                        accountName: true,
                        mobile: true,
                    },
                },
                oppAccount: {
                    select: {
                        id: true,
                        accountName: true,
                        mobile: true,
                    },
                },
                purchase: {
                    select: {
                        id: true,
                        billNo: true,
                    },
                },
                accessoriesPurchase: { select: { id: true, billNo: true } },
                sparePartsPurchase: { select: { id: true, billNo: true } },
                implementPurchase: { select: { id: true, billNo: true } },
                employee: {
                    select: {
                        id: true,
                        employeeName: true,
                    },
                },
            },
        });
        res.json(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Failed to fetch bank payments",
        });
    }
};
export const getBankPaymentById = async (req, res) => {
    try {
        const user = req.user;
        const role = user?.role?.toUpperCase();
        const whereClause = { id: Number(req.params.id), franchiseId: null };
        if (role === "BRANCH") {
            whereClause.branchId = Number(user.branchId);
        }
        const payment = await prisma.bankPayment.findFirst({
            where: whereClause,
            include: {
                bankAccount: true,
                oppAccount: true,
                purchase: true,
                accessoriesPurchase: true,
                sparePartsPurchase: true,
                implementPurchase: true,
                employee: {
                    select: {
                        id: true,
                        employeeName: true,
                    },
                },
            },
        });
        if (!payment) {
            return res.status(404).json({
                message: "Not found",
            });
        }
        res.json(payment);
    }
    catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Error",
        });
    }
};
export const createBankPayment = async (req, res) => {
    const paymentProof = getProofPath(req.file);
    try {
        const { companyId, financialYearId, date, bankAccountId, oppAccountId, purchaseType, purchaseId, amount, narration, paymentMode, chequeNo, chequeDate, clearDate, } = req.body;
        const user = req.user;
        const role = user?.role?.toUpperCase();
        const name = user?.employeeName || user?.name;
        const isEmployee = !!role && !NON_EMPLOYEE_ROLES.includes(role.replace(/\s+/g, "_"));
        if (role === "BRANCH" && !user?.branchId) {
            removeProofFile(paymentProof);
            return res.status(400).json({
                success: false,
                message: "Branch ID missing from token — cannot create bank payment",
            });
        }
        // ---------- Amount / account validation ----------
        const paymentAmount = Number(amount || 0);
        if (paymentAmount <= 0) {
            removeProofFile(paymentProof);
            return res
                .status(400)
                .json({ message: "Amount must be greater than zero" });
        }
        if (Number(bankAccountId) === Number(oppAccountId)) {
            removeProofFile(paymentProof);
            return res.status(400).json({
                message: "Bank Account and Opp. Account cannot be the same",
            });
        }
        // ---------- Purchase type mapping ----------
        let paymentType = "BP";
        const purchaseLinks = {
            purchaseId: null,
            accessoriesPurchaseId: null,
            sparePartsPurchaseId: null,
            implementPurchaseId: null,
        };
        if (purchaseId) {
            const config = PURCHASE_TYPE_CONFIG[purchaseType];
            if (!config) {
                removeProofFile(paymentProof);
                return res.status(400).json({ message: "Invalid purchase type" });
            }
            const pending = await getPurchasePending(purchaseType, Number(purchaseId));
            if (pending === null) {
                removeProofFile(paymentProof);
                return res.status(404).json({ message: "Purchase bill not found" });
            }
            if (paymentAmount > pending) {
                removeProofFile(paymentProof);
                return res.status(400).json({
                    message: `Amount cannot exceed pending amount ₹${pending.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
                });
            }
            paymentType = config.type;
            purchaseLinks[config.field] = Number(purchaseId);
        }
        // ---------- Bank account balance check ----------
        const bankAccount = await prisma.account.findUnique({
            where: { id: Number(bankAccountId) },
            select: {
                id: true,
                accountName: true,
                closingBalance: true,
                drCr: true,
            },
        });
        if (!bankAccount) {
            removeProofFile(paymentProof);
            return res
                .status(404)
                .json({ message: "Selected bank account was not found" });
        }
        const availableBalance = bankAccount.drCr === "Dr" ? Number(bankAccount.closingBalance || 0) : 0;
        if (availableBalance < paymentAmount) {
            removeProofFile(paymentProof);
            return res.status(400).json({
                message: `Insufficient balance in ${bankAccount.accountName}. Available balance: ₹${availableBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, Payment amount: ₹${paymentAmount.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                })}`,
            });
        }
        // ---------- Save ----------
        const voucherNo = await generateBankPaymentVoucher(Number(companyId), Number(financialYearId));
        const payment = await prisma.$transaction(async (tx) => {
            const data = await tx.bankPayment.create({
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
                    paymentMode,
                    chequeNo,
                    chequeDate: chequeDate ? new Date(chequeDate) : null,
                    clearDate: clearDate ? new Date(clearDate) : null,
                    createdById: isEmployee ? Number(user.id) : null,
                    createdBy: name,
                    createdType: role,
                    branchId: user?.branchId ? Number(user.branchId) : null,
                },
            });
            await tx.account.update({
                where: { id: Number(bankAccountId) },
                data: { closingBalance: { decrement: paymentAmount } },
            });
            await tx.account.update({
                where: { id: Number(oppAccountId) },
                data: { closingBalance: { increment: paymentAmount } },
            });
            return data;
        });
        res.status(201).json(payment);
    }
    catch (err) {
        console.log(err);
        removeProofFile(paymentProof);
        res.status(500).json({
            message: "Unable to create Bank Payment",
        });
    }
};
export const getBankPaymentVoucher = async (req, res) => {
    try {
        const { companyId, financialYearId } = req.query;
        if (!companyId || !financialYearId) {
            return res.status(400).json({
                success: false,
                message: "Company ID and Financial Year ID are required",
            });
        }
        const voucherNo = await generateBankPaymentVoucher(Number(companyId), Number(financialYearId));
        return res.json({
            success: true,
            voucherNo,
        });
    }
    catch (err) {
        console.log(err);
        return res.status(500).json({
            success: false,
            message: "Unable to generate voucher",
        });
    }
};
export const updateBankPayment = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const payment = await prisma.bankPayment.update({
            where: { id },
            data: req.body,
        });
        res.json(payment);
    }
    catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Unable to update",
        });
    }
};
export const deleteBankPayment = async (req, res) => {
    try {
        await prisma.bankPayment.delete({
            where: {
                id: Number(req.params.id),
            },
        });
        res.json({
            message: "Deleted successfully",
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Unable to delete",
        });
    }
};
export const exportBankPaymentExcel = async (req, res) => {
    try {
        const data = await prisma.bankPayment.findMany({
            where: { franchiseId: null },
            orderBy: {
                id: "desc",
            },
            include: {
                bankAccount: {
                    select: {
                        accountName: true,
                    },
                },
                oppAccount: {
                    select: {
                        accountName: true,
                    },
                },
                employee: {
                    select: {
                        employeeName: true,
                    },
                },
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
        worksheet.getRow(1).font = {
            bold: true,
        };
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
                createdBy: item.employee?.employeeName || item.createdBy || "",
            });
        });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", 'attachment; filename="BankPaymentRegister.xlsx"');
        await workbook.xlsx.write(res);
        res.end();
    }
    catch (err) {
        console.log(err);
        return res.status(500).json({
            success: false,
            message: "Unable to export Bank Payment",
        });
    }
};
//# sourceMappingURL=bankPayment.js.map