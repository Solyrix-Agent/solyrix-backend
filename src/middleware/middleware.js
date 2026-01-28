import prisma from "../helper/prisma.js";

async function authMiddleware(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ error: "Unauthorized: No token provided" });
        }
        const token = authHeader.split(" ")[1];
        const user = await prisma.user.findUnique({ where: { token: token } });
        if (!user) {
            return res.status(403).json({ error: "Forbidden: Invalid token" });
        }
        req.user = user;
        next();
    } catch (error) {
        console.error("Auth middleware error:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
}
export { authMiddleware };
