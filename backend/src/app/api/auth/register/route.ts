import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { generateToken } from "@/lib/jwt";

export async function POST(req: Request) {
    try {
        const { name, email, password } = await req.json();

        if (!name || !email || !password) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return NextResponse.json(
                { error: "User already exists" },
                { status: 400 }
            );
        }

        const hashed = await hashPassword(password);

        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashed,
            },
        });

        const token = generateToken(user.id);

        return NextResponse.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
            },
        });
    } catch (error: any) {
        console.error("REGISTER ERROR:", error);
        return NextResponse.json(
            { error: "Registration failed", details: String(error) },
            { status: 500 }
        );
    }
}