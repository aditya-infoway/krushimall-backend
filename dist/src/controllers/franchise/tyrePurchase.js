import prisma from "../../lib/prisma.js";
import { generateFranchiseTyreBillNo } from "../../utils/generateFranchiseTyreBillNo.js";
import { generateFranchiseCashPaymentVoucher } from "../../utils/generateFranchiseCashPaymentVoucher.js";
import { generateFranchiseBankPaymentVoucher } from "../../utils/generateFranchiseBankPaymentVoucher.js";
import { getFranchiseId, sendError, parseId } from "./utils.js";
const NON_EMPLOYEE_ROLES = ["ADMIN", "SUPERADMIN", "BRANCH"];
const getCreatorInfo = (user) => ({
    role: "FRANCHISE",
    name: user?.name || "Franchise",
    createdById: null,
});
const parseDate = (value) => {
    if (!value)
        return null;
    if (typeof value === "string" && value.includes("-")) {
        const parts = value.split("-");
        if (parts[0].length === 4) {
            const d = new Date(value);
            return isNaN(d.getTime()) ? null : d;
        }
        const [day, month, year] = parts;
        const d = new Date(`${year}-${month}-${day}`);
        return isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
};
// ================= CREATE =================
export const createTyrePurchase = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const { companyId, financialYearId, accountId, purchaseDate, purchaseBillNo, purchaseLocation, dueDate, terms, narration, cashAccountId, bankAccountId, paymentMode, chequeNo, chequeDate, clearDate, bankNarration, freightCharge, insurance, otherCharge, roundAmount, totalQty, totalAmount, cgst, sgst, igst, grandTotal, items, } = req.body;
        const purchaseAmount = Number(grandTotal || 0);
        if (purchaseAmount <= 0)
            return sendError(res, 400, "Purchase amount must be greater than zero");
        // Company ownership check
        // Party account
        const party = await prisma.account.findFirst({
            where: { id: Number(accountId), franchiseId },
        });
        if (!party)
            return sendError(res, 404, "Selected party account not found");
        // Cash balance check
        if (terms?.toLowerCase() === "cash") {
            if (!cashAccountId)
                return sendError(res, 400, "Please select a cash account");
            const cashAccount = await prisma.account.findFirst({
                where: { id: Number(cashAccountId), franchiseId },
            });
            if (!cashAccount)
                return sendError(res, 404, "Selected cash account was not found");
            const availableBalance = cashAccount.drCr === "Dr" ? Number(cashAccount.closingBalance || 0) : 0;
            if (availableBalance < purchaseAmount)
                return sendError(res, 400, `Insufficient balance in ${cashAccount.accountName}`);
        }
        // Bank balance check
        if (terms?.toLowerCase() === "bank") {
            if (!bankAccountId)
                return sendError(res, 400, "Please select a bank account");
            const bankAccount = await prisma.account.findFirst({
                where: { id: Number(bankAccountId), franchiseId },
            });
            if (!bankAccount)
                return sendError(res, 404, "Selected bank account was not found");
            const availableBalance = bankAccount.drCr === "Dr" ? Number(bankAccount.closingBalance || 0) : 0;
            if (availableBalance < purchaseAmount)
                return sendError(res, 400, `Insufficient balance in ${bankAccount.accountName}`);
        }
        // Validate tyreItemIds belong to franchise
        for (const item of items || []) {
            if (item.tyreItemId) {
                const ti = await prisma.tyreItem.findFirst({
                    where: { id: Number(item.tyreItemId), franchiseId },
                    select: { id: true },
                });
                if (!ti)
                    return sendError(res, 400, `Tyre item ${item.tyreItemId} not found for this franchise`);
            }
        }
        // Duplicate serials check
        const seenSerials = new Set();
        for (const item of items || []) {
            if (item.serialNo) {
                const s = String(item.serialNo).trim();
                if (!s)
                    continue;
                if (seenSerials.has(s))
                    return sendError(res, 400, `Duplicate serial number "${s}" within this purchase`);
                seenSerials.add(s);
            }
        }
        // After
        const billNo = await generateFranchiseTyreBillNo(Number(companyId), Number(financialYearId), franchiseId);
        const { role, name, createdById } = getCreatorInfo(req.franchise);
        const purchase = await prisma.tyrePurchase.create({
            data: {
                companyId: Number(companyId),
                financialYearId: Number(financialYearId),
                billNo,
                accountId: Number(accountId),
                purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
                purchaseBillNo,
                purchaseLocation,
                createdById,
                createdBy: name,
                createdType: role,
                dueDate: dueDate ? new Date(dueDate) : null,
                terms,
                narration,
                cashAccountId: cashAccountId ? Number(cashAccountId) : null,
                bankAccountId: bankAccountId ? Number(bankAccountId) : null,
                paymentMode,
                chequeNo,
                chequeDate: chequeDate ? new Date(chequeDate) : null,
                clearDate: clearDate ? new Date(clearDate) : null,
                bankNarration,
                freightCharge: Number(freightCharge || 0),
                insurance: Number(insurance || 0),
                otherCharge: Number(otherCharge || 0),
                roundAmount: Number(roundAmount || 0),
                totalQty: Number(totalQty || 0),
                totalAmount: Number(totalAmount || 0),
                cgst: Number(cgst || 0),
                sgst: Number(sgst || 0),
                igst: Number(igst || 0),
                grandTotal: Number(grandTotal || 0),
                status: "NOT_VERIFY",
                franchiseId,
                items: {
                    create: items?.map((item) => ({
                        tyreItemId: item.tyreItemId ? Number(item.tyreItemId) : null,
                        itemName: item.itemName || item.item || "",
                        itemCode: item.itemCode || "",
                        shortName: item.shortName || null,
                        hsnCode: item.hsnCode || null,
                        taxSlab: item.taxSlab || null,
                        tyreType: item.tyreType || null,
                        construction: item.construction || null,
                        tyreSize: item.tyreSize || null,
                        tyreWidth: item.tyreWidth || null,
                        aspectRatio: item.aspectRatio || null,
                        rimDiameter: item.rimDiameter || null,
                        plyRating: item.plyRating || null,
                        loadIndex: item.loadIndex || null,
                        speedRating: item.speedRating || null,
                        tyrePosition: item.tyrePosition || null,
                        treadPattern: item.treadPattern || null,
                        vehicleVariant: item.vehicleVariant || null,
                        warrantyMonths: item.warrantyMonths
                            ? Number(item.warrantyMonths)
                            : null,
                        warrantyKm: item.warrantyKm ? Number(item.warrantyKm) : null,
                        qty: Number(item.qty),
                        ratePer: Number(item.ratePer),
                        gstPercent: Number(item.gstPercent),
                        amount: Number(item.amount),
                        serialNo: item.serialNo ? String(item.serialNo).trim() : null,
                        franchiseId,
                    })) || [],
                },
            },
            include: { account: true, items: true },
        });
        // Credit account update
        if (terms?.toLowerCase() === "credit" && accountId) {
            const currentBalance = Number(party.closingBalance || 0);
            const creditAmount = Number(grandTotal || 0);
            let closingBalance = currentBalance;
            let balanceType = party.drCr;
            if (balanceType === "Cr")
                closingBalance += creditAmount;
            else if (currentBalance >= creditAmount)
                closingBalance -= creditAmount;
            else {
                closingBalance = creditAmount - currentBalance;
                balanceType = "Cr";
            }
            await prisma.account.update({
                where: { id: Number(accountId) },
                data: { closingBalance, drCr: balanceType },
            });
        }
        else if (terms?.toLowerCase() === "cash" && cashAccountId) {
            const acct = await prisma.account.findFirst({
                where: { id: Number(cashAccountId), franchiseId },
            });
            if (acct) {
                await prisma.account.update({
                    where: { id: Number(cashAccountId) },
                    data: {
                        closingBalance: Number(acct.closingBalance || 0) - Number(grandTotal),
                        drCr: "Dr",
                    },
                });
            }
        }
        else if (terms?.toLowerCase() === "bank" && bankAccountId) {
            const acct = await prisma.account.findFirst({
                where: { id: Number(bankAccountId), franchiseId },
            });
            if (acct) {
                await prisma.account.update({
                    where: { id: Number(bankAccountId) },
                    data: {
                        closingBalance: Number(acct.closingBalance || 0) - Number(grandTotal),
                        drCr: "Dr",
                    },
                });
            }
        }
        // Cash voucher (TYCP)
        if (terms?.toLowerCase() === "cash" && cashAccountId) {
            const voucherNo = await generateFranchiseCashPaymentVoucher(Number(companyId), Number(financialYearId), franchiseId);
            await prisma.cashPayment.create({
                data: {
                    companyId: Number(companyId),
                    financialYearId: Number(financialYearId),
                    voucherNo,
                    type: "TYCP",
                    date: purchase.purchaseDate ?? new Date(),
                    cashAccountId: Number(cashAccountId),
                    oppAccountId: Number(accountId),
                    tyrePurchaseId: purchase.id,
                    amount: Number(grandTotal),
                    narration: narration || "",
                    createdBy: name,
                    createdType: role,
                    franchiseId,
                },
            });
        }
        // Bank voucher (TYBP)
        if (terms?.toLowerCase() === "bank" && bankAccountId) {
            const voucherNo = await generateFranchiseBankPaymentVoucher(Number(companyId), Number(financialYearId), franchiseId);
            await prisma.bankPayment.create({
                data: {
                    companyId: Number(companyId),
                    financialYearId: Number(financialYearId),
                    voucherNo,
                    type: "TYBP",
                    date: purchase.purchaseDate ?? new Date(),
                    bankAccountId: Number(bankAccountId),
                    oppAccountId: Number(accountId),
                    tyrePurchaseId: purchase.id,
                    amount: Number(grandTotal),
                    paymentMode: paymentMode || null,
                    chequeNo: chequeNo || null,
                    chequeDate: chequeDate ? new Date(chequeDate) : null,
                    clearDate: clearDate ? new Date(clearDate) : null,
                    narration: narration || "",
                    createdBy: name,
                    createdType: role,
                    franchiseId,
                },
            });
        }
        return res.status(201).json({
            success: true,
            data: purchase,
            message: "Tyre purchase created successfully",
        });
    }
    catch (error) {
        console.error("CREATE TYRE PURCHASE ERROR:", error);
        if (error.code === "P2002") {
            const target = error.meta?.target || [];
            if (String(target).includes("serialNo"))
                return sendError(res, 400, "Duplicate tyre serial number within this purchase");
            return sendError(res, 400, "Duplicate value already exists");
        }
        return sendError(res, 500, "Failed to create tyre purchase");
    }
};
// ================= UPDATE =================
export const updateTyrePurchase = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.tyrePurchase.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Tyre purchase not found");
        const { accountId, purchaseDate, purchaseBillNo, purchaseLocation, dueDate, terms, narration, cashAccountId, bankAccountId, paymentMode, chequeNo, chequeDate, clearDate, bankNarration, freightCharge, insurance, otherCharge, roundAmount, totalQty, totalAmount, cgst, sgst, igst, grandTotal, items, } = req.body;
        const party = await prisma.account.findFirst({
            where: { id: Number(accountId), franchiseId },
        });
        if (!party)
            return sendError(res, 404, "Selected party account not found");
        const seenSerials = new Set();
        for (const item of items || []) {
            if (item.serialNo) {
                const s = String(item.serialNo).trim();
                if (!s)
                    continue;
                if (seenSerials.has(s))
                    return sendError(res, 400, `Duplicate serial number "${s}" within this purchase`);
                seenSerials.add(s);
            }
        }
        const oldItems = await prisma.tyrePurchaseItem.findMany({
            where: { purchaseId: id, status: "Inward" },
        });
        const keyOf = (tyreItemId, serialNo) => `${Number(tyreItemId)}|${String(serialNo || "").trim()}`;
        // A tyre that is already sold cannot be removed or changed
        const newKeys = new Set((items || []).map((i) => keyOf(i.tyreItemId, i.serialNo)));
        for (const old of oldItems) {
            if (newKeys.has(keyOf(old.tyreItemId, old.serialNo)))
                continue;
            const sold = await prisma.tyreSaleItem.findFirst({
                where: {
                    franchiseId,
                    tyreItemId: Number(old.tyreItemId),
                    serialNo: old.serialNo || "",
                },
            });
            if (sold)
                return sendError(res, 400, `Serial ${old.serialNo} is already sold and cannot be removed or changed`);
        }
        const inwarded = new Map(oldItems.map((i) => [
            keyOf(i.tyreItemId, i.serialNo),
            {
                status: i.status,
                location: i.location,
                grnNumber: i.grnNumber,
                grnDate: i.grnDate,
                grnRecordDate: i.grnRecordDate,
                createdById: i.createdById,
                createdBy: i.createdBy,
                createdType: i.createdType,
            },
        ]));
        const updated = await prisma.tyrePurchase.update({
            where: { id },
            data: {
                accountId: Number(accountId),
                purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
                purchaseBillNo,
                purchaseLocation,
                dueDate: dueDate ? new Date(dueDate) : null,
                terms,
                narration,
                cashAccountId: cashAccountId ? Number(cashAccountId) : null,
                bankAccountId: bankAccountId ? Number(bankAccountId) : null,
                paymentMode,
                chequeNo,
                chequeDate: chequeDate ? new Date(chequeDate) : null,
                clearDate: clearDate ? new Date(clearDate) : null,
                bankNarration,
                freightCharge: Number(freightCharge || 0),
                insurance: Number(insurance || 0),
                otherCharge: Number(otherCharge || 0),
                roundAmount: Number(roundAmount || 0),
                totalQty: Number(totalQty || 0),
                totalAmount: Number(totalAmount || 0),
                cgst: Number(cgst || 0),
                sgst: Number(sgst || 0),
                igst: Number(igst || 0),
                grandTotal: Number(grandTotal || 0),
                items: {
                    deleteMany: {},
                    create: items.map((item) => ({
                        tyreItemId: item.tyreItemId ? Number(item.tyreItemId) : null,
                        itemName: item.itemName || item.item || "",
                        itemCode: item.itemCode || "",
                        shortName: item.shortName || null,
                        hsnCode: item.hsnCode || null,
                        taxSlab: item.taxSlab || null,
                        tyreType: item.tyreType || null,
                        construction: item.construction || null,
                        tyreSize: item.tyreSize || null,
                        tyreWidth: item.tyreWidth || null,
                        aspectRatio: item.aspectRatio || null,
                        rimDiameter: item.rimDiameter || null,
                        plyRating: item.plyRating || null,
                        loadIndex: item.loadIndex || null,
                        speedRating: item.speedRating || null,
                        tyrePosition: item.tyrePosition || null,
                        treadPattern: item.treadPattern || null,
                        vehicleVariant: item.vehicleVariant || null,
                        warrantyMonths: item.warrantyMonths
                            ? Number(item.warrantyMonths)
                            : null,
                        warrantyKm: item.warrantyKm ? Number(item.warrantyKm) : null,
                        qty: Number(item.qty),
                        ratePer: Number(item.ratePer),
                        gstPercent: Number(item.gstPercent),
                        amount: Number(item.amount),
                        serialNo: item.serialNo ? String(item.serialNo).trim() : null,
                        franchiseId,
                        ...inwarded.get(keyOf(item.tyreItemId, item.serialNo)),
                    })),
                },
            },
            include: { account: true, items: true },
        });
        return res.json({
            success: true,
            data: updated,
            message: "Tyre purchase updated successfully",
        });
    }
    catch (error) {
        console.error("UPDATE TYRE PURCHASE ERROR:", error);
        return sendError(res, 500, "Update failed");
    }
};
// ================= VERIFY =================
export const verifyTyrePurchase = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.tyrePurchase.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Tyre purchase not found");
        await prisma.tyrePurchase.update({
            where: { id },
            data: { status: "VERIFY" },
        });
        return res.json({
            success: true,
            message: "Tyre purchase verified successfully",
        });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Verification failed");
    }
};
// ================= LIST =================
export const getTyrePurchases = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const purchases = await prisma.tyrePurchase.findMany({
            where: { franchiseId },
            include: {
                account: true,
                items: true,
                employee: { select: { id: true, employeeName: true } },
            },
            orderBy: { id: "desc" },
        });
        const data = purchases.map((p) => {
            const totalItems = p.items.length;
            const inwardItems = p.items.filter((i) => i.status === "Inward").length;
            return {
                ...p,
                createdBy: p.createdBy,
                verified: p.status === "VERIFY",
                allInward: totalItems > 0 && totalItems === inwardItems,
            };
        });
        return res.json({ success: true, data });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Failed to fetch tyre purchases");
    }
};
// ================= BY ID =================
export const getTyrePurchaseById = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const purchase = await prisma.tyrePurchase.findFirst({
            where: { id, franchiseId },
            include: {
                account: true,
                items: true,
                employee: { select: { id: true, employeeName: true } },
            },
        });
        if (!purchase)
            return sendError(res, 404, "Tyre purchase not found");
        return res.json({
            success: true,
            data: {
                ...purchase,
                transportSaved: !!purchase.transporterName &&
                    !!purchase.mobileNumber &&
                    !!purchase.vehicleNumber,
            },
        });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Failed to fetch tyre purchase");
    }
};
// ================= DELETE =================
export const deleteTyrePurchase = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.tyrePurchase.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Tyre purchase not found");
        await prisma.tyrePurchase.delete({ where: { id } });
        return res.json({
            success: true,
            message: "Tyre purchase deleted successfully",
        });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Failed to delete tyre purchase");
    }
};
// ================= BILL NO =================
export const getTyrePurchaseBillNo = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const companyId = Number(req.query.companyId);
        const financialYearId = Number(req.query.financialYearId);
        if (!companyId || !financialYearId)
            return sendError(res, 400, "companyId and financialYearId are required");
        // After
        const billNo = await generateFranchiseTyreBillNo(Number(companyId), Number(financialYearId), franchiseId);
        return res.json({ success: true, billNo });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Failed to generate bill no");
    }
};
// ================= INWARD / GRN =================
export const submitTyrePurchaseItemInward = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.tyrePurchaseItem.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Tyre purchase item not found");
        const { role, name, createdById } = getCreatorInfo(req.franchise);
        const { location, grnNumber, grnDate, grnRecordDate } = req.body;
        const item = await prisma.tyrePurchaseItem.update({
            where: { id },
            data: {
                location,
                grnNumber,
                grnDate: parseDate(grnDate),
                grnRecordDate: parseDate(grnRecordDate),
                status: "Inward",
                createdById,
                createdBy: name,
                createdType: role,
            },
        });
        return res.json({
            success: true,
            data: item,
            message: "Inward saved successfully",
        });
    }
    catch (err) {
        console.error(err);
        return sendError(res, 500, "Failed to save inward");
    }
};
// ================= TRANSPORT =================
export const saveTyrePurchaseTransport = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.tyrePurchase.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Tyre purchase not found");
        const { transporterName, mobileNumber, vehicleNumber, driverName } = req.body;
        const purchase = await prisma.tyrePurchase.update({
            where: { id },
            data: { transporterName, mobileNumber, vehicleNumber, driverName },
        });
        return res.json({
            success: true,
            data: purchase,
            message: "Transport details saved successfully",
        });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Failed to save transport details");
    }
};
export const getTyrePurchaseTransport = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const purchase = await prisma.tyrePurchase.findFirst({
            where: { id, franchiseId },
            select: {
                transporterName: true,
                mobileNumber: true,
                vehicleNumber: true,
                driverName: true,
            },
        });
        return res.json({ success: true, data: purchase });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Failed");
    }
};
// ================= TYRE STOCK INVENTORY =================
export const getTyreStockInventory = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const items = await prisma.tyreItem.findMany({
            where: { franchiseId },
            orderBy: { id: "desc" },
            include: { tyreBrand: true },
        });
        const purchaseItems = await prisma.tyrePurchaseItem.findMany({
            where: { status: "Inward", franchiseId },
            select: { tyreItemId: true, qty: true },
        });
        const inwardMap = new Map();
        purchaseItems.forEach((pi) => {
            if (!pi.tyreItemId)
                return;
            inwardMap.set(pi.tyreItemId, (inwardMap.get(pi.tyreItemId) || 0) + Number(pi.qty || 0));
        });
        const soldItems = await prisma.tyreSaleItem.groupBy({
            by: ["tyreItemId"],
            where: { franchiseId },
            _sum: { qty: true },
        });
        const soldMap = new Map(soldItems.map((s) => [s.tyreItemId, Number(s._sum.qty || 0)]));
        const data = items.map((item) => {
            const inwardQty = inwardMap.get(item.id) || 0;
            const opStock = Number(item.openingStock || 0);
            const outwardQty = soldMap.get(item.id) || 0;
            return {
                id: item.id,
                itemName: item.tyreName,
                codeNo: item.itemCode,
                hsnCode: item.hsnCode || "",
                group: item.tyreType || "",
                taxSlab: Number(item.taxSlab || 0),
                purchasePrice: Number(item.purchasePrice || 0),
                salesPrice: Number(item.salesPrice || 0),
                mrp: Number(item.mrp || 0),
                opStock,
                inwardQty,
                outwardQty,
                currentStock: opStock + inwardQty - outwardQty,
                unit: item.unit || "PCS",
                brand: item.tyreBrand?.brandName || "",
                status: item.status,
            };
        });
        return res.json({ success: true, data });
    }
    catch (error) {
        console.error("TYRE STOCK INVENTORY ERROR:", error);
        return sendError(res, 500, "Failed to fetch tyre stock inventory");
    }
};
// ================= TYRE STOCK HISTORY =================
export const getTyreStockHistory = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const item = await prisma.tyreItem.findFirst({
            where: { id, franchiseId },
            include: { tyreBrand: true },
        });
        if (!item)
            return sendError(res, 404, "Tyre item not found");
        const purchaseItems = await prisma.tyrePurchaseItem.findMany({
            where: { tyreItemId: id, status: "Inward", franchiseId },
            include: {
                purchase: { include: { account: { select: { accountName: true } } } },
            },
            orderBy: { updatedAt: "asc" },
        });
        const history = [];
        if (Number(item.openingStock || 0) > 0) {
            history.push({
                date: item.createdAt,
                type: "OPENING STOCK",
                partyName: "-",
                reference: "-",
                qtyIn: Number(item.openingStock),
                qtyOut: 0,
                billAmount: 0,
                createdBy: "-",
            });
        }
        purchaseItems.forEach((pi) => {
            history.push({
                date: pi.grnRecordDate || pi.grnDate || pi.updatedAt,
                type: "PURCHASE INWARD",
                partyName: pi.purchase?.account?.accountName || "-",
                reference: pi.purchase?.billNo || "-",
                qtyIn: Number(pi.qty || 0),
                qtyOut: 0,
                billAmount: Number(pi.amount || 0),
                createdBy: pi.createdBy || "-",
            });
        });
        const saleItems = await prisma.tyreSaleItem.findMany({
            where: { tyreItemId: id, franchiseId },
            include: { sale: true },
        });
        const parties = await prisma.account.findMany({
            where: {
                franchiseId,
                id: { in: saleItems.map((s) => s.sale.accountId) },
            },
        });
        saleItems.forEach((si) => {
            history.push({
                date: si.sale.salesDate || si.sale.createdAt,
                type: "SALES OUTWARD",
                partyName: parties.find((p) => p.id === si.sale.accountId)?.accountName || "-",
                reference: si.sale.salesBillNo,
                qtyIn: 0,
                qtyOut: Number(si.qty),
                billAmount: Number(si.amount),
                createdBy: si.sale.createdBy || "-",
            });
        });
        history.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        return res.json({
            success: true,
            itemName: item.tyreName,
            codeNo: item.itemCode,
            group: item.tyreType || "-",
            brand: item.tyreBrand?.brandName || "-",
            history,
        });
    }
    catch (error) {
        console.error("TYRE STOCK HISTORY ERROR:", error);
        return sendError(res, 500, "Failed to fetch tyre stock history");
    }
};
// ================= AVAILABLE SERIALS =================
export const getTyreItemSerials = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const purchased = await prisma.tyrePurchaseItem.findMany({
            where: { tyreItemId: id, franchiseId, status: "Inward" },
            select: { serialNo: true, qty: true },
        });
        // Model name apne schema se match karo
        const sold = await prisma.tyreSaleItem.findMany({
            where: { tyreItemId: id, franchiseId },
            select: { serialNo: true, qty: true },
        });
        const stock = new Map();
        for (const p of purchased) {
            if (!p.serialNo)
                continue;
            stock.set(p.serialNo, (stock.get(p.serialNo) || 0) + Number(p.qty || 0));
        }
        for (const s of sold) {
            if (!s.serialNo || !stock.has(s.serialNo))
                continue;
            stock.set(s.serialNo, stock.get(s.serialNo) - Number(s.qty || 0));
        }
        const data = Array.from(stock, ([serialNo, availableQty]) => ({
            serialNo,
            availableQty,
        }));
        return res.json({ success: true, data });
    }
    catch (error) {
        console.error("TYRE SERIALS ERROR:", error);
        return sendError(res, 500, "Failed to fetch serial numbers");
    }
};
//# sourceMappingURL=tyrePurchase.js.map