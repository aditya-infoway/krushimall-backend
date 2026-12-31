import prisma from "../../lib/prisma.js";
import { getFranchiseId, sendError, parseId } from "./utils.js";
import ExcelJS from "exceljs";
// ==========================================
// SHARED HELPER: Build all ledger transactions for an account
// ==========================================
export const buildLedgerTransactions = async (accountId, franchiseId) => {
    const [cashPayments, bankPayments, implementPurchases, batteryPurchases, tyrePurchases, irrigationPurchases, contras, cashReceipts, bankReceipts,] = await Promise.all([
        prisma.cashPayment.findMany({
            where: {
                franchiseId,
                OR: [{ cashAccountId: accountId }, { oppAccountId: accountId }],
            },
            include: { cashAccount: true, oppAccount: true },
        }),
        prisma.bankPayment.findMany({
            where: {
                franchiseId,
                OR: [{ bankAccountId: accountId }, { oppAccountId: accountId }],
            },
            include: { bankAccount: true, oppAccount: true },
        }),
        prisma.implementPurchase.findMany({
            where: { accountId, franchiseId },
            include: { account: true },
        }),
        prisma.batteryPurchase.findMany({
            where: { accountId, franchiseId },
            include: { account: true },
        }),
        prisma.tyrePurchase.findMany({
            where: { accountId, franchiseId },
            include: { account: true },
        }),
        prisma.irrigationPurchase.findMany({
            where: { accountId, franchiseId },
            include: { account: true },
        }),
        prisma.contra.findMany({
            where: {
                franchiseId,
                OR: [{ cashBankAccountId: accountId }, { oppAccountId: accountId }],
            },
            include: { cashBankAccount: true, oppAccount: true },
        }),
        prisma.cashReceipt.findMany({
            where: {
                franchiseId,
                OR: [{ cashAccountId: accountId }, { oppAccountId: accountId }],
            },
            include: { cashAccount: true, oppAccount: true },
        }),
        prisma.bankReceipt.findMany({
            where: {
                franchiseId,
                OR: [{ bankAccountId: accountId }, { oppAccountId: accountId }],
            },
            include: { bankAccount: true, oppAccount: true },
        }),
    ]);
    const transactions = [];
    // Cash Payments
    cashPayments.forEach((item) => {
        const isCash = item.cashAccountId === accountId;
        const isOpp = item.oppAccountId === accountId;
        transactions.push({
            createdAt: item.createdAt,
            date: item.date,
            voucherNo: item.voucherNo,
            billNo: null,
            type: item.type,
            particulars: isCash
                ? item.oppAccount?.accountName
                : item.cashAccount?.accountName,
            debit: isOpp ? Number(item.amount) : 0,
            credit: isCash ? Number(item.amount) : 0,
        });
    });
    // Bank Payments
    bankPayments.forEach((item) => {
        const isBank = item.bankAccountId === accountId;
        const isOpp = item.oppAccountId === accountId;
        transactions.push({
            createdAt: item.createdAt,
            date: item.date,
            voucherNo: item.voucherNo,
            billNo: null,
            type: item.type,
            particulars: isBank
                ? item.oppAccount?.accountName
                : item.bankAccount?.accountName,
            debit: isOpp ? Number(item.amount) : 0,
            credit: isBank ? Number(item.amount) : 0,
        });
    });
    // Implement Purchase (Supplier Ledger -> Credit)
    implementPurchases.forEach((item) => {
        transactions.push({
            createdAt: item.createdAt,
            date: item.purchaseDate,
            voucherNo: "-",
            billNo: item.billNo,
            type: "IMPLEMENT PURCHASE",
            particulars: item.account?.accountName,
            debit: 0,
            credit: Number(item.grandTotal || 0),
        });
    });
    // Battery Purchase
    batteryPurchases.forEach((item) => {
        transactions.push({
            createdAt: item.createdAt,
            date: item.purchaseDate,
            voucherNo: "-",
            billNo: item.billNo,
            type: "BATTERY PURCHASE",
            particulars: item.account?.accountName,
            debit: 0,
            credit: Number(item.grandTotal || 0),
        });
    });
    // Tyre Purchase
    tyrePurchases.forEach((item) => {
        transactions.push({
            createdAt: item.createdAt,
            date: item.purchaseDate,
            voucherNo: "-",
            billNo: item.billNo,
            type: "TYRE PURCHASE",
            particulars: item.account?.accountName,
            debit: 0,
            credit: Number(item.grandTotal || 0),
        });
    });
    // Irrigation Purchase
    irrigationPurchases.forEach((item) => {
        transactions.push({
            createdAt: item.createdAt,
            date: item.purchaseDate,
            voucherNo: "-",
            billNo: item.billNo,
            type: "IRRIGATION PURCHASE",
            particulars: item.account?.accountName,
            debit: 0,
            credit: Number(item.grandTotal || 0),
        });
    });
    // Contra
    contras.forEach((item) => {
        const isCashBank = item.cashBankAccountId === accountId;
        let debit = 0;
        let credit = 0;
        switch (item.type) {
            case "Cash Deposit":
            case "Cash Withdrawal":
            case "Bank Transfer":
                if (isCashBank)
                    credit = Number(item.amount);
                else
                    debit = Number(item.amount);
                break;
        }
        transactions.push({
            createdAt: item.createdAt,
            date: item.date,
            voucherNo: item.voucherNo,
            billNo: null,
            type: item.type,
            particulars: isCashBank
                ? item.oppAccount?.accountName
                : item.cashBankAccount?.accountName,
            debit,
            credit,
        });
    });
    // Cash Receipts
    cashReceipts.forEach((item) => {
        const isCash = item.cashAccountId === accountId;
        const isOpp = item.oppAccountId === accountId;
        transactions.push({
            createdAt: item.createdAt,
            date: item.date,
            voucherNo: item.voucherNo,
            billNo: "-",
            type: item.type,
            particulars: isCash
                ? item.oppAccount?.accountName
                : item.cashAccount?.accountName,
            debit: isCash ? Number(item.amount) : 0,
            credit: isOpp ? Number(item.amount) : 0,
        });
    });
    // Bank Receipts
    bankReceipts.forEach((item) => {
        const isBank = item.bankAccountId === accountId;
        const isOpp = item.oppAccountId === accountId;
        transactions.push({
            createdAt: item.createdAt,
            date: item.date,
            voucherNo: item.voucherNo,
            billNo: "-",
            type: item.type,
            particulars: isBank
                ? item.oppAccount?.accountName
                : item.bankAccount?.accountName,
            debit: isBank ? Number(item.amount) : 0,
            credit: isOpp ? Number(item.amount) : 0,
        });
    });
    // Sort — date, then created time
    transactions.sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        if (dateA !== dateB)
            return dateA - dateB;
        const createdA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const createdB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return createdA - createdB;
    });
    return transactions;
};
// ==========================================
// Signed opening balance
// ==========================================
export const signedOpening = (acc) => {
    const amt = Number(acc.openingBalance || 0);
    return String(acc.drCr || "").toLowerCase() === "cr" ? -amt : amt;
};
// ==========================================
// Apply date range + opening balance + running balance + search
// ==========================================
export const applyLedgerFilters = (transactions, account, fromDate, toDate, search) => {
    let openingBalance = signedOpening(account);
    const startDate = fromDate ? new Date(fromDate) : null;
    const endDate = toDate ? new Date(toDate) : null;
    if (startDate)
        startDate.setHours(0, 0, 0, 0);
    if (endDate)
        endDate.setHours(23, 59, 59, 999);
    if (startDate) {
        transactions.forEach((txn) => {
            const txnDate = new Date(txn.date);
            txnDate.setHours(0, 0, 0, 0);
            if (txnDate < startDate) {
                openingBalance =
                    openingBalance + Number(txn.debit || 0) - Number(txn.credit || 0);
            }
        });
    }
    let filtered = [...transactions];
    if (startDate || endDate) {
        filtered = filtered.filter((txn) => {
            const txnDate = new Date(txn.date);
            txnDate.setHours(0, 0, 0, 0);
            if (startDate && txnDate < startDate)
                return false;
            if (endDate && txnDate > endDate)
                return false;
            return true;
        });
    }
    filtered.unshift({
        date: startDate ?? new Date(),
        voucherNo: "-",
        billNo: "-",
        type: "OPENING BALANCE",
        particulars: "-",
        debit: openingBalance >= 0 ? openingBalance : 0,
        credit: openingBalance < 0 ? Math.abs(openingBalance) : 0,
    });
    let runningBalance = openingBalance;
    const result = filtered.map((txn, index) => {
        if (index !== 0) {
            runningBalance =
                runningBalance + Number(txn.debit || 0) - Number(txn.credit || 0);
        }
        return { ...txn, balance: runningBalance };
    });
    if (!search)
        return result;
    const value = String(search).toLowerCase();
    return result.filter((item) => String(item.type || "")
        .toLowerCase()
        .includes(value) ||
        String(item.voucherNo || "")
            .toLowerCase()
            .includes(value) ||
        String(item.billNo || "")
            .toLowerCase()
            .includes(value) ||
        String(item.particulars || "")
            .toLowerCase()
            .includes(value));
};
// ==========================================
// GET LEDGER DETAILS (single account)
// ==========================================
export const getLedgerDetails = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const accountId = parseId(req.params.id);
        if (!accountId)
            return sendError(res, 400, "Invalid account id");
        const { search, fromDate, toDate } = req.query;
        const account = await prisma.account.findFirst({
            where: { id: accountId, franchiseId },
        });
        if (!account)
            return sendError(res, 404, "Account not found");
        const transactions = await buildLedgerTransactions(accountId, franchiseId);
        const filtered = applyLedgerFilters(transactions, account, fromDate ? String(fromDate) : undefined, toDate ? String(toDate) : undefined, search ? String(search) : undefined);
        return res.json({
            success: true,
            account: {
                accountName: account.accountName,
                group: account.group,
                openingBalance: Number(account.openingBalance || 0),
                drCr: account.drCr,
            },
            transactions: filtered,
        });
    }
    catch (err) {
        console.error(err);
        return sendError(res, 500, "Unable to fetch ledger");
    }
};
// ==========================================
// GET LEDGER REPORT (list of all accounts)
// ==========================================
export const getLedgerReport = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const { search } = req.query;
        const accounts = await prisma.account.findMany({
            where: {
                franchiseId,
                ...(search
                    ? {
                        OR: [
                            {
                                accountName: {
                                    contains: String(search),
                                    mode: "insensitive",
                                },
                            },
                            {
                                group: {
                                    contains: String(search),
                                    mode: "insensitive",
                                },
                            },
                            {
                                address1: {
                                    contains: String(search),
                                    mode: "insensitive",
                                },
                            },
                            {
                                city: {
                                    contains: String(search),
                                    mode: "insensitive",
                                },
                            },
                            {
                                state: {
                                    contains: String(search),
                                    mode: "insensitive",
                                },
                            },
                        ],
                    }
                    : {}),
            },
            orderBy: { accountName: "asc" },
            select: {
                id: true,
                accountName: true,
                group: true,
                address1: true,
                city: true,
                state: true,
                openingBalance: true,
                closingBalance: true,
                drCr: true,
            },
        });
        const report = await Promise.all(accounts.map(async (acc) => {
            const txns = await buildLedgerTransactions(acc.id, franchiseId);
            const closing = txns.reduce((s, t) => s + Number(t.debit || 0) - Number(t.credit || 0), signedOpening(acc));
            return {
                ...acc,
                closingBalance: Math.abs(closing),
                drCr: closing >= 0 ? "Dr" : "Cr",
            };
        }));
        return res.json({ success: true, report });
    }
    catch (err) {
        console.error(err);
        return sendError(res, 500, "Unable to fetch ledger report");
    }
};
// ==========================================
// EXPORT LEDGER REPORT (Excel — all accounts)
// ==========================================
export const exportLedgerReport = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const { search } = req.query;
        const accounts = await prisma.account.findMany({
            where: {
                franchiseId,
                ...(search
                    ? {
                        OR: [
                            {
                                accountName: {
                                    contains: String(search),
                                    mode: "insensitive",
                                },
                            },
                            {
                                group: {
                                    contains: String(search),
                                    mode: "insensitive",
                                },
                            },
                        ],
                    }
                    : {}),
            },
            orderBy: { accountName: "asc" },
            select: {
                id: true,
                accountName: true,
                group: true,
                address1: true,
                city: true,
                state: true,
                openingBalance: true,
                closingBalance: true,
                drCr: true,
            },
        });
        const report = await Promise.all(accounts.map(async (acc) => {
            const txns = await buildLedgerTransactions(acc.id, franchiseId);
            const closing = txns.reduce((s, t) => s + Number(t.debit || 0) - Number(t.credit || 0), signedOpening(acc));
            return {
                ...acc,
                closingBalance: Math.abs(closing),
                drCr: closing >= 0 ? "Dr" : "Cr",
            };
        }));
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Ledger Report");
        worksheet.columns = [
            { header: "Sr No", key: "sr", width: 10 },
            { header: "Account Name", key: "accountName", width: 35 },
            { header: "Group", key: "group", width: 25 },
            { header: "Address", key: "address", width: 40 },
            { header: "City", key: "city", width: 20 },
            { header: "State", key: "state", width: 20 },
            { header: "Opening Balance", key: "openingBalance", width: 20 },
            { header: "Closing Balance", key: "closingBalance", width: 20 },
            { header: "Dr/Cr", key: "drCr", width: 10 },
        ];
        worksheet.getRow(1).font = { bold: true };
        report.forEach((item, index) => {
            worksheet.addRow({
                sr: index + 1,
                accountName: item.accountName,
                group: item.group,
                address: item.address1 || "",
                city: item.city,
                state: item.state,
                openingBalance: Number(item.openingBalance),
                closingBalance: Number(item.closingBalance),
                drCr: item.drCr,
            });
        });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", 'attachment; filename="LedgerReport.xlsx"');
        await workbook.xlsx.write(res);
        res.end();
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Unable to export ledger report");
    }
};
// ==========================================
// EXPORT LEDGER DETAILS (single account, Excel)
// ==========================================
export const exportLedgerDetails = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const accountId = parseId(req.params.id);
        if (!accountId)
            return sendError(res, 400, "Invalid account id");
        const { search, fromDate, toDate } = req.query;
        const account = await prisma.account.findFirst({
            where: { id: accountId, franchiseId },
        });
        if (!account)
            return sendError(res, 404, "Account not found");
        const transactions = await buildLedgerTransactions(accountId, franchiseId);
        const filtered = applyLedgerFilters(transactions, account, fromDate ? String(fromDate) : undefined, toDate ? String(toDate) : undefined, search ? String(search) : undefined);
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Ledger Details");
        worksheet.columns = [
            { header: "Sr No", key: "sr", width: 10 },
            { header: "Date", key: "date", width: 18 },
            { header: "Bill No", key: "billNo", width: 20 },
            { header: "Voucher No", key: "voucherNo", width: 20 },
            { header: "Type", key: "type", width: 20 },
            { header: "Particulars", key: "particulars", width: 35 },
            { header: "Debit", key: "debit", width: 18 },
            { header: "Credit", key: "credit", width: 18 },
            { header: "Balance", key: "balance", width: 18 },
        ];
        worksheet.getRow(1).font = { bold: true };
        filtered.forEach((item, index) => {
            worksheet.addRow({
                sr: index + 1,
                date: item.date ? new Date(item.date).toLocaleDateString("en-GB") : "-",
                billNo: item.billNo || "-",
                voucherNo: item.voucherNo || "-",
                type: item.type || "-",
                particulars: item.particulars || "-",
                debit: Number(item.debit || 0),
                credit: Number(item.credit || 0),
                balance: `${Math.abs(Number(item.balance || 0)).toFixed(2)} ${Number(item.balance || 0) >= 0 ? "Dr" : "Cr"}`,
            });
        });
        const txnRows = filtered.filter((i) => i.type !== "OPENING BALANCE");
        const totalDebit = txnRows.reduce((sum, item) => sum + Number(item.debit || 0), 0);
        const totalCredit = txnRows.reduce((sum, item) => sum + Number(item.credit || 0), 0);
        const closingBalance = filtered.length > 0
            ? Number(filtered[filtered.length - 1].balance || 0)
            : 0;
        worksheet.addRow({});
        worksheet.addRow({
            particulars: "TOTAL",
            debit: totalDebit,
            credit: totalCredit,
            balance: `${Math.abs(closingBalance).toFixed(2)} ${closingBalance >= 0 ? "Dr" : "Cr"}`,
        });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", 'attachment; filename="LedgerDetails.xlsx"');
        await workbook.xlsx.write(res);
        res.end();
    }
    catch (err) {
        console.error(err);
        return sendError(res, 500, "Unable to export ledger details");
    }
};
//# sourceMappingURL=ledger.js.map