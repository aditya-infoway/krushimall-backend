import { Response } from "express";
import { VendorAuthedRequest } from "../../middleware/verifyVendorAdminToken.js";

export const getVendorId = (req: VendorAuthedRequest): number => {
  const id = req.vendor?.vendorId;
  if (!id) throw new Error("Vendor not authenticated");
  return Number(id);
};

export const sendError = (res: Response, status: number, message: string) =>
  res.status(status).json({ success: false, message });

export const parseId = (value: any): number | null => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

/** Verify a parent record belongs to this vendor before linking */
export const assertOwned = async <T extends { vendorId: number | null }>(
  record: T | null,
  vendorId: number,
  res: Response,
  label: string,
): Promise<boolean> => {
  if (!record || record.vendorId !== vendorId) {
    sendError(res, 404, `${label} not found for this vendor`);
    return false;
  }
  return true;
};