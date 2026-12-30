import { Request, Response } from "express";
import prisma from "../../lib/prisma.js";
import { getFranchiseId, sendError } from "./utils.js";

const PURCHASE_MAP: Record<string, { model: string; field: string }> = {
  implement: { model: "implementPurchase", field: "implementPurchaseId" },
  tyre: { model: "tyrePurchase", field: "tyrePurchaseId" },
  battery: { model: "batteryPurchase", field: "batteryPurchaseId" },
};

const getCreditDues = async (type: string, franchiseId: any, id?: number) => {
  const cfg = PURCHASE_MAP[type];
  if (!cfg) return [];

  const purchases = await (prisma as any)[cfg.model].findMany({
    where: {
      franchiseId,
      terms: { equals: "Credit", mode: "insensitive" },
      ...(id ? { id } : {}),
    },
    include: { account: true, cashPayments: true, bankPayments: true },
    orderBy: { id: "desc" },
  });

  return purchases
    .map((p: any) => {
      const paidAmount = [...p.cashPayments, ...p.bankPayments].reduce(
        (sum: number, x: any) => sum + Number(x.amount || 0),
        0,
      );
      const pendingAmount = Math.max(Number(p.grandTotal || 0) - paidAmount, 0);
      return { ...p, paidAmount, pendingAmount };
    })
    .filter((p: any) => p.pendingAmount > 0);
};

export const getPendingPurchases = async (req: Request, res: Response) => {
  try {
    const data = await getCreditDues(String(req.params.type), getFranchiseId(req));
    res.json({ success: true, data });
  } catch (error) {
    console.error(error);
    sendError(res, 500, "Failed to fetch pending purchases");
  }
};

// Cash payment save karte time bill check + link
export const resolvePurchaseLink = async (
  type: string,
  purchaseId: number,
  franchiseId: any,
  accountId: number,
  amount: number,
) => {
  const cfg = PURCHASE_MAP[type];
  if (!cfg || !purchaseId) return { error: "Please select a valid purchase bill" };

  const [p] = await getCreditDues(type, franchiseId, purchaseId);
  if (!p) return { error: "Bill not found or already paid" };
  if (p.accountId !== accountId) return { error: "Party does not match the bill" };
  if (amount > p.pendingAmount + 0.001)
    return { error: "Amount is more than pending amount" };

  return { data: { [cfg.field]: p.id } };
};