import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";
export const verifyFranchise = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        const decoded = jwt.verify(token, process.env.FRANCHISE_JWT_SECRET);
        const franchise = await prisma.franchise.findUnique({
            where: { id: decoded.id },
        });
        if (!franchise?.isActive)
            return res.status(401).json({ message: "Unauthorized" });
        req.franchise = franchise;
        next();
    }
    catch {
        return res.status(401).json({ message: "Invalid token" });
    }
};
//# sourceMappingURL=verifyFranchise.js.map