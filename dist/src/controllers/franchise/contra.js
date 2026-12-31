import prisma from "../../lib/prisma.js";
import { generateFranchiseContraVoucher } from "../../utils/generateFranchiseContraVoucher.js";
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
const getCreatorInfo = (franchise) => ({
    name: franchise?.name || "Franchise",
});
// ================= VOUCHER PREVIEW =================
export const getNextContraVoucher = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const companyId = Number(req.query.companyId);
        const financialYearId = Number(req.query.financialYearId);
        if (!companyId || !financialYearId)
            return sendError(res, 400, "Company ID and Financial Year ID are required");
        const voucherNo = await generateFranchiseContraVoucher(companyId, financialYearId, franchiseId);
        res.json({ success: true, voucherNo });
    }
    catch (error) {
        console.error(error);
        sendError(res, 500, "Unable to generate voucher number");
    }
};
// ================= CREATE =================
export const createContra = async (req, res) => {
    const paymentProof = getProofPath(req.file);
    try {
        const franchiseId = getFranchiseId(req);
        const { date, type, companyId, financialYearId, cashBankAccountId, oppAccountId, amount, narration, } = req.body;
        if (!date ||
            !type ||
            !companyId ||
            !financialYearId ||
            !cashBankAccountId ||
            !oppAccountId ||
            !amount) {
            removeProofFile(paymentProof);
            return sendError(res, 400, "Missing required fields.");
        }
        if (Number(cashBankAccountId) === Number(oppAccountId)) {
            removeProofFile(paymentProof);
            return sendError(res, 400, "Both accounts cannot be same.");
        }
        const amountValue = Number(amount);
        if (amountValue <= 0) {
            removeProofFile(paymentProof);
            return sendError(res, 400, "Amount must be greater than zero");
        }
        // Both accounts must belong to this franchise
        const cashBank = await prisma.account.findFirst({
            where: { id: Number(cashBankAccountId), franchiseId },
        });
        const opposite = await prisma.account.findFirst({
            where: { id: Number(oppAccountId), franchiseId },
        });
        if (!cashBank || !opposite) {
            removeProofFile(paymentProof);
            return sendError(res, 404, "Account not found for this franchise.");
        }
        const voucherNo = await generateFranchiseContraVoucher(Number(companyId), Number(financialYearId), franchiseId);
        const { name } = getCreatorInfo(req.franchise);
        const contra = await prisma.$transaction(async (tx) => {
            const createdContra = await tx.contra.create({
                data: {
                    voucherNo,
                    date: new Date(date),
                    type,
                    companyId: Number(companyId),
                    financialYearId: Number(financialYearId),
                    cashBankAccountId: Number(cashBankAccountId),
                    oppAccountId: Number(oppAccountId),
                    amount: amountValue,
                    narration,
                    paymentProof,
                    createdById: null,
                    createdBy: name,
                    createdType: "FRANCHISE",
                    franchiseId,
                },
            });
            let cashClosing = Number(cashBank.closingBalance || 0);
            let oppClosing = Number(opposite.closingBalance || 0);
            switch (type) {
                case "Cash Deposit":
                case "Cash Withdrawal":
                case "Bank Transfer":
                    cashClosing -= amountValue;
                    oppClosing += amountValue;
                    break;
            }
            await tx.account.update({
                where: { id: Number(cashBankAccountId) },
                data: { closingBalance: cashClosing },
            });
            await tx.account.update({
                where: { id: Number(oppAccountId) },
                data: { closingBalance: oppClosing },
            });
            return createdContra;
        });
        return res.status(201).json({
            success: true,
            message: "Contra created successfully.",
            contra,
        });
    }
    catch (error) {
        console.error(error);
        removeProofFile(paymentProof);
        return sendError(res, 500, error.message || "Unable to create contra.");
    }
};
// ================= LIST =================
export const getContras = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const contras = await prisma.contra.findMany({
            where: { franchiseId },
            orderBy: { id: "desc" },
            include: {
                company: { select: { id: true, companyName: true } },
                financialYear: { select: { id: true, financialYear: true } },
                cashBankAccount: { select: { id: true, accountName: true, mobile: true } },
                oppAccount: { select: { id: true, accountName: true, mobile: true } },
            },
        });
        res.status(200).json(contras);
    }
    catch (error) {
        console.error(error);
        sendError(res, 500, "Failed to fetch contra entries");
    }
};
// ================= BY ID =================
export const getContraById = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const contra = await prisma.contra.findFirst({
            where: { id, franchiseId },
            include: {
                company: true,
                financialYear: true,
                cashBankAccount: true,
                oppAccount: true,
            },
        });
        if (!contra)
            return sendError(res, 404, "Contra not found");
        res.json(contra);
    }
    catch (error) {
        console.error(error);
        sendError(res, 500, "Something went wrong");
    }
};
// ================= EXPORT EXCEL =================
export const exportContraExcel = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const contras = await prisma.contra.findMany({
            where: { franchiseId },
            orderBy: { id: "desc" },
            include: {
                cashBankAccount: { select: { accountName: true } },
                oppAccount: { select: { accountName: true } },
            },
        });
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Contra Register");
        worksheet.columns = [
            { header: "Sr No", key: "sr", width: 10 },
            { header: "Date", key: "date", width: 15 },
            { header: "Voucher No", key: "voucherNo", width: 20 },
            { header: "Type", key: "type", width: 20 },
            { header: "Cash/Bank Account", key: "cashBankAccount", width: 30 },
            { header: "Opp. Account", key: "oppAccount", width: 30 },
            { header: "Amount", key: "amount", width: 15 },
            { header: "Narration", key: "narration", width: 40 },
            { header: "Created Type", key: "createdType", width: 20 },
            { header: "Created By", key: "createdBy", width: 20 },
        ];
        worksheet.getRow(1).font = { bold: true };
        contras.forEach((item, index) => {
            worksheet.addRow({
                sr: index + 1,
                date: item.date ? new Date(item.date).toLocaleDateString("en-GB") : "",
                voucherNo: item.voucherNo,
                type: item.type,
                cashBankAccount: item.cashBankAccount?.accountName || "",
                oppAccount: item.oppAccount?.accountName || "",
                amount: Number(item.amount),
                narration: item.narration || "",
                createdType: item.createdType || "",
                createdBy: item.createdBy || "",
            });
        });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", 'attachment; filename="ContraRegister.xlsx"');
        await workbook.xlsx.write(res);
        res.end();
    }
    catch (err) {
        console.error(err);
        sendError(res, 500, "Unable to export Contra");
    }
};
//# sourceMappingURL=contra.js.map