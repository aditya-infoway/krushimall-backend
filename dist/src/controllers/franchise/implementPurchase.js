import prisma from "../../lib/prisma.js";
import { generateFranchiseImplementBillNo } from "../../utils/generateFranchiseImplementBillNo.js";
import { generateFranchiseCashPaymentVoucher } from "../../utils/generateFranchiseCashPaymentVoucher.js";
import { generateFranchiseBankPaymentVoucher } from "../../utils/generateFranchiseBankPaymentVoucher.js";
import { getFranchiseId, sendError, parseId } from "./utils.js";
const NON_EMPLOYEE_ROLES = ["ADMIN", "SUPERADMIN", "BRANCH"];
const getCreatorInfo = (user) => ({
    role: "FRANCHISE",
    name: user?.name || "Franchise",
    createdById: null,
});
const isTractorOperated = (t) => /tractor/i.test(t || "");
const isSelfOperated = (t) => /self/i.test(t || "");
const fmtINR = (n) => n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});
const clean = (v) => {
    const s = v === undefined || v === null ? "" : String(v).trim();
    return s ? s : null;
};
const itemKey = (i) => `${i.implementId ?? ""}|${i.chassisNo ?? ""}|${i.engineNo ?? ""}|${i.serialNo ?? ""}`;
const validateAndNormalizeItems = async (items, franchiseId, excludePurchaseId) => {
    if (!Array.isArray(items) || items.length === 0)
        return { error: "Please add at least one item" };
    if (items.some((i) => !Number(i.implementId)))
        return { error: "Every item must be selected from Implement master" };
    const implementIds = Array.from(new Set(items.map((i) => Number(i.implementId))));
    // Only implements belonging to this franchise
    const implementsDb = await prisma.implement.findMany({
        where: { id: { in: implementIds }, franchiseId },
        include: {
            category: { select: { categoryName: true } },
            brand: { select: { brandName: true } },
            model: { select: { modelName: true } },
            variant: { select: { variantName: true } },
            colour: { select: { colourName: true } },
        },
    });
    const implementMap = new Map(implementsDb.map((m) => [m.id, m]));
    const normalized = [];
    const seen = new Set();
    for (const raw of items) {
        const implementId = Number(raw.implementId);
        const master = implementMap.get(implementId);
        if (!master)
            return {
                error: `Implement not found for item "${raw.item || ""}"`,
            };
        const opType = master.operationType;
        let chassisNo = clean(raw.chassisNo);
        let engineNo = clean(raw.engineNo);
        const serialNo = clean(raw.serialNo);
        const label = `${master.itemName} (${master.itemCode})`;
        if (isTractorOperated(opType)) {
            chassisNo = null;
            engineNo = null;
            if (!serialNo)
                return { error: `Serial No is required for ${label}` };
        }
        else if (isSelfOperated(opType)) {
            if (!chassisNo)
                return { error: `Chassis No is required for ${label}` };
            if (!engineNo)
                return { error: `Engine No is required for ${label}` };
            if (!serialNo)
                return { error: `Serial No is required for ${label}` };
        }
        const keys = [];
        if (chassisNo)
            keys.push(`C:${chassisNo.toLowerCase()}`);
        if (engineNo)
            keys.push(`E:${engineNo.toLowerCase()}`);
        if (serialNo)
            keys.push(`S:${implementId}:${serialNo.toLowerCase()}`);
        for (const k of keys) {
            if (seen.has(k))
                return {
                    error: `Duplicate Chassis/Engine/Serial No in this bill for ${label}`,
                };
            seen.add(k);
        }
        const qty = 1;
        const purchaseRate = Number(raw.pPrice || 0);
        const gstPercent = Number(raw.gstPercent || 0);
        normalized.push({
            implementId,
            operationType: opType,
            itemName: master.itemName,
            itemCode: master.itemCode,
            hsnCode: raw.hsn || master.hsnCode || null,
            unit: raw.unit || master.unit || null,
            taxSlab: String(gstPercent),
            categoryName: master.category?.categoryName || null,
            brandName: master.brand?.brandName || null,
            modelName: master.model?.modelName || null,
            variantName: master.variant?.variantName || null,
            colourName: master.colour?.colourName || null,
            chassisNo,
            engineNo,
            serialNo,
            qty,
            stock: qty,
            purchaseRate,
            gstPercent,
            gstAmount: Number(raw.gstAmount || 0),
            netAmount: Number(raw.netAmount || 0),
        });
    }
    // Duplicate check in DB, scoped to this franchise
    const chassisList = normalized
        .map((i) => i.chassisNo)
        .filter(Boolean);
    const engineList = normalized
        .map((i) => i.engineNo)
        .filter(Boolean);
    const serialList = normalized
        .map((i) => i.serialNo)
        .filter(Boolean);
    const orConditions = [];
    if (chassisList.length)
        orConditions.push({ chassisNo: { in: chassisList } });
    if (engineList.length)
        orConditions.push({ engineNo: { in: engineList } });
    if (serialList.length)
        orConditions.push({ serialNo: { in: serialList } });
    if (orConditions.length) {
        const existing = await prisma.implementPurchaseItem.findMany({
            where: {
                franchiseId,
                ...(excludePurchaseId
                    ? { purchaseId: { not: excludePurchaseId } }
                    : {}),
                OR: orConditions,
            },
            select: {
                implementId: true,
                chassisNo: true,
                engineNo: true,
                serialNo: true,
            },
        });
        for (const n of normalized) {
            for (const e of existing) {
                if (n.chassisNo && e.chassisNo === n.chassisNo)
                    return { error: `Chassis No "${n.chassisNo}" already exists` };
                if (n.engineNo && e.engineNo === n.engineNo)
                    return { error: `Engine No "${n.engineNo}" already exists` };
                if (n.serialNo &&
                    e.serialNo === n.serialNo &&
                    e.implementId === n.implementId)
                    return {
                        error: `Serial No "${n.serialNo}" already exists for ${n.itemName}`,
                    };
            }
        }
    }
    return { items: normalized };
};
// ─────────────────────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────────────────────
export const createImplementPurchase = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const { companyId, financialYearId, accountId, purchaseDate, purchaseBillNo, purchaseLocation, dueDate, terms, narration, cashAccountId, bankAccountId, paymentMode, chequeNo, chequeDate, clearDate, bankNarration, freightCharge, insurance, otherCharge, roundAmount, taxableValue, totalAmount, cgst, sgst, igst, grandTotal, verifyStatus, items, transportName, transportNo, lrNo, transportDate, transportCharge, } = req.body;
        const purchaseAmount = Number(grandTotal || 0);
        if (purchaseAmount <= 0)
            return sendError(res, 400, "Purchase amount must be greater than zero");
        const validated = await validateAndNormalizeItems(items, franchiseId);
        if (validated.error || !validated.items)
            return sendError(res, 400, validated.error || "Invalid items");
        const normalizedItems = validated.items;
        const totalQty = normalizedItems.reduce((s, i) => s + i.qty, 0);
        // Party account must belong to this franchise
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
                return sendError(res, 400, `Insufficient balance in ${cashAccount.accountName}. Available: ₹${fmtINR(availableBalance)}, Required: ₹${fmtINR(purchaseAmount)}`);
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
                return sendError(res, 400, `Insufficient balance in ${bankAccount.accountName}. Available: ₹${fmtINR(availableBalance)}, Required: ₹${fmtINR(purchaseAmount)}`);
        }
        const billNo = await generateFranchiseImplementBillNo(Number(companyId), Number(financialYearId), franchiseId);
        const { role, name, createdById } = getCreatorInfo(req.franchise);
        const purchase = await prisma.implementPurchase.create({
            data: {
                companyId: Number(companyId),
                financialYearId: Number(financialYearId),
                billNo,
                accountId: Number(accountId),
                createdById,
                createdBy: name,
                createdType: role,
                purchaseBillNo,
                purchaseDate: new Date(purchaseDate),
                dueDate: dueDate ? new Date(dueDate) : null,
                purchaseLocation,
                narration,
                terms,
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
                taxableValue: Number(taxableValue || 0),
                totalQty,
                totalAmount: Number(totalAmount || 0),
                cgst: Number(cgst || 0),
                sgst: Number(sgst || 0),
                igst: Number(igst || 0),
                grandTotal: purchaseAmount,
                verifyStatus: verifyStatus || "not_verify",
                transportName: transportName || null,
                transportNo: transportNo || null,
                lrNo: lrNo || null,
                transportDate: transportDate ? new Date(transportDate) : null,
                transportCharge: Number(transportCharge || 0),
                franchiseId,
                items: {
                    create: normalizedItems.map((item) => ({
                        ...item,
                        status: "Pending",
                        franchiseId,
                    })),
                },
            },
            include: { account: true, items: true },
        });
        // Credit account update
        if (terms?.toLowerCase() === "credit" && accountId) {
            const currentBalance = Number(party.closingBalance || 0);
            let closingBalance = currentBalance;
            let balanceType = party.drCr;
            if (balanceType === "Cr")
                closingBalance += purchaseAmount;
            else if (currentBalance >= purchaseAmount)
                closingBalance -= purchaseAmount;
            else {
                closingBalance = purchaseAmount - currentBalance;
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
                        closingBalance: Number(acct.closingBalance || 0) - purchaseAmount,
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
                        closingBalance: Number(acct.closingBalance || 0) - purchaseAmount,
                        drCr: "Dr",
                    },
                });
            }
        }
        // Cash payment voucher
        if (terms?.toLowerCase() === "cash" && cashAccountId) {
            const voucherNo = await generateFranchiseCashPaymentVoucher(Number(companyId), Number(financialYearId), franchiseId);
            await prisma.cashPayment.create({
                data: {
                    companyId: Number(companyId),
                    financialYearId: Number(financialYearId),
                    voucherNo,
                    type: "IPCP",
                    date: purchase.purchaseDate ?? new Date(),
                    cashAccountId: Number(cashAccountId),
                    oppAccountId: Number(accountId),
                    amount: purchaseAmount,
                    narration: narration || "",
                    createdType: role,
                    createdBy: name,
                    franchiseId,
                },
            });
        }
        // Bank payment voucher
        if (terms?.toLowerCase() === "bank" && bankAccountId) {
            const voucherNo = await generateFranchiseBankPaymentVoucher(Number(companyId), Number(financialYearId), franchiseId);
            await prisma.bankPayment.create({
                data: {
                    companyId: Number(companyId),
                    financialYearId: Number(financialYearId),
                    voucherNo,
                    type: "IPBP",
                    date: purchase.purchaseDate ?? new Date(),
                    bankAccountId: Number(bankAccountId),
                    oppAccountId: Number(accountId),
                    amount: purchaseAmount,
                    paymentMode: paymentMode || null,
                    chequeNo: chequeNo || null,
                    chequeDate: chequeDate ? new Date(chequeDate) : null,
                    clearDate: clearDate ? new Date(clearDate) : null,
                    narration: bankNarration || narration || "",
                    createdType: role,
                    createdBy: name,
                    franchiseId,
                },
            });
        }
        return res.status(201).json({
            success: true,
            data: purchase,
            message: "Implement Purchase created successfully",
        });
    }
    catch (error) {
        console.log(error);
        return sendError(res, 500, "Failed to create Implement Purchase");
    }
};
// ─────────────────────────────────────────────────────────────
// GET ALL (franchise-scoped)
// ─────────────────────────────────────────────────────────────
export const getImplementPurchases = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const purchases = await prisma.implementPurchase.findMany({
            where: { franchiseId },
            include: { account: true, items: true },
            orderBy: { id: "desc" },
        });
        const data = purchases.map((purchase) => ({
            ...purchase,
            allItemsInward: purchase.items.length > 0 &&
                purchase.items.every((item) => item.status === "Inward"),
        }));
        return res.json({ success: true, data });
    }
    catch (error) {
        console.log(error);
        return sendError(res, 500, "Failed to fetch implement purchases");
    }
};
// ─────────────────────────────────────────────────────────────
// HISTORY (franchise-scoped, single implement)
// ─────────────────────────────────────────────────────────────
export const getImplementPurchaseHistory = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const implementId = parseId(req.params.implementId);
        if (!implementId)
            return sendError(res, 400, "Invalid implement ID");
        const items = await prisma.implementPurchaseItem.findMany({
            where: { implementId, status: "Inward", franchiseId },
            include: {
                purchase: {
                    select: {
                        id: true,
                        billNo: true,
                        purchaseBillNo: true,
                        purchaseDate: true,
                        verifyStatus: true,
                    },
                },
            },
            orderBy: { inwardDate: "desc" },
        });
        const data = items.map((item) => ({
            id: item.id,
            purchaseId: item.purchase?.id,
            purchaseBillNo: item.purchase?.purchaseBillNo || item.purchase?.billNo || "-",
            billNo: item.purchase?.billNo || "-",
            inwardDate: item.inwardDate,
            chassisNo: item.chassisNo,
            engineNo: item.engineNo,
            serialNo: item.serialNo,
            stock: item.stock ?? item.qty,
            qty: item.qty,
            status: item.status,
        }));
        return res.json({ success: true, data });
    }
    catch (error) {
        console.error("GET IMPLEMENT PURCHASE HISTORY ERROR:", error);
        return sendError(res, 500, "Failed to fetch implement purchase history");
    }
};
// ─────────────────────────────────────────────────────────────
// UPDATE (franchise-scoped)
// ─────────────────────────────────────────────────────────────
export const updateImplementPurchase = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const purchase = await prisma.implementPurchase.findFirst({
            where: { id, franchiseId },
            include: { items: true },
        });
        if (!purchase)
            return sendError(res, 404, "Implement Purchase not found");
        const { accountId, purchaseDate, purchaseBillNo, purchaseLocation, dueDate, terms, narration, cashAccountId, bankAccountId, paymentMode, chequeNo, chequeDate, clearDate, bankNarration, freightCharge, insurance, otherCharge, roundAmount, taxableValue, totalAmount, cgst, sgst, igst, grandTotal, verifyStatus, items, transportName, transportNo, lrNo, transportDate, transportCharge, } = req.body;
        const validated = await validateAndNormalizeItems(items, franchiseId, id);
        if (validated.error || !validated.items)
            return sendError(res, 400, validated.error || "Invalid items");
        const normalizedItems = validated.items;
        const totalQty = normalizedItems.reduce((s, i) => s + i.qty, 0);
        const existingMap = new Map(purchase.items.map((i) => [itemKey(i), i]));
        const newKeys = new Set(normalizedItems.map((i) => itemKey(i)));
        const removedInward = purchase.items.find((i) => i.status === "Inward" && !newKeys.has(itemKey(i)));
        if (removedInward)
            return sendError(res, 400, `Item "${removedInward.itemName}" is already inwarded and cannot be removed`);
        const updatedPurchase = await prisma.$transaction(async (tx) => {
            await tx.implementPurchaseItem.deleteMany({ where: { purchaseId: id } });
            return tx.implementPurchase.update({
                where: { id },
                data: {
                    accountId: Number(accountId),
                    purchaseDate: new Date(purchaseDate),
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
                    taxableValue: Number(taxableValue || 0),
                    totalQty,
                    totalAmount: Number(totalAmount || 0),
                    cgst: Number(cgst || 0),
                    sgst: Number(sgst || 0),
                    igst: Number(igst || 0),
                    grandTotal: Number(grandTotal || 0),
                    verifyStatus,
                    transportName: transportName || null,
                    transportNo: transportNo || null,
                    lrNo: lrNo || null,
                    transportDate: transportDate ? new Date(transportDate) : null,
                    transportCharge: Number(transportCharge || 0),
                    items: {
                        create: normalizedItems.map((item) => {
                            const old = existingMap.get(itemKey(item));
                            return {
                                ...item,
                                franchiseId,
                                status: old?.status || "Pending",
                                inwardById: old?.inwardById ?? null,
                                inwardBy: old?.inwardBy ?? null,
                                inwardType: old?.inwardType ?? null,
                                inwardDate: old?.inwardDate ?? null,
                                inwardLocation: old?.inwardLocation ?? null,
                                grnNumber: old?.grnNumber ?? null,
                                grnDate: old?.grnDate ?? null,
                                grnRecordDate: old?.grnRecordDate ?? null,
                            };
                        }),
                    },
                },
                include: { account: true, items: true },
            });
        });
        return res.json({
            success: true,
            data: updatedPurchase,
            message: "Implement Purchase updated successfully",
        });
    }
    catch (error) {
        console.log(error);
        return sendError(res, 500, "Failed to update Implement Purchase");
    }
};
// ─────────────────────────────────────────────────────────────
// GET BY ID
// ─────────────────────────────────────────────────────────────
export const getImplementPurchaseById = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const purchase = await prisma.implementPurchase.findFirst({
            where: { id, franchiseId },
            include: { account: true, items: true },
        });
        if (!purchase)
            return sendError(res, 404, "Purchase not found");
        return res.json({ success: true, data: purchase });
    }
    catch (error) {
        return sendError(res, 500, "Failed to fetch implement purchase");
    }
};
// ─────────────────────────────────────────────────────────────
// VERIFY
// ─────────────────────────────────────────────────────────────
export const verifyImplementPurchase = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementPurchase.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Purchase not found");
        await prisma.implementPurchase.update({
            where: { id },
            data: { verifyStatus: "verify" },
        });
        return res.json({ success: true });
    }
    catch (error) {
        return sendError(res, 500, "Failed to verify implement purchase");
    }
};
// ─────────────────────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────────────────────
export const deleteImplementPurchase = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementPurchase.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Purchase not found");
        const inwardCount = await prisma.implementPurchaseItem.count({
            where: { purchaseId: id, status: "Inward", franchiseId },
        });
        if (inwardCount > 0)
            return sendError(res, 400, "Cannot delete: some items are already inwarded");
        await prisma.implementPurchase.delete({ where: { id } });
        return res.json({ success: true, message: "Deleted successfully" });
    }
    catch (error) {
        return sendError(res, 500, "Failed to delete implement purchase");
    }
};
// ─────────────────────────────────────────────────────────────
// BILL NO (preview)
// ─────────────────────────────────────────────────────────────
export const getImplementPurchaseBillNo = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const companyId = Number(req.query.companyId);
        const financialYearId = Number(req.query.financialYearId);
        if (!companyId || !financialYearId)
            return sendError(res, 400, "companyId and financialYearId are required");
        const billNo = await generateFranchiseImplementBillNo(companyId, financialYearId, franchiseId);
        return res.json({ success: true, billNo });
    }
    catch (error) {
        return sendError(res, 500, "Failed to generate bill no");
    }
};
// ─────────────────────────────────────────────────────────────
// ITEM INWARD STATUS
// ─────────────────────────────────────────────────────────────
export const updateImplementPurchaseItemStatus = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid id");
        const existing = await prisma.implementPurchaseItem.findFirst({
            where: { id, franchiseId },
        });
        if (!existing)
            return sendError(res, 404, "Implement purchase item not found");
        const { status, location, grnNumber, grnDate, grnRecordDate } = req.body;
        const { role, name, createdById: inwardById, } = getCreatorInfo(req.franchise);
        const updateData = { status };
        if (status === "Inward") {
            updateData.inwardById = inwardById;
            updateData.inwardBy = name;
            updateData.inwardType = role;
            updateData.inwardDate = new Date();
            updateData.inwardLocation = location || null;
            updateData.grnNumber = grnNumber || null;
            updateData.grnDate = grnDate ? new Date(grnDate) : null;
            updateData.grnRecordDate = grnRecordDate ? new Date(grnRecordDate) : null;
        }
        const item = await prisma.implementPurchaseItem.update({
            where: { id },
            data: updateData,
        });
        return res.json({ success: true, data: item });
    }
    catch (error) {
        console.log(error);
        return sendError(res, 500, "Failed to update item status");
    }
};
// ─────────────────────────────────────────────────────────────
// INVENTORY (franchise-scoped)
// ─────────────────────────────────────────────────────────────
export const getImplementInventory = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const purchases = await prisma.implementPurchase.findMany({
            where: { franchiseId },
            include: { account: true, items: true },
            orderBy: { id: "desc" },
        });
        const data = purchases.flatMap((purchase) => purchase.items.map((item) => {
            const inwardDate = item.inwardDate;
            const ageDay = inwardDate
                ? Math.floor((Date.now() - new Date(inwardDate).getTime()) /
                    (1000 * 60 * 60 * 24))
                : 0;
            return {
                id: item.id,
                status: item.status === "Booked"
                    ? "Booked"
                    : item.status === "Inward"
                        ? "Present"
                        : "Transit",
                location: item.inwardLocation || purchase.purchaseLocation || "",
                billNo: purchase.billNo,
                purchaseBillNo: purchase.purchaseBillNo,
                supplierName: purchase.account?.accountName || "",
                itemName: item.itemName,
                itemCode: item.itemCode,
                categoryName: item.categoryName,
                brandName: item.brandName,
                modelName: item.modelName,
                variantName: item.variantName,
                colour: item.colourName,
                operationType: item.operationType,
                chassisNo: item.chassisNo,
                engineNo: item.engineNo,
                serialNo: item.serialNo,
                qty: item.qty,
                stock: item.stock ?? item.qty,
                purchaseRate: item.purchaseRate,
                grnNo: item.grnNumber,
                grnDate: item.grnDate,
                grnRecordDate: item.grnRecordDate,
                inWardDate: item.inwardDate,
                inWardTime: item.inwardDate,
                inwardBy: item.inwardBy,
                ageDay,
            };
        }));
        return res.json({ success: true, data });
    }
    catch (error) {
        console.log(error);
        return sendError(res, 500, "Failed to fetch implement inventory");
    }
};
// ─────────────────────────────────────────────────────────────
// PENDING FOR CASH PAYMENT (franchise-scoped)
// ─────────────────────────────────────────────────────────────
export const getPendingImplementPurchasesForCashPayment = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const purchases = await prisma.implementPurchase.findMany({
            where: {
                franchiseId,
                terms: { equals: "Credit", mode: "insensitive" },
            },
            include: {
                account: true,
                cashPayments: true,
                bankPayments: true,
            },
            orderBy: { id: "desc" },
        });
        const data = purchases
            .map((purchase) => {
            const paidAmount = purchase.cashPayments.reduce((sum, item) => sum + Number(item.amount || 0), 0) +
                purchase.bankPayments.reduce((sum, item) => sum + Number(item.amount || 0), 0);
            const pendingAmount = Math.max(Number(purchase.grandTotal || 0) - paidAmount, 0);
            return { ...purchase, paidAmount, pendingAmount };
        })
            .filter((purchase) => purchase.pendingAmount > 0);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.error(error);
        return sendError(res, 500, "Failed to fetch pending implement purchases");
    }
};
//# sourceMappingURL=implementPurchase.js.map