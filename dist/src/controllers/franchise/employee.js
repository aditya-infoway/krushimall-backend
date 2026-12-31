import bcrypt from "bcrypt";
import prisma from "../../lib/prisma.js";
import { getFranchiseId, sendError, parseId } from "./utils.js";
const getFranchise = (req) => req.franchise;
const employeeSelect = {
    id: true,
    department: true,
    role: true,
    teamLeadId: true,
    employeeName: true,
    mobileNumber: true,
    alternateNumber: true,
    email: true,
    status: true,
    profileImage: true,
    createdAt: true,
    createdType: true,
    createdBy: true,
    franchiseId: true,
};
// ─── CREATE ─────────────────────────────────────────────
export const createFranchiseEmployee = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const franchise = getFranchise(req);
        const { department, role: employeeRole, teamLeadId, employeeName, mobileNumber, alternateNumber, email, password, status, } = req.body;
        if (!department ||
            !employeeRole ||
            !employeeName ||
            !mobileNumber ||
            !email ||
            !password) {
            return sendError(res, 400, "Department, role, employee name, mobile number, email and password are required");
        }
        // Duplicate check scoped to this franchise (composite unique in schema)
        const existingEmployee = await prisma.franchiseEmployee.findFirst({
            where: {
                franchiseId,
                OR: [{ email }, { mobileNumber }],
            },
            select: { email: true, mobileNumber: true },
        });
        if (existingEmployee) {
            return sendError(res, 400, existingEmployee.email === email
                ? "Email already exists"
                : "Mobile number already exists");
        }
        // Team lead must belong to this franchise (if provided)
        let finalTeamLeadId = null;
        if (teamLeadId) {
            const tl = await prisma.franchiseEmployee.findFirst({
                where: { id: Number(teamLeadId), franchiseId },
                select: { id: true },
            });
            if (!tl) {
                return sendError(res, 400, "Invalid team lead for this franchise");
            }
            finalTeamLeadId = tl.id;
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const employee = await prisma.franchiseEmployee.create({
            data: {
                franchiseId,
                department,
                role: employeeRole,
                teamLeadId: finalTeamLeadId,
                employeeName,
                mobileNumber,
                alternateNumber: alternateNumber || null,
                email,
                password: hashedPassword,
                status: status || "ACTIVE",
                createdType: "FRANCHISE",
                createdBy: franchise?.name || null,
            },
            select: employeeSelect,
        });
        return res.status(201).json({
            success: true,
            data: employee,
            message: "Employee created successfully",
        });
    }
    catch (error) {
        console.error("CREATE FRANCHISE EMPLOYEE ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create employee",
        });
    }
};
// ─── LIST ───────────────────────────────────────────────
export const getFranchiseEmployees = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const employees = await prisma.franchiseEmployee.findMany({
            where: { franchiseId },
            select: employeeSelect,
            orderBy: { id: "desc" },
        });
        return res.status(200).json({ success: true, data: employees });
    }
    catch (error) {
        console.error("GET FRANCHISE EMPLOYEES ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch employees",
        });
    }
};
// ─── GET BY ID ──────────────────────────────────────────
export const getFranchiseEmployeeById = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid employee ID");
        const employee = await prisma.franchiseEmployee.findFirst({
            where: { id, franchiseId },
            select: employeeSelect,
        });
        if (!employee) {
            return sendError(res, 404, "Employee not found");
        }
        return res.status(200).json({ success: true, data: employee });
    }
    catch (error) {
        console.error("GET FRANCHISE EMPLOYEE BY ID ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch employee",
        });
    }
};
// ─── UPDATE ─────────────────────────────────────────────
export const updateFranchiseEmployee = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid employee ID");
        const existing = await prisma.franchiseEmployee.findFirst({
            where: { id, franchiseId },
            select: { id: true },
        });
        if (!existing) {
            return sendError(res, 404, "Employee not found");
        }
        // Duplicate check excluding self, scoped to franchise
        const duplicate = await prisma.franchiseEmployee.findFirst({
            where: {
                franchiseId,
                AND: [
                    { id: { not: id } },
                    {
                        OR: [
                            ...(req.body.email ? [{ email: req.body.email }] : []),
                            ...(req.body.mobileNumber
                                ? [{ mobileNumber: req.body.mobileNumber }]
                                : []),
                        ],
                    },
                ],
            },
            select: { email: true, mobileNumber: true },
        });
        if (duplicate) {
            return sendError(res, 400, duplicate.email === req.body.email
                ? "Email already exists"
                : "Mobile number already exists");
        }
        // Team lead must belong to franchise (if provided)
        let finalTeamLeadId = null;
        if (req.body.teamLeadId) {
            const tl = await prisma.franchiseEmployee.findFirst({
                where: { id: Number(req.body.teamLeadId), franchiseId },
                select: { id: true },
            });
            if (!tl) {
                return sendError(res, 400, "Invalid team lead for this franchise");
            }
            finalTeamLeadId = tl.id;
        }
        const updateData = {
            department: req.body.department,
            role: req.body.role,
            teamLeadId: finalTeamLeadId,
            employeeName: req.body.employeeName,
            mobileNumber: req.body.mobileNumber,
            alternateNumber: req.body.alternateNumber || null,
            email: req.body.email,
            status: req.body.status,
        };
        if (req.body.password) {
            updateData.password = await bcrypt.hash(req.body.password, 10);
        }
        const employee = await prisma.franchiseEmployee.update({
            where: { id },
            data: updateData,
            select: employeeSelect,
        });
        return res.status(200).json({
            success: true,
            data: employee,
            message: "Employee updated successfully",
        });
    }
    catch (error) {
        console.error("UPDATE FRANCHISE EMPLOYEE ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update employee",
        });
    }
};
// ─── DELETE ─────────────────────────────────────────────
export const deleteFranchiseEmployee = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid employee ID");
        const existing = await prisma.franchiseEmployee.findFirst({
            where: { id, franchiseId },
            select: { id: true },
        });
        if (!existing) {
            return sendError(res, 404, "Employee not found");
        }
        await prisma.franchiseEmployee.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Employee deleted successfully",
        });
    }
    catch (error) {
        console.error("DELETE FRANCHISE EMPLOYEE ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete employee",
        });
    }
};
// ─── TOGGLE STATUS ──────────────────────────────────────
export const toggleFranchiseEmployeeStatus = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const id = parseId(req.params.id);
        if (!id)
            return sendError(res, 400, "Invalid employee ID");
        const employee = await prisma.franchiseEmployee.findFirst({
            where: { id, franchiseId },
            select: { id: true, status: true },
        });
        if (!employee) {
            return sendError(res, 404, "Employee not found");
        }
        const updated = await prisma.franchiseEmployee.update({
            where: { id },
            data: {
                status: employee.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
            },
            select: { id: true, status: true },
        });
        return res.status(200).json({ success: true, data: updated });
    }
    catch (error) {
        console.error("TOGGLE FRANCHISE EMPLOYEE STATUS ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update status",
        });
    }
};
// ─── DEPARTMENTS (global master for now) ────────────────
export const getFranchiseDepartments = async (_req, res) => {
    try {
        const departments = await prisma.department.findMany({
            orderBy: { name: "asc" },
        });
        return res.status(200).json({ success: true, data: departments });
    }
    catch (error) {
        console.error("GET FRANCHISE DEPARTMENTS ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch departments",
        });
    }
};
// ─── ROLES BY DEPARTMENT ────────────────────────────────
export const getFranchiseRolesByDepartment = async (req, res) => {
    try {
        const departmentId = parseId(req.params.departmentId);
        if (!departmentId) {
            return sendError(res, 400, "Invalid department ID");
        }
        const roles = await prisma.role.findMany({
            where: { departmentId },
            orderBy: { roleName: "asc" },
        });
        return res.status(200).json({ success: true, data: roles });
    }
    catch (error) {
        console.error("GET FRANCHISE ROLES BY DEPARTMENT ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch roles",
        });
    }
};
// ─── TEAM LEADS (franchise-scoped) ──────────────────────
export const getFranchiseTeamLeads = async (req, res) => {
    try {
        const franchiseId = getFranchiseId(req);
        const { department } = req.query;
        const teamLeads = await prisma.franchiseEmployee.findMany({
            where: {
                franchiseId,
                ...(department ? { department: String(department) } : {}),
                role: "Team Lead",
                status: "ACTIVE",
            },
            select: { id: true, employeeName: true },
            orderBy: { employeeName: "asc" },
        });
        return res.json({ success: true, data: teamLeads });
    }
    catch (error) {
        console.error("GET FRANCHISE TEAM LEADS ERROR:", error);
        return res.status(500).json({
            success: false,
            message: "Failed",
        });
    }
};
//# sourceMappingURL=employee.js.map