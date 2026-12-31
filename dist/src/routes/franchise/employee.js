import { Router } from "express";
import { createFranchiseEmployee, getFranchiseEmployees, getFranchiseEmployeeById, updateFranchiseEmployee, deleteFranchiseEmployee, toggleFranchiseEmployeeStatus, getFranchiseDepartments, getFranchiseRolesByDepartment, getFranchiseTeamLeads, } from "../../controllers/franchise/employee.js";
import { verifyFranchise } from "../../middleware/verifyFranchise.js";
const router = Router();
router.use(verifyFranchise);
// Static paths first
router.get("/departments", getFranchiseDepartments);
router.get("/roles/department/:departmentId", getFranchiseRolesByDepartment);
router.get("/team-leads", getFranchiseTeamLeads);
// CRUD
router.post("/", createFranchiseEmployee);
router.get("/", getFranchiseEmployees);
router.put("/:id", updateFranchiseEmployee);
router.delete("/:id", deleteFranchiseEmployee);
router.patch("/toggle-status/:id", toggleFranchiseEmployeeStatus);
router.get("/:id", getFranchiseEmployeeById);
export default router;
//# sourceMappingURL=employee.js.map