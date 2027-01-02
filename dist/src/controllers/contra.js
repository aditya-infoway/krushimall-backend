import prisma from "../lib/prisma.js";
import { generateContraVoucher } from "../utils/generateContraVoucher.js";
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
/* ===========================================================
   Generate Contra Voucher
=========================================================== */
const NON_EMPLOYEE_ROLES = ["ADMIN", "SUPERADMIN", "BRANCH"];
export const getNextContraVoucher = async (req, res) => {
    try {
        const companyId = Number(req.query.companyId);
        const financialYearId = Number(req.query.financialYearId);
        if (!companyId || !financialYearId) {
            return res.status(400).json({
                success: false,
                message: "Company ID and Financial Year ID are required",
            });
        }
        const voucherNo = await generateContraVoucher(companyId, financialYearId);
        return res.json({
            success: true,
            voucherNo,
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Unable to generate voucher number",
        });
    }
};
/* ===========================================================
   Create Contra
=========================================================== */
export const createContra = async (req, res) => {
    const paymentProof = getProofPath(req.file);
    try {
        const { date, type, companyId, financialYearId, cashBankAccountId, oppAccountId, amount, narration, } = req.body;
        if (!date ||
            !type ||
            !companyId ||
            !financialYearId ||
            !cashBankAccountId ||
            !oppAccountId ||
            !amount) {
            removeProofFile(paymentProof);
            return res.status(400).json({
                success: false,
                message: "Missing required fields.",
            });
        }
        if (Number(cashBankAccountId) === Number(oppAccountId)) {
            removeProofFile(paymentProof);
            return res.status(400).json({
                success: false,
                message: "Both accounts cannot be same.",
            });
        }
        const user = req.user;
        const role = user?.role?.toUpperCase();
        const name = user?.employeeName || user?.name || "Admin";
        const isEmployee = !!role && !NON_EMPLOYEE_ROLES.includes(role.replace(/\s+/g, "_"));
        if (role === "BRANCH" && !user?.branchId) {
            removeProofFile(paymentProof);
            return res.status(400).json({
                success: false,
                message: "Branch ID missing from token — cannot create contra",
            });
        }
        const voucherNo = await generateContraVoucher(Number(companyId), Number(financialYearId));
        const cashBank = await prisma.account.findUnique({
            where: { id: Number(cashBankAccountId) },
        });
        const opposite = await prisma.account.findUnique({
            where: { id: Number(oppAccountId) },
        });
        if (!cashBank || !opposite) {
            removeProofFile(paymentProof);
            return res.status(404).json({
                success: false,
                message: "Account not found.",
            });
        }
        const amountValue = Number(amount);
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
                    createdById: isEmployee ? Number(user.id) : null,
                    createdBy: name,
                    createdType: role,
                    branchId: user?.branchId ? Number(user.branchId) : null,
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
        console.log(error);
        removeProofFile(paymentProof);
        return res.status(500).json({
            success: false,
            message: error.message || "Unable to create contra.",
        });
    }
};
export const getContras = async (req, res) => {
    try {
        const user = req.user;
        const role = user?.role?.toUpperCase();
        const whereClause = { franchiseId: null };
        if (role === "BRANCH") {
            whereClause.branchId = Number(user.branchId);
        }
        const contras = await prisma.contra.findMany({
            where: whereClause,
            orderBy: {
                id: "desc",
            },
            include: {
                company: {
                    select: {
                        id: true,
                        companyName: true,
                    },
                },
                financialYear: {
                    select: {
                        id: true,
                        financialYear: true,
                    },
                },
                cashBankAccount: {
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
                employee: {
                    select: {
                        id: true,
                        employeeName: true,
                    },
                },
            },
        });
        res.status(200).json(contras);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Failed to fetch contra entries",
        });
    }
};
export const getContraById = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const user = req.user;
        const role = user?.role?.toUpperCase();
        const whereClause = { id, franchiseId: null };
        if (role === "BRANCH") {
            whereClause.branchId = Number(user.branchId);
        }
        const contra = await prisma.contra.findFirst({
            where: whereClause,
            include: {
                company: true,
                financialYear: true,
                cashBankAccount: true,
                oppAccount: true,
                employee: {
                    select: {
                        id: true,
                        employeeName: true,
                    },
                },
            },
        });
        if (!contra) {
            res.status(404).json({
                message: "Contra not found",
            });
            return;
        }
        res.json(contra);
    }
    catch (error) {
        console.log(error);
        res.status(500).json({
            message: "Something went wrong",
        });
    }
};
export const exportContraExcel = async (req, res) => {
    try {
        const contras = await prisma.contra.findMany({
            where: { franchiseId: null },
            orderBy: {
                id: "desc",
            },
            include: {
                cashBankAccount: {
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
        worksheet.getRow(1).font = {
            bold: true,
        };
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
                createdBy: item.employee?.employeeName || item.createdBy || "",
            });
        });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", 'attachment; filename="ContraRegister.xlsx"');
        await workbook.xlsx.write(res);
        res.end();
    }
    catch (err) {
        console.log(err);
        res.status(500).json({
            success: false,
            message: "Unable to export Contra",
        });
    }
};
//# sourceMappingURL=contra.js.map