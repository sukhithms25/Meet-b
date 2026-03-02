import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/jwt";

export function authenticate(req: Request) {
    const authHeader = req.headers.get("authorization");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return { error: "Unauthorized", status: 401 };
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = verifyToken(token);
        return { userId: decoded.userId };
    } catch (error) {
        return { error: "Invalid token", status: 401 };
    }
}
