import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authenticate } from "@/lib/auth-middleware";

export async function POST(req: Request) {
    try {
        const auth = authenticate(req);

        if ("error" in auth) {
            return NextResponse.json(
                { error: auth.error },
                { status: auth.status }
            );
        }

        // 🔥 Ensure we actually have a userId
        if (!auth.userId) {
            return NextResponse.json(
                { error: "Invalid authentication payload" },
                { status: 401 }
            );
        }

        const body = await req.json();
        const { title } = body;

        if (!title || typeof title !== "string") {
            return NextResponse.json(
                { error: "Meeting title is required" },
                { status: 400 }
            );
        }

        // 🔥 Use transaction for atomic operation
        const meeting = await prisma.$transaction(async (tx) => {
            const newMeeting = await tx.meeting.create({
                data: {
                    title,
                    hostId: auth.userId,
                    isActive: true,
                },
            });

            await tx.participant.create({
                data: {
                    userId: auth.userId,
                    meetingId: newMeeting.id,
                },
            });

            return newMeeting;
        });

        return NextResponse.json({
            message: "Meeting created successfully",
            meeting,
        });

    } catch (error) {
        console.error("CREATE ERROR:", error);
        return NextResponse.json(
            { error: "Failed to create meeting", details: String(error) },
            { status: 500 }
        );
    }
}