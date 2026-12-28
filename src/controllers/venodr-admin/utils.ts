import { Response } from "express";
import { VendorAuthedRequest } from "../../middleware/verifyVendorAdminToken.js";

/* ------------------------------------------------------------------ */
/* Existing helpers (unchanged — still used by vendor controllers)     */
/* ------------------------------------------------------------------ */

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

/** Verify a parent record belongs to this vendor before linking (legacy). */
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

/* ------------------------------------------------------------------ */
/* NEW: owner-aware helpers (VENDOR or FRANCHISE)                      */
/* ------------------------------------------------------------------ */

export type OwnerType = "VENDOR" | "FRANCHISE";
export type OwnerCtx = { type: OwnerType; id: number };

/**
 * Detect the owner from the request.
 * - verifyVendorAdminToken sets req.vendor = { vendorId }
 * - verifyFranchise sets req.franchise = { id }
 * Franchise is checked first defensively (routes only mount one middleware).
 */
export const getOwner = (req: any): OwnerCtx => {
  if (req.franchise?.id) {
    return { type: "FRANCHISE", id: Number(req.franchise.id) };
  }
  if (req.vendor?.vendorId) {
    return { type: "VENDOR", id: Number(req.vendor.vendorId) };
  }
  throw new Error("Not authenticated as vendor or franchise");
};

/** Prisma `where` fragment scoping a query to the owner (both fields set). */
export const ownerWhere = (req: any) => {
  const owner = getOwner(req);
  return owner.type === "VENDOR"
    ? { vendorId: owner.id, franchiseId: null }
    : { vendorId: null, franchiseId: owner.id };
};

/** Prisma `data` fragment to set ownership on create (both fields set). */
export const ownerData = (req: any) => {
  const owner = getOwner(req);
  return owner.type === "VENDOR"
    ? { vendorId: owner.id, franchiseId: null }
    : { vendorId: null, franchiseId: owner.id };
};

/**
 * Verify a fetched record belongs to the request's owner.
 * Works for any table with vendorId and/or franchiseId.
 */
export const assertOwnedByReq = async <
  T extends { vendorId?: number | null; franchiseId?: number | null },
>(
  record: T | null,
  req: any,
  res: Response,
  label: string,
): Promise<boolean> => {
  const owner = getOwner(req);
  const ok =
    !!record &&
    (owner.type === "VENDOR"
      ? record.vendorId === owner.id && (record.franchiseId ?? null) === null
      : (record.vendorId ?? null) === null && record.franchiseId === owner.id);

  if (!ok) {
    sendError(res, 404, `${label} not found`);
    return false;
  }
  return true;
};

/* ------------------------------------------------------------------ */
/* NEW: EquipmentVariant variants (uses vendorAdminId, not vendorId)   */
/* ------------------------------------------------------------------ */

export const ownerWhereEquipment = (req: any) => {
  const owner = getOwner(req);
  return owner.type === "VENDOR"
    ? { vendorAdminId: owner.id, franchiseId: null }
    : { vendorAdminId: null, franchiseId: owner.id };
};

export const ownerDataEquipment = (req: any) => {
  const owner = getOwner(req);
  return owner.type === "VENDOR"
    ? { vendorAdminId: owner.id, franchiseId: null }
    : { vendorAdminId: null, franchiseId: owner.id };
};

export const assertOwnedEquipment = async <
  T extends { vendorAdminId?: number | null; franchiseId?: number | null },
>(
  record: T | null,
  req: any,
  res: Response,
  label: string,
): Promise<boolean> => {
  const owner = getOwner(req);
  const ok =
    !!record &&
    (owner.type === "VENDOR"
      ? record.vendorAdminId === owner.id &&
        (record.franchiseId ?? null) === null
      : (record.vendorAdminId ?? null) === null &&
        record.franchiseId === owner.id);

  if (!ok) {
    sendError(res, 404, `${label} not found`);
    return false;
  }
  return true;
};