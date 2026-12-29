import { Request, Response } from "express";
import prisma from "../lib/prisma.js";

// Franchise route par id set hoti hai, admin route par null
const getScope = (req: Request): number | null =>
  (req as any).franchiseScopeId ?? null;

const fail = (res: Response, error: unknown, message: string) => {
  console.log(error);
  return res.status(500).json({ success: false, message });
};

const notFound = (res: Response) =>
  res.status(404).json({ success: false, message: "Finance not found" });

const invalidAccount = (res: Response) =>
  res.status(400).json({ success: false, message: "Invalid account" });

const findOwn = (req: Request) =>
  prisma.finance.findFirst({
    where: { id: Number(req.params.id), franchiseId: getScope(req) },
    include: { account: true },
  });

const findOwnAccount = async (req: Request) => {
  const id = Number(req.body.accountId);
  if (!id) return null;

  return prisma.account.findFirst({
    where: { id, franchiseId: getScope(req) },
    select: { id: true },
  });
};

export const createFinance = async (req: Request, res: Response) => {
  try {
    const account = await findOwnAccount(req);
    if (!account) return invalidAccount(res);

    const data = await prisma.finance.create({
      data: {
        accountId: account.id,
        franchiseId: getScope(req),
        employeeName: req.body.employeeName,
        status: req.body.status || "ACTIVE",
      },
    });
    return res.status(201).json({ success: true, data, message: "Finance created successfully" });
  } catch (error) {
    return fail(res, error, "Failed to create finance");
  }
};

export const getFinances = async (req: Request, res: Response) => {
  try {
    const data = await prisma.finance.findMany({
      where: { franchiseId: getScope(req) },
      include: {
        account: { select: { id: true, accountName: true, mobile: true } },
      },
      orderBy: { id: "desc" },
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return fail(res, error, "Failed to fetch finances");
  }
};

export const getFinanceById = async (req: Request, res: Response) => {
  try {
    const data = await findOwn(req);
    if (!data) return notFound(res);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return fail(res, error, "Failed to fetch finance");
  }
};

export const updateFinance = async (req: Request, res: Response) => {
  try {
    const record = await findOwn(req);
    if (!record) return notFound(res);

    const account = await findOwnAccount(req);
    if (!account) return invalidAccount(res);

    const data = await prisma.finance.update({
      where: { id: record.id },
      data: {
        accountId: account.id,
        employeeName: req.body.employeeName,
        status: req.body.status,
      },
    });
    return res.status(200).json({ success: true, data, message: "Finance updated successfully" });
  } catch (error) {
    return fail(res, error, "Failed to update finance");
  }
};

export const deleteFinance = async (req: Request, res: Response) => {
  try {
    const record = await findOwn(req);
    if (!record) return notFound(res);

    await prisma.finance.delete({ where: { id: record.id } });
    return res.status(200).json({ success: true, message: "Finance deleted successfully" });
  } catch (error) {
    return fail(res, error, "Failed to delete finance");
  }
};

export const toggleFinanceStatus = async (req: Request, res: Response) => {
  try {
    const record = await findOwn(req);
    if (!record) return notFound(res);

    const data = await prisma.finance.update({
      where: { id: record.id },
      data: { status: record.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" },
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return fail(res, error, "Failed to update status");
  }
};