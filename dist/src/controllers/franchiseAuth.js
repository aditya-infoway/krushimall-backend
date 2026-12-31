import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";
const toUser = ({ password, ...rest }) => ({ ...rest, role: "Franchise" });
export const franchiseLogin = async (req, res) => {
    try {
        const { email, password } = req.body ?? {};
        if (!email || !password) {
            return res
                .status(400)
                .json({ message: "Email and password are required" });
        }
        const franchise = await prisma.franchise.findUnique({
            where: { email: String(email).trim().toLowerCase() },
        });
        if (!franchise ||
            !(await bcrypt.compare(String(password), franchise.password))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        if (!franchise.isActive) {
            return res
                .status(403)
                .json({ message: "Your franchise account is inactive" });
        }
        const token = jwt.sign({
            id: franchise.id,
            email: franchise.email,
            name: franchise.name,
            role: "Franchise",
        }, process.env.FRANCHISE_JWT_SECRET, { expiresIn: "7d" });
        return res.json({ token, user: toUser(franchise) });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Something went wrong." });
    }
};
export const franchiseMe = (req, res) => res.json({ user: toUser(req.franchise) });
//# sourceMappingURL=franchiseAuth.js.map