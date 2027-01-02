import prisma from "../lib/prisma.js";
import { generateCashPaymentVoucher } from "../utils/generateCashPaymentVoucher.js";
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
// ==========================
// Get All Cash Payments
// ==========================
const PURCHASE_TYPE_CONFIG = {
    tractor: { type: "TPCP", field: "purchaseId" },
    accessories: { type: "APCP", field: "accessoriesPurchaseId" },
    sparepart: { type: "SPCP", field: "sparePartsPurchaseId" },
    implement: { type: "IPCP", field: "implementPurchaseId" },
};
const getPurchasePending = async (purchaseType, id) => {
    const include = { cashPayments: true, bankPayments: true };
    let purchase = null;
    switch (purchaseType) {
        case "tractor":
            purchase = await prisma.purchase.findUnique({ where: { id }, include });
            break;
        case "accessories":
            purchase = await prisma.accessoriesPurchase.findUnique({ where: { id }, include });
            break;
        case "sparepart":
            purchase = await prisma.sparePartsPurchase.findUnique({ where: { id }, include });
            break;
        case "implement":
            purchase = await prisma.implementPurchase.findUnique({ where: { id }, include });
            break;
    }
    if (!purchase)
        return null;
    const paid = purchase.cashPayments.reduce((s, i) => s + Number(i.amount || 0), 0) +
        purchase.bankPayments.reduce((s, i) => s + Number(i.amount || 0), 0);
    return Math.max(Number(purchase.grandTotal || 0) - paid, 0);
};
const NON_EMPLOYEE_ROLES = ["ADMIN", "SUPERADMIN", "BRANCH"];
export const getCashPayments = async (req, res) => {
    try {
        const user = req.user;
        const role = user?.role?.toUpperCase();
        const whereClause = { franchiseId: null };
        if (role === "BRANCH") {
            whereClause.branchId = Number(user.branchId);
        }
        const cashPayments = await prisma.cashPayment.findMany({
            where: whereClause,
            orderBy: {
                id: "desc",
            },
            include: {
                cashAccount: {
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
                accessoriesPurchase: {
                    select: {
                        id: true,
                        billNo: true,
                    },
                },
                sparePartsPurchase: {
                    select: {
                        id: true,
                        billNo: true,
                    },
                },
                implementPurchase: {
                    select: {
                        id: true,
                        billNo: true,
                    },
                },
                employee: {
                    select: {
                        id: true,
                        employeeName: true,
                    },
                },
            },
        });
        res.status(200).json(cashPayments);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Failed to fetch cash payments",
        });
    }
};
export const getCashPaymentById = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const user = req.user;
        const role = user?.role?.toUpperCase();
        const whereClause = { id, franchiseId: null };
        if (role === "BRANCH") {
            whereClause.branchId = Number(user.branchId);
        }
        const payment = await prisma.cashPayment.findFirst({
            where: whereClause,
            include: {
                cashAccount: true,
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
            res.status(404).json({
                message: "Cash Payment not found",
            });
            return;
        }
        res.json(payment);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Something went wrong",
        });
    }
};
export const createCashPayment = async (req, res) => {
    const paymentProof = getProofPath(req.file);
    try {
        const { companyId, financialYearId, date, cashAccountId, oppAccountId, purchaseType, purchaseId, leadId, amount, narration, } = req.body;
        if (!financialYearId) {
            removeProofFile(paymentProof);
            res.status(400).json({ message: "Financial Year is required" });
            return;
        }
        const user = req.user;
        const role = user?.role?.toUpperCase();
        const name = user?.employeeName || user?.name || "Admin";
        const isEmployee = !!role && !NON_EMPLOYEE_ROLES.includes(role.replace(/\s+/g, "_"));
        if (role === "BRANCH" && !user?.branchId) {
            removeProofFile(paymentProof);
            res.status(400).json({
                success: false,
                message: "Branch ID missing from token — cannot create cash payment",
            });
            return;
        }
        // ---------- Basic amount / account validation ----------
        const paymentAmount = Number(amount || 0);
        if (paymentAmount <= 0) {
            removeProofFile(paymentProof);
            res.status(400).json({ message: "Amount must be greater than zero" });
            return;
        }
        if (Number(cashAccountId) === Number(oppAccountId)) {
            removeProofFile(paymentProof);
            res.status(400).json({
                message: "Cash Account and Opp. Account cannot be the same",
            });
            return;
        }
        // ---------- Purchase type mapping ----------
        let paymentType = "CP";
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
                res.status(400).json({ message: "Invalid purchase type" });
                return;
            }
            const pending = await getPurchasePending(purchaseType, Number(purchaseId));
            if (pending === null) {
                removeProofFile(paymentProof);
                res.status(404).json({ message: "Purchase bill not found" });
                return;
            }
            if (paymentAmount > pending) {
                removeProofFile(paymentProof);
                res.status(400).json({
                    message: `Amount cannot exceed pending amount ₹${pending.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
                });
                return;
            }
            paymentType = config.type;
            purchaseLinks[config.field] = Number(purchaseId);
        }
        // ---------- Cash account balance check ----------
        const cashAccount = await prisma.account.findUnique({
            where: { id: Number(cashAccountId) },
            select: {
                id: true,
                accountName: true,
                closingBalance: true,
                drCr: true,
            },
        });
        if (!cashAccount) {
            removeProofFile(paymentProof);
            res.status(404).json({ message: "Selected cash account was not found" });
            return;
        }
        // Cash account Dr me ho tabhi paisa available hai
        const availableBalance = cashAccount.drCr === "Dr" ? Number(cashAccount.closingBalance || 0) : 0;
        if (availableBalance < paymentAmount) {
            removeProofFile(paymentProof);
            res.status(400).json({
                message: `Insufficient balance in ${cashAccount.accountName}. Available balance: ₹${availableBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, Payment amount: ₹${paymentAmount.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                })}`,
            });
            return;
        }
        // ---------- Save ----------
        const voucherNo = await generateCashPaymentVoucher(Number(companyId), Number(financialYearId));
        const payment = await prisma.$transaction(async (tx) => {
            const data = await tx.cashPayment.create({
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
                    createdById: isEmployee ? Number(user.id) : null,
                    createdType: role,
                    createdBy: name,
                    branchId: user?.branchId ? Number(user.branchId) : null,
                },
            });
            await tx.account.update({
                where: { id: Number(cashAccountId) },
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
    catch (error) {
        console.log(error);
        removeProofFile(paymentProof);
        res.status(500).json({ message: "Unable to create cash payment" });
    }
};
// ==========================
// Update Cash Payment
// ==========================
export const updateCashPayment = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { date, type, cashAccountId, oppAccountId, purchaseId, leadId, amount, narration, } = req.body;
        const payment = await prisma.cashPayment.update({
            where: {
                id,
            },
            data: {
                date: new Date(date),
                type,
                cashAccountId: Number(cashAccountId),
                oppAccountId: Number(oppAccountId),
                purchaseId: purchaseId ? Number(purchaseId) : null,
                leadId: leadId ? Number(leadId) : null,
                amount: Number(amount),
                narration,
            },
        });
        res.json(payment);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Unable to update cash payment",
        });
    }
};
// ==========================
// Delete Cash Payment
// ==========================
export const deleteCashPayment = async (req, res) => {
    try {
        const id = Number(req.params.id);
        await prisma.cashPayment.delete({
            where: {
                id,
            },
        });
        res.json({
            message: "Cash Payment deleted successfully",
        });
    }
    catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Unable to delete cash payment",
        });
    }
};
export const getCashPaymentVoucher = async (req, res) => {
    try {
        const { companyId, financialYearId } = req.query;
        if (!companyId || !financialYearId) {
            return res.status(400).json({
                success: false,
                message: "Company ID and Financial Year ID are required",
            });
        }
        const voucherNo = await generateCashPaymentVoucher(Number(companyId), Number(financialYearId));
        return res.status(200).json({
            success: true,
            voucherNo,
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to generate voucher no",
        });
    }
};
export const exportCashPaymentExcel = async (req, res) => {
    try {
        const payments = await prisma.cashPayment.findMany({
            where: { franchiseId: null },
            orderBy: {
                id: "desc",
            },
            include: {
                cashAccount: {
                    select: {
                        accountName: true,
                    },
                },
                oppAccount: {
                    select: {
                        accountName: true,
                    },
                },
            },
        });
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Cash Payment Register");
        worksheet.columns = [
            { header: "Sr No", key: "sr", width: 10 },
            { header: "Date", key: "date", width: 15 },
            { header: "Voucher No", key: "voucherNo", width: 20 },
            { header: "Type", key: "type", width: 15 },
            { header: "Cash Account", key: "cashAccount", width: 30 },
            { header: "Opp. Account", key: "oppAccount", width: 30 },
            { header: "Amount", key: "amount", width: 15 },
            { header: "Narration", key: "narration", width: 40 },
            { header: "Created Type", key: "createdType", width: 20 },
            { header: "Created By", key: "createdBy", width: 20 },
        ];
        worksheet.getRow(1).font = {
            bold: true,
        };
        payments.forEach((item, index) => {
            worksheet.addRow({
                sr: index + 1,
                date: new Date(item.date).toLocaleDateString("en-GB"),
                voucherNo: item.voucherNo,
                type: item.type,
                cashAccount: item.cashAccount?.accountName,
                oppAccount: item.oppAccount?.accountName,
                amount: item.amount,
                narration: item.narration,
                createdType: item.createdType,
                createdBy: item.createdBy,
            });
        });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", "attachment; filename=CashPaymentRegister.xlsx");
        await workbook.xlsx.write(res);
        res.end();
    }
    catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Failed to export excel",
        });
    }
};
//# sourceMappingURL=cashPayment.js.map