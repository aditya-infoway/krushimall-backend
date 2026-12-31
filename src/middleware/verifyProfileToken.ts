import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";

export const verifyProfileToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const fail = (status: number, message: string) =>
    res.status(status).json({ success: false, message });

  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) return fail(401, "No token");

  try {
    const decoded: any = jwt.verify(
      authHeader.split(" ")[1],
      process.env.JWT_SECRET!,
    );
    if (decoded.role !== "vendorAdmin") return fail(403, "Access denied");

    const account = await prisma.vendorAdmin.findUnique({
      where: { id: Number(decoded.id) },
      select: { isActive: true },
    });
    if (!account?.isActive) return fail(403, "Account is inactive");

    (req as any).vendor = { vendorId: Number(decoded.id) };
    next();
  } catch {
    return fail(401, "Invalid or expired token");
  }
};