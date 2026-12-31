import prisma from "../../lib/prisma.js";
import { buildLedgerTransactions, signedOpening } from "./ledger.js";
const getFranchise = (req) => req.franchise;
export const createFranchiseAccount = async (req, res) => {
    try {
        const franchise = getFranchise(req);
        if (!franchise?.id) {
            return res
                .status(401)
                .json({ success: false, message: "Franchise not identified" });
        }
        const openingBalance = Number(req.body.openingBalance || 0);
        const payload = {
            ...req.body,
            franchiseId: Number(franchise.id),
            openingBalance,
            closingBalance: openingBalance,
            birthday: req.body.birthday ? new Date(req.body.birthday) : null,
            anniversary: req.body.anniversary ? new Date(req.body.anniversary) : null,
            createdType: "FRANCHISE",
            createdBy: franchise.name ?? franchise.franchiseName ?? "Franchise",
            createdById: null,
            teamLeadId: null,
            branchId: null,
            status: req.body.status || "ACTIVE",
        };
        const account = await prisma.account.create({ data: payload });
        return res.status(201).json({
            success: true,
            data: account,
            message: "Account created successfully",
        });
    }
    catch (error) {
        console.log("Create Franchise Account Error:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to create account" });
    }
};
export const getFranchiseAccounts = async (req, res) => {
    try {
        const franchise = getFranchise(req);
        if (!franchise?.id) {
            return res
                .status(401)
                .json({ success: false, message: "Franchise not identified" });
        }
        const whereClause = { franchiseId: Number(franchise.id) };
        if (req.query.group)
            whereClause.group = String(req.query.group);
        if (req.query.status)
            whereClause.status = String(req.query.status);
        if (req.query.search) {
            const s = String(req.query.search);
            whereClause.OR = [
                { accountName: { contains: s, mode: "insensitive" } },
                { printName: { contains: s, mode: "insensitive" } },
                { mobile: { contains: s } },
                { gstNo: { contains: s, mode: "insensitive" } },
            ];
        }
        const accounts = await prisma.account.findMany({
            where: whereClause,
            orderBy: { id: "desc" },
        });
        const withClosing = req.query.withClosing === "true";
        let data = accounts;
        if (withClosing) {
            data = await Promise.all(accounts.map(async (acc) => {
                const txns = await buildLedgerTransactions(acc.id, Number(franchise.id));
                const closing = txns.reduce((s, t) => s + Number(t.debit || 0) - Number(t.credit || 0), signedOpening(acc));
                return {
                    ...acc,
                    closingBalance: Math.abs(closing),
                    closingDrCr: closing >= 0 ? "Dr" : "Cr",
                };
            }));
        }
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.log("Get Franchise Accounts Error:", error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch accounts" });
    }
};
export const getFranchiseAccountById = async (req, res) => {
    try {
        const franchise = getFranchise(req);
        if (!franchise?.id) {
            return res
                .status(401)
                .json({ success: false, message: "Franchise not identified" });
        }
        const account = await prisma.account.findFirst({
            where: { id: Number(req.params.id), franchiseId: Number(franchise.id) },
        });
        if (!account) {
            return res
                .status(404)
                .json({ success: false, message: "Account not found" });
        }
        return res.status(200).json({ success: true, data: account });
    }
    catch (error) {
        console.log(error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to fetch account" });
    }
};
export const updateFranchiseAccount = async (req, res) => {
    try {
        const franchise = getFranchise(req);
        if (!franchise?.id) {
            return res
                .status(401)
                .json({ success: false, message: "Franchise not identified" });
        }
        // ownership check — franchise can only touch its own accounts
        const existing = await prisma.account.findFirst({
            where: { id: Number(req.params.id), franchiseId: Number(franchise.id) },
            select: { id: true },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Account not found" });
        }
        const account = await prisma.account.update({
            where: { id: existing.id },
            data: {
                accountName: req.body.accountName,
                printName: req.body.printName,
                group: req.body.group,
                drCr: req.body.drCr,
                openingBalance: Number(req.body.openingBalance || 0),
                country: req.body.country,
                countryCode: req.body.countryCode,
                state: req.body.state,
                stateCode: req.body.stateCode,
                district: req.body.district,
                taluka: req.body.taluka,
                city: req.body.city,
                area: req.body.area,
                address1: req.body.address1,
                address2: req.body.address2,
                pincode: req.body.pincode,
                phone: req.body.phone,
                mobile: req.body.mobile,
                email: req.body.email,
                contactPerson: req.body.contactPerson,
                birthday: req.body.birthday ? new Date(req.body.birthday) : null,
                anniversary: req.body.anniversary
                    ? new Date(req.body.anniversary)
                    : null,
                bankAccountNo: req.body.bankAccountNo,
                bankName: req.body.bankName,
                ifscCode: req.body.ifscCode,
                branch: req.body.branch,
                gstNo: req.body.gstNo,
                panCard: req.body.panCard,
                aadharNo: req.body.aadharNo,
                status: req.body.status,
            },
        });
        return res.status(200).json({
            success: true,
            data: account,
            message: "Account updated successfully",
        });
    }
    catch (error) {
        console.log(error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to update account" });
    }
};
export const deleteFranchiseAccount = async (req, res) => {
    try {
        const franchise = getFranchise(req);
        if (!franchise?.id) {
            return res
                .status(401)
                .json({ success: false, message: "Franchise not identified" });
        }
        const existing = await prisma.account.findFirst({
            where: { id: Number(req.params.id), franchiseId: Number(franchise.id) },
            select: { id: true },
        });
        if (!existing) {
            return res
                .status(404)
                .json({ success: false, message: "Account not found" });
        }
        await prisma.account.delete({ where: { id: existing.id } });
        return res
            .status(200)
            .json({ success: true, message: "Account deleted successfully" });
    }
    catch (error) {
        console.log(error);
        return res
            .status(500)
            .json({ success: false, message: "Failed to delete account" });
    }
};
//# sourceMappingURL=account.js.map