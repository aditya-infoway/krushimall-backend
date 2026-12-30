import { Request, Response } from "express";
import prisma from "../../lib/prisma.js";
import { getFranchiseId, sendError } from "./utils.js";

const PURCHASE_MODELS: Record<string, string> = {
  implement: "implementPurchase",
  tyre: "tyrePurchase",
  battery: "batteryPurchase",
  irrigation: "irrigationPurchase",
};

// Credit bills that still have a pending amount
export const getPendingPurchases = async (req: Request, res: Response) => {
  try {
    const model = PURCHASE_MODELS[String(req.params.type)];
    if (!model) return sendError(res, 400, "Invalid purchase type");

    const purchases = await (prisma as any)[model].findMany({
      where: {
        franchiseId: getFranchiseId(req),
        terms: { equals: "Credit", mode: "insensitive" },
      },
      include: { account: true, cashPayments: true, bankPayments: true },
      orderBy: { id: "desc" },
    });

    const data = purchases
      .map((p: any) => {
        const paidAmount = [...p.cashPayments, ...p.bankPayments].reduce(
          (sum: number, x: any) => sum + Number(x.amount || 0),
          0,
        );
        const pendingAmount = Math.max(Number(p.grandTotal || 0) - paidAmount, 0);
        return { ...p, paidAmount, pendingAmount };
      })
      .filter((p: any) => p.pendingAmount > 0);

    res.json({ success: true, data });
  } catch (error) {
    console.error(error);
    sendError(res, 500, "Failed to fetch pending purchases");
  }
};