import prisma from "../../lib/prisma.js";
import { getFranchiseId, sendError, parseId } from "./utils.js";
import { generateFranchiseImplementSaleBillNo } from "../../utils/generateFranchiseImplementSaleBillNo.js";
import { generateFranchiseCashReceiptVoucher } from "../../utils/generateFranchiseCashReceiptVoucher.js";
import { generateFranchiseBankReceiptVoucher } from "../../utils/generateFranchiseBankReceiptVoucher.js";
class SaleError extends Error {
    constructor(message, status = 400) {
        super(message);
        this.status = status;
    }
}
const toDate = (v) => (v ? new Date(v) : null);
const toNum = (v) => (v && !isNaN(Number(v)) ? Number(v) : null);
const round = (n) => Number(n.toFixed(2));
const buildSale = (body) => {
    const { items, terms = "Credit" } = body;
    if (!body.accountId)
        throw new SaleError("Please select a party");
    if (!Array.isArray(items) || items.length === 0)
        throw new SaleError("Please add at least one implement item");
    const rows = items.map((i) => {
        const qty = Number(i.qty);
        const ratePer = Number(i.ratePer);
        const gstPercent = Number(i.gstPercent || 0);
        const serialNo = i.serialNo ? String(i.serialNo).trim() : null;
        if (!i.implementId)
            throw new SaleError("Implement item is required");
        if (!Number.isInteger(qty) || qty < 1)
            throw new SaleError(`Invalid qty for serial ${serialNo ?? ""}`);
        if (!(ratePer >= 0) || !(gstPercent >= 0))
            throw new SaleError(`Invalid rate or GST for serial ${serialNo ?? ""}`);
        return {
            implementId: Number(i.implementId),
            operationType: i.operationType || null,
            itemName: i.itemName || "",
            itemCode: i.itemCode || "",
            hsnCode: i.hsnCode || null,
            unit: i.unit || null,
            taxSlab: i.taxSlab || null,
            categoryName: i.categoryName || null,
            brandName: i.brandName || null,
            modelName: i.modelName || null,
            variantName: i.variantName || null,
            colourName: i.colourName || null,
            chassisNo: i.chassisNo || null,
            engineNo: i.engineNo || null,
            serialNo,
            qty,
            ratePer,
            gstPercent,
            amount: round(qty * ratePer * (1 + gstPercent / 100)),
        };
    });
    const totalQty = rows.reduce((s, r) => s + r.qty, 0);
    const totalAmount = round(rows.reduce((s, r) => s + r.qty * r.ratePer, 0));
    const totalGst = round(rows.reduce((s, r) => s + (r.qty * r.ratePer * r.gstPercent) / 100, 0));
    const otherCharge = Number(body.otherCharge || 0);
    const discount = Number(body.discount || 0);
    const grandTotal = Math.max(0, round(totalAmount + otherCharge + totalGst - discount));
    const hasCash = terms === "Cash" || terms === "Cash/Bank";
    const hasBank = terms === "Bank" || terms === "Cash/Bank";
    const cashAmount = terms === "Cash"
        ? grandTotal
        : terms === "Cash/Bank"
            ? Number(body.cashAmount || 0)
            : 0;
    const bankAmount = terms === "Bank"
        ? grandTotal
        : terms === "Cash/Bank"
            ? Number(body.bankAmount || 0)
            : 0;
    if (hasCash && !body.cashAccountId)
        throw new SaleError("Please select a cash account");
    if (hasBank && !body.bankAccountId)
        throw new SaleError("Please select a bank account");
    if (cashAmount < 0 || bankAmount < 0)
        throw new SaleError("Amount cannot be negative");
    if (round(cashAmount + bankAmount) > grandTotal)
        throw new SaleError("Cash + Bank amount is more than Grand Total");
    return {
        rows,
        data: {
            accountId: Number(body.accountId),
            salesDate: toDate(body.salesDate),
            dueDate: toDate(body.dueDate),
            terms,
            narration: body.narration || null,
            barcode: body.barcode || null,
            cashAccountId: hasCash ? Number(body.cashAccountId) : null,
            bankAccountId: hasBank ? Number(body.bankAccountId) : null,
            cashAmount,
            bankAmount,
            pendingAmount: round(grandTotal - cashAmount - bankAmount),
            paymentMode: hasBank ? body.paymentMode || null : null,
            chequeNo: hasBank ? body.chequeNo || null : null,
            chequeDate: hasBank ? toDate(body.chequeDate) : null,
            clearDate: hasBank ? toDate(body.clearDate) : null,
            bankNarration: hasBank ? body.bankNarration || null : null,
            otherCharge,
            discount,
            totalQty,
            totalAmount,
            totalGst,
            grandTotal,
        },
    };
};
// Stock check: ImplementPurchaseItem status "Inward" minus already sold.
// Self Operated => chassisNo + engineNo + serialNo
// Tractor Operated => only serialNo
const checkStock = async (tx, franchiseId, rows) => {
    for (const r of rows) {
        const keyWhere = {
            franchiseId,
            implementId: r.implementId,
        };
        if (r.operationType === "Self Operated") {
            if (r.chassisNo)
                keyWhere.chassisNo = r.chassisNo;
            if (r.engineNo)
                keyWhere.engineNo = r.engineNo;
        }
        if (r.serialNo)
            keyWhere.serialNo = r.serialNo;
        const bought = await tx.implementPurchaseItem.aggregate({
            where: { ...keyWhere, status: "Inward" },
            _sum: { qty: true },
        });
        const sold = await tx.implementSaleItem.aggregate({
            where: keyWhere,
            _sum: { qty: true },
        });
        const need = rows
            .filter((x) => x.implementId === r.implementId &&
            (x.serialNo || "") === (r.serialNo || "") &&
            (x.chassisNo || "") === (r.chassisNo || "") &&
            (x.engineNo || "") === (r.engineNo || ""))
            .reduce((s, x) => s + x.qty, 0);
        const available = Number(bought._sum.qty || 0) - Number(sold._sum.qty || 0);
        if (need > available)
            throw new SaleError(`Serial ${r.serialNo ?? r.chassisNo ?? ""}: only ${available} qty available`);
    }
};
const splitGst = async (tx, franchiseId, companyId, accountId, totalGst) => {
    const company = await tx.company.findUnique({ where: { id: companyId } });
    const party = await tx.account.findFirst({
        where: { id: accountId, franchiseId },
    });
    if (!company?.stateCode || !party?.stateCode)
        throw new SaleError("State is missing for the company or party");
    if (company.stateCode !== party.stateCode)
        return { cgst: 0, sgst: 0, igst: totalGst };
    const cgst = round(totalGst / 2);
    return { cgst, sgst: round(totalGst - cgst), igst: 0 };
};
const adjustAccount = async (tx, franchiseId, accountId, debit) => {
    if (!accountId)
        return;
    const acc = await tx.account.findFirst({
        where: { id: accountId, franchiseId },
    });
    if (!acc)
        throw new SaleError("Account not found", 404);
    if (!debit)
        return;
    const current = Number(acc.closingBalance || 0);
    const next = round((acc.drCr === "Cr" ? -current : current) + debit);
    await tx.account.update({
        where: { id: accountId },
        data: { closingBalance: Math.abs(next), drCr: next < 0 ? "Cr" : "Dr" },
    });
};
const postAccounts = async (tx, franchiseId, sale, sign) => {
    const entries = [
        [sale.accountId, sale.pendingAmount],
        [sale.cashAccountId, sale.cashAmount],
        [sale.bankAccountId, sale.bankAmount],
    ];
    for (const [accountId, amount] of entries) {
        await adjustAccount(tx, franchiseId, accountId, sign * Number(amount));
    }
};
const syncReceipts = async (tx, franchiseId, sale) => {
    const where = { implementSaleId: sale.id, franchiseId };
    const oldCash = await tx.cashReceipt.findFirst({ where });
    const oldBank = await tx.bankReceipt.findFirst({ where });
    await tx.cashReceipt.deleteMany({ where });
    await tx.bankReceipt.deleteMany({ where });
    const common = {
        companyId: sale.companyId,
        financialYearId: sale.financialYearId,
        date: sale.salesDate ?? new Date(),
        oppAccountId: sale.accountId,
        narration: `Implement Sale ${sale.salesBillNo}`,
        createdBy: sale.createdBy,
        createdType: "FRANCHISE",
        franchiseId,
        implementSaleId: sale.id,
    };
    if (Number(sale.cashAmount) > 0) {
        await tx.cashReceipt.create({
            data: {
                ...common,
                type: "BTCR",
                cashAccountId: sale.cashAccountId,
                amount: Number(sale.cashAmount),
                voucherNo: oldCash?.voucherNo ??
                    (await generateFranchiseCashReceiptVoucher(sale.companyId, sale.financialYearId, franchiseId)),
            },
        });
    }
    if (Number(sale.bankAmount) > 0) {
        await tx.bankReceipt.create({
            data: {
                ...common,
                type: "BTBR",
                bankAccountId: sale.bankAccountId,
                amount: Number(sale.bankAmount),
                paymentType: sale.paymentMode || "CHEQUE",
                chequeNo: sale.chequeNo,
                chequeDate: sale.chequeDate,
                chequeClearDate: sale.clearDate,
                voucherNo: oldBank?.voucherNo ??
                    (await generateFranchiseBankReceiptVoucher(sale.companyId, sale.financialYearId, franchiseId)),
            },
        });
    }
};
const handleError = (res, error, fallback) => {
    if (error instanceof SaleError)
        return sendError(res, error.status, error.message);
    if (error.code === "P2002")
        return sendError(res, 400, "Invoice No already exists");
    if (error.code === "P2034")
        return sendError(res, 409, "Stock is being updated, please try again");
    console.error(fallback, error);
    return sendError(res, 500, fallback);
};
export const getImplementSaleBillNo = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const companyId = Number(req.query.companyId);
        const financialYearId = Number(req.query.financialYearId);
        if (!companyId || !financialYearId)
            return sendError(res, 400, "Company and financial year are required");
        const billNo = await generateFranchiseImplementSaleBillNo(companyId, financialYearId, franchiseId);
        return res.json({ success: true, billNo });
    }
    catch (error) {
        return handleError(res, error, "Failed to generate bill no");
    }
};
export const createImplementSale = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const { data, rows } = buildSale(req.body);
        const companyId = Number(req.body.companyId);
        const financialYearId = Number(req.body.financialYearId);
        if (!companyId || !financialYearId)
            throw new SaleError("Company and financial year are required");
        const saveSale = () => prisma.$transaction(async (tx) => {
            await checkStock(tx, franchiseId, rows);
            const salesBillNo = await generateFranchiseImplementSaleBillNo(companyId, financialYearId, franchiseId, tx);
            const gst = await splitGst(tx, franchiseId, companyId, data.accountId, data.totalGst);
            const created = await tx.implementSale.create({
                data: {
                    ...data,
                    ...gst,
                    salesBillNo,
                    franchiseId,
                    companyId,
                    financialYearId,
                    createdBy: req.franchise?.name || "Franchise",
                    createdType: "FRANCHISE",
                    items: { create: rows.map((r) => ({ ...r, franchiseId })) },
                },
                include: { items: true },
            });
            await postAccounts(tx, franchiseId, created, 1);
            await syncReceipts(tx, franchiseId, created);
            return created;
        }, { isolationLevel: "Serializable", timeout: 15000 });
        for (let attempt = 1;; attempt++) {
            try {
                const sale = await saveSale();
                return res.status(201).json({ success: true, data: sale });
            }
            catch (error) {
                const retryable = error.code === "P2034" || error.code === "P2002";
                if (!retryable || attempt >= 3)
                    throw error;
            }
        }
    }
    catch (error) {
        return handleError(res, error, "Failed to create implement sale");
    }
};
export const updateImplementSale = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const { data, rows } = buildSale(req.body);
        const sale = await prisma.$transaction(async (tx) => {
            const existing = await tx.implementSale.findFirst({
                where: { id, franchiseId },
            });
            if (!existing)
                throw new SaleError("Implement sale not found", 404);
            await postAccounts(tx, franchiseId, existing, -1);
            await tx.implementSaleItem.deleteMany({ where: { saleId: id } });
            await checkStock(tx, franchiseId, rows);
            const gst = await splitGst(tx, franchiseId, existing.companyId, data.accountId, data.totalGst);
            const updated = await tx.implementSale.update({
                where: { id },
                data: {
                    ...data,
                    ...gst,
                    items: { create: rows.map((r) => ({ ...r, franchiseId })) },
                },
                include: { items: true },
            });
            await postAccounts(tx, franchiseId, updated, 1);
            await syncReceipts(tx, franchiseId, updated);
            return updated;
        }, { isolationLevel: "Serializable", timeout: 15000 });
        return res.json({ success: true, data: sale });
    }
    catch (error) {
        return handleError(res, error, "Failed to update implement sale");
    }
};
export const getImplementSales = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const sales = await prisma.implementSale.findMany({
            where: { franchiseId },
            include: { items: true },
            orderBy: { id: "desc" },
        });
        const accounts = await prisma.account.findMany({
            where: { franchiseId, id: { in: sales.map((s) => s.accountId) } },
        });
        const data = sales.map((s) => ({
            ...s,
            account: accounts.find((a) => a.id === s.accountId) || null,
        }));
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error, "Failed to fetch implement sales");
    }
};
export const getImplementSaleById = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const sale = await prisma.implementSale.findFirst({
            where: { id, franchiseId },
            include: { items: true },
        });
        if (!sale)
            return sendError(res, 404, "Implement sale not found");
        const ids = [sale.accountId, sale.cashAccountId, sale.bankAccountId].filter((x) => !!x);
        const accounts = await prisma.account.findMany({
            where: { franchiseId, id: { in: ids } },
        });
        const find = (accId) => accounts.find((a) => a.id === accId) || null;
        return res.json({
            success: true,
            data: {
                ...sale,
                account: find(sale.accountId),
                cashAccount: find(sale.cashAccountId),
                bankAccount: find(sale.bankAccountId),
            },
        });
    }
    catch (error) {
        return handleError(res, error, "Failed to fetch implement sale");
    }
};
export const deleteImplementSale = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        await prisma.$transaction(async (tx) => {
            const existing = await tx.implementSale.findFirst({
                where: { id, franchiseId },
            });
            if (!existing)
                throw new SaleError("Implement sale not found", 404);
            await postAccounts(tx, franchiseId, existing, -1);
            const where = { implementSaleId: id, franchiseId };
            await tx.cashReceipt.deleteMany({ where });
            await tx.bankReceipt.deleteMany({ where });
            await tx.implementSale.delete({ where: { id } });
        });
        return res.json({ success: true, message: "Implement sale deleted" });
    }
    catch (error) {
        return handleError(res, error, "Failed to delete implement sale");
    }
};
export const getAvailableImplementStock = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const saleId = Number(req.query.saleId) || 0;
        const bought = await prisma.implementPurchaseItem.findMany({
            where: { franchiseId, status: "Inward" },
            select: {
                implementId: true,
                operationType: true,
                chassisNo: true,
                engineNo: true,
                serialNo: true,
                qty: true,
            },
        });
        const sold = await prisma.implementSaleItem.findMany({
            where: { franchiseId, saleId: { not: saleId } },
            select: {
                implementId: true,
                operationType: true,
                chassisNo: true,
                engineNo: true,
                serialNo: true,
                qty: true,
            },
        });
        const keyOf = (r) => `${r.implementId}|${r.operationType || ""}|${r.chassisNo || ""}|${r.engineNo || ""}|${r.serialNo || ""}`;
        const stock = new Map();
        for (const p of bought) {
            if (!p.implementId)
                continue;
            const key = keyOf(p);
            const row = stock.get(key) || {
                implementId: p.implementId,
                operationType: p.operationType || "",
                chassisNo: p.chassisNo || "",
                engineNo: p.engineNo || "",
                serialNo: p.serialNo || "",
                availableQty: 0,
            };
            row.availableQty += Number(p.qty || 0);
            stock.set(key, row);
        }
        for (const s of sold) {
            const row = stock.get(keyOf(s));
            if (row)
                row.availableQty -= Number(s.qty || 0);
        }
        const data = [...stock.values()].filter((r) => r.availableQty > 0);
        return res.json({ success: true, data });
    }
    catch (error) {
        return handleError(res, error, "Failed to fetch implement stock");
    }
};
//# sourceMappingURL=implementSales.js.map