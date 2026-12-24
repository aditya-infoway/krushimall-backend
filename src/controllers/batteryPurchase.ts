import { Request, Response } from "express";
import prisma from "../lib/prisma.js";
import { generateBillNo } from "../utils/generatepurchaseBillNo.js";
import { generateCashPaymentVoucher } from "../utils/generateCashPaymentVoucher.js";
import { generateBankPaymentVoucher } from "../utils/generateBankPaymentVoucher.js";

const NON_EMPLOYEE_ROLES = ["ADMIN", "SUPERADMIN", "BRANCH"];

const getCreatorInfo = (user: any) => {
  const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
  const name = user?.employeeName || user?.name || "Admin";
  const isEmployee = !!role && !NON_EMPLOYEE_ROLES.includes(role);
  return {
    role,
    name,
    createdById: isEmployee && user?.id ? Number(user.id) : null,
  };
};

const parseDate = (value: any): Date | null => {
  if (!value) return null;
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
export const createBatteryPurchase = async (req: Request, res: Response) => {
  try {
    const {
      companyId,
      financialYearId,
      accountId,
      purchaseDate,
      purchaseBillNo,
      purchaseLocation,
      dueDate,
      terms,
      narration,
      cashAccountId,
      bankAccountId,
      paymentMode,
      chequeNo,
      chequeDate,
      clearDate,
      bankNarration,
      freightCharge,
      insurance,
      otherCharge,
      roundAmount,
      totalQty,
      totalAmount,
      cgst,
      sgst,
      igst,
      grandTotal,
      items,
    } = req.body;

    const purchaseAmount = Number(grandTotal || 0);

    if (purchaseAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Purchase amount must be greater than zero",
      });
    }

    // Cash balance check
    if (terms?.toLowerCase() === "cash") {
      if (!cashAccountId) {
        return res.status(400).json({
          success: false,
          message: "Please select a cash account",
        });
      }
      const cashAccount = await prisma.account.findUnique({
        where: { id: Number(cashAccountId) },
      });
      if (!cashAccount) {
        return res.status(404).json({
          success: false,
          message: "Selected cash account was not found",
        });
      }
      const availableBalance =
        cashAccount.drCr === "Dr" ? Number(cashAccount.closingBalance || 0) : 0;
      if (availableBalance < purchaseAmount) {
        return res.status(400).json({
          success: false,
          message: `Insufficient balance in ${cashAccount.accountName}`,
        });
      }
    }

    // Bank balance check
    if (terms?.toLowerCase() === "bank") {
      if (!bankAccountId) {
        return res.status(400).json({
          success: false,
          message: "Please select a bank account",
        });
      }
      const bankAccount = await prisma.account.findUnique({
        where: { id: Number(bankAccountId) },
      });
      if (!bankAccount) {
        return res.status(404).json({
          success: false,
          message: "Selected bank account was not found",
        });
      }
      const availableBalance =
        bankAccount.drCr === "Dr" ? Number(bankAccount.closingBalance || 0) : 0;
      if (availableBalance < purchaseAmount) {
        return res.status(400).json({
          success: false,
          message: `Insufficient balance in ${bankAccount.accountName}`,
        });
      }
    }

    // Check serials unique within this purchase
    const seenSerials = new Set<string>();
    for (const item of items || []) {
      if (item.serialNo) {
        const s = String(item.serialNo).trim();
        if (!s) continue;
        if (seenSerials.has(s)) {
          return res.status(400).json({
            success: false,
            message: `Duplicate serial number "${s}" within this purchase`,
          });
        }
        seenSerials.add(s);
      }
    }

    const billNo = await generateBillNo(
      "BATTERY_PURCHASE",
      "batteryPurchase",
      Number(companyId),
      Number(financialYearId),
    );

    const user = (req as any).user;
    const { role, name, createdById } = getCreatorInfo(user);

    const purchase = await prisma.batteryPurchase.create({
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
        items: {
          create:
            items?.map((item: any) => ({
              batteryItemId: item.batteryItemId
                ? Number(item.batteryItemId)
                : null,
              itemName: item.itemName || item.item || "",
              itemCode: item.itemCode || "",
              shortName: item.shortName || null,
              hsnCode: item.hsnCode || null,
              taxSlab: item.taxSlab || null,
              batteryType: item.batteryType || null,
              technology: item.technology || null,
              voltage: item.voltage || null,
              capacityAh: item.capacityAh ? Number(item.capacityAh) : null,
              cca: item.cca ? Number(item.cca) : null,
              terminalPosition: item.terminalPosition || null,
              warrantyMonths: item.warrantyMonths
                ? Number(item.warrantyMonths)
                : null,
              proRataMonths: item.proRataMonths
                ? Number(item.proRataMonths)
                : null,
              qty: Number(item.qty),
              ratePer: Number(item.ratePer),
              gstPercent: Number(item.gstPercent),
              amount: Number(item.amount),
              serialNo: item.serialNo ? String(item.serialNo).trim() : null,
            })) || [],
        },
      },
      include: { account: true, items: true },
    });

    // Credit account update
    if (terms?.toLowerCase() === "credit" && accountId) {
      const account = await prisma.account.findUnique({
        where: { id: Number(accountId) },
      });
      if (account) {
        const currentBalance = Number(account.closingBalance || 0);
        const creditAmount = Number(grandTotal || 0);
        let closingBalance = currentBalance;
        let balanceType = account.drCr;

        if (balanceType === "Cr") {
          closingBalance += creditAmount;
        } else {
          if (currentBalance >= creditAmount) {
            closingBalance -= creditAmount;
          } else {
            closingBalance = creditAmount - currentBalance;
            balanceType = "Cr";
          }
        }

        await prisma.account.update({
          where: { id: Number(accountId) },
          data: { closingBalance, drCr: balanceType },
        });
      }
    } else if (terms?.toLowerCase() === "cash" && cashAccountId) {
      const account = await prisma.account.findUnique({
        where: { id: Number(cashAccountId) },
      });
      if (account) {
        const currentBalance = Number(account.closingBalance || 0);
        const cashAmount = Number(grandTotal || 0);
        await prisma.account.update({
          where: { id: Number(cashAccountId) },
          data: {
            closingBalance: currentBalance - cashAmount,
            drCr: "Dr",
          },
        });
      }
    } else if (terms?.toLowerCase() === "bank" && bankAccountId) {
      const account = await prisma.account.findUnique({
        where: { id: Number(bankAccountId) },
      });
      if (account) {
        const currentBalance = Number(account.closingBalance || 0);
        const bankAmount = Number(grandTotal || 0);
        await prisma.account.update({
          where: { id: Number(bankAccountId) },
          data: {
            closingBalance: currentBalance - bankAmount,
            drCr: "Dr",
          },
        });
      }
    }

    // Cash voucher
    if (terms?.toLowerCase() === "cash" && cashAccountId) {
      const voucherNo = await generateCashPaymentVoucher(
        Number(companyId),
        Number(financialYearId),
      );
      await prisma.cashPayment.create({
        data: {
          companyId: Number(companyId),
          financialYearId: Number(financialYearId),
          voucherNo,
          type: "BPCP",
          date: purchase.purchaseDate ?? new Date(),
          cashAccountId: Number(cashAccountId),
          oppAccountId: Number(accountId),
          batteryPurchaseId: purchase.id,
          amount: Number(grandTotal),
          narration: narration || "",
          createdBy: name,
          createdType: role,
        },
      });
    }

    // Bank voucher
    if (terms?.toLowerCase() === "bank" && bankAccountId) {
      const voucherNo = await generateBankPaymentVoucher(
        Number(companyId),
        Number(financialYearId),
      );
      await prisma.bankPayment.create({
        data: {
          companyId: Number(companyId),
          financialYearId: Number(financialYearId),
          voucherNo,
          type: "BPBP",
          date: purchase.purchaseDate ?? new Date(),
          bankAccountId: Number(bankAccountId),
          oppAccountId: Number(accountId),
          batteryPurchaseId: purchase.id,
          amount: Number(grandTotal),
          paymentMode: paymentMode || null,
          chequeNo: chequeNo || null,
          chequeDate: chequeDate ? new Date(chequeDate) : null,
          clearDate: clearDate ? new Date(clearDate) : null,
          narration: narration || "",
          createdBy: name,
          createdType: role,
        },
      });
    }

    return res.status(201).json({
      success: true,
      data: purchase,
      message: "Battery purchase created successfully",
    });
  } catch (error: any) {
    console.error("CREATE BATTERY PURCHASE ERROR:", error);

    if (error.code === "P2002") {
      const target = error.meta?.target || [];
      if (String(target).includes("serialNo")) {
        return res.status(400).json({
          success: false,
          message: "Duplicate battery serial number within this purchase",
        });
      }
      return res.status(400).json({
        success: false,
        message: "Duplicate value already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create battery purchase",
    });
  }
};

// ================= UPDATE =================
export const updateBatteryPurchase = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.batteryPurchase.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Battery purchase not found",
      });
    }

    const {
      accountId,
      purchaseDate,
      purchaseBillNo,
      purchaseLocation,
      dueDate,
      terms,
      narration,
      cashAccountId,
      bankAccountId,
      paymentMode,
      chequeNo,
      chequeDate,
      clearDate,
      bankNarration,
      freightCharge,
      insurance,
      otherCharge,
      roundAmount,
      totalQty,
      totalAmount,
      cgst,
      sgst,
      igst,
      grandTotal,
      items,
    } = req.body;

    // Check serials unique
    const seenSerials = new Set<string>();
    for (const item of items || []) {
      if (item.serialNo) {
        const s = String(item.serialNo).trim();
        if (!s) continue;
        if (seenSerials.has(s)) {
          return res.status(400).json({
            success: false,
            message: `Duplicate serial number "${s}" within this purchase`,
          });
        }
        seenSerials.add(s);
      }
    }

    await prisma.batteryPurchaseItem.deleteMany({ where: { purchaseId: id } });

    const updated = await prisma.batteryPurchase.update({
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
          create: items.map((item: any) => ({
            batteryItemId: item.batteryItemId
              ? Number(item.batteryItemId)
              : null,
            itemName: item.itemName || item.item || "",
            itemCode: item.itemCode || "",
            shortName: item.shortName || null,
            hsnCode: item.hsnCode || null,
            taxSlab: item.taxSlab || null,
            batteryType: item.batteryType || null,
            technology: item.technology || null,
            voltage: item.voltage || null,
            capacityAh: item.capacityAh ? Number(item.capacityAh) : null,
            cca: item.cca ? Number(item.cca) : null,
            terminalPosition: item.terminalPosition || null,
            warrantyMonths: item.warrantyMonths
              ? Number(item.warrantyMonths)
              : null,
            proRataMonths: item.proRataMonths
              ? Number(item.proRataMonths)
              : null,
            qty: Number(item.qty),
            ratePer: Number(item.ratePer),
            gstPercent: Number(item.gstPercent),
            amount: Number(item.amount),
            serialNo: item.serialNo ? String(item.serialNo).trim() : null,
          })),
        },
      },
      include: { account: true, items: true },
    });

    return res.json({
      success: true,
      data: updated,
      message: "Battery purchase updated successfully",
    });
  } catch (error) {
    console.error("UPDATE BATTERY PURCHASE ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Update failed",
    });
  }
};

// ================= VERIFY =================
export const verifyBatteryPurchase = async (req: Request, res: Response) => {
  try {
    await prisma.batteryPurchase.update({
      where: { id: Number(req.params.id) },
      data: { status: "VERIFY" },
    });
    return res.json({
      success: true,
      message: "Battery purchase verified successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Verification failed",
    });
  }
};

// ================= LIST =================
export const getBatteryPurchases = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const role = user?.role?.toUpperCase().replace(/\s+/g, "_");
    const hasFullAccess = NON_EMPLOYEE_ROLES.includes(role);

    const whereCondition = hasFullAccess
      ? {}
      : { createdById: Number(user.id) };

    const purchases = await prisma.batteryPurchase.findMany({
      where: whereCondition,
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
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch battery purchases",
    });
  }
};

// ================= BY ID =================
export const getBatteryPurchaseById = async (req: Request, res: Response) => {
  try {
    const purchase = await prisma.batteryPurchase.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        account: true,
        items: true,
        employee: { select: { id: true, employeeName: true } },
      },
    });
    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: "Battery purchase not found",
      });
    }
    return res.json({
      success: true,
      data: {
        ...purchase,
        transportSaved:
          !!purchase.transporterName &&
          !!purchase.mobileNumber &&
          !!purchase.vehicleNumber,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch battery purchase",
    });
  }
};

// ================= DELETE =================
export const deleteBatteryPurchase = async (req: Request, res: Response) => {
  try {
    await prisma.batteryPurchase.delete({
      where: { id: Number(req.params.id) },
    });
    return res.json({
      success: true,
      message: "Battery purchase deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete battery purchase",
    });
  }
};

// ================= BILL NO =================
export const getBatteryPurchaseBillNo = async (req: Request, res: Response) => {
  try {
    const { companyId, financialYearId } = req.query;
    const billNo = await generateBillNo(
      "BATTERY_PURCHASE",
      "batteryPurchase",
      Number(companyId),
      Number(financialYearId),
    );
    return res.json({ success: true, billNo });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate bill no",
    });
  }
};

// ================= INWARD / GRN =================
export const submitBatteryPurchaseItemInward = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = Number(req.params.id);

    const user = (req as any).user;
    const { role, name, createdById } = getCreatorInfo(user);

    const { location, grnNumber, grnDate, grnRecordDate } = req.body;

    const item = await prisma.batteryPurchaseItem.update({
      where: { id },
      data: {
        location,
        grnNumber,
        grnDate: parseDate(grnDate),
        grnRecordDate: parseDate(grnRecordDate),
        status: "Inward",

        // ✅ save creator info on inward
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
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: "Failed to save inward",
    });
  }
};

// ================= TRANSPORT =================
export const saveBatteryPurchaseTransport = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = Number(req.params.id);
    const { transporterName, mobileNumber, vehicleNumber, driverName } =
      req.body;

    const purchase = await prisma.batteryPurchase.update({
      where: { id },
      data: { transporterName, mobileNumber, vehicleNumber, driverName },
    });

    return res.json({
      success: true,
      data: purchase,
      message: "Transport details saved successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to save transport details",
    });
  }
};

export const getBatteryPurchaseTransport = async (
  req: Request,
  res: Response,
) => {
  try {
    const purchase = await prisma.batteryPurchase.findUnique({
      where: { id: Number(req.params.id) },
      select: {
        transporterName: true,
        mobileNumber: true,
        vehicleNumber: true,
        driverName: true,
      },
    });
    return res.json({ success: true, data: purchase });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false });
  }
};

// ================= BATTERY STOCK INVENTORY (list) =================
export const getBatteryStockInventory = async (req: Request, res: Response) => {
  try {
    const items = await prisma.batteryItem.findMany({
      orderBy: { id: "desc" },
      include: {
        batteryBrand: true,
      },
    });

    // openingStock comes from BatteryItem.openingStock
    // inward qty = sum of BatteryPurchaseItem.qty where status = "Inward"
    const purchaseItems = await prisma.batteryPurchaseItem.findMany({
      where: { status: "Inward" },
      select: { batteryItemId: true, qty: true },
    });

    const inwardMap = new Map<number, number>();
    purchaseItems.forEach((pi) => {
      if (!pi.batteryItemId) return;
      inwardMap.set(
        pi.batteryItemId,
        (inwardMap.get(pi.batteryItemId) || 0) + Number(pi.qty || 0),
      );
    });

    const data = items.map((item) => {
      const inwardQty = inwardMap.get(item.id) || 0;
      const opStock = Number(item.openingStock || 0);
      const currentStock = opStock + inwardQty;

      return {
        id: item.id,
        itemName: item.batteryName,
        codeNo: item.itemCode,
        hsnCode: item.hsnCode || "",
        group: item.batteryType || "",
        taxSlab: Number(item.taxSlab || 0),
        purchasePrice: Number(item.purchasePrice || 0),
        salesPrice: Number(item.salesPrice || 0),
        mrp: Number(item.mrp || 0),
        opStock,
        inwardQty,
        currentStock,
        unit: item.unit || "PCS",
        brand: item.batteryBrand?.brandName || "",
        status: item.status,
      };
    });

    return res.json({ success: true, data });
  } catch (error) {
    console.error("BATTERY STOCK INVENTORY ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch battery stock inventory",
    });
  }
};

// ================= BATTERY STOCK HISTORY (single item) =================
export const getBatteryStockHistory = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const item = await prisma.batteryItem.findUnique({
      where: { id },
      include: { batteryBrand: true },
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Battery item not found",
      });
    }

    const purchaseItems = await prisma.batteryPurchaseItem.findMany({
      where: {
        batteryItemId: id,
        status: "Inward",
      },
      include: {
        purchase: {
          include: {
            account: { select: { accountName: true } },
          },
        },
      },
      orderBy: { updatedAt: "asc" }, // ✅ oldest first
    });

    const history: any[] = [];

    // Opening Stock FIRST (top row)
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

    // Then purchase inwards in ascending date order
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

    return res.json({
      success: true,
      itemName: item.batteryName,
      codeNo: item.itemCode,
      group: item.batteryType || "-",
      brand: item.batteryBrand?.brandName || "-",
      history,
    });
  } catch (error) {
    console.error("BATTERY STOCK HISTORY ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch battery stock history",
    });
  }
};
