// controllers/franchise/utils.ts
import { Response } from "express";

export const sendError = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

export const parseId = (value: any): number | null => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

export const getFranchiseId = (req: any): number => {
  const id = req.franchise?.id;
  if (!id) throw new Error("Franchise not authenticated");
  return Number(id);
};

export const franchiseWhere = (req: any) => ({
  franchiseId: getFranchiseId(req),
});

export const franchiseData = (req: any) => ({
  franchiseId: getFranchiseId(req),
});
