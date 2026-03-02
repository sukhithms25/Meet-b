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

        if (!auth.userId) {
            return NextResponse.json(
                { error: "Invalid authentication payload" },
                { status: 401 }
            );
        }

        const body = await req.json();
        const { meetingId } = body;

        if (!meetingId || typeof meetingId !== "string") {
            return NextResponse.json(
                { error: "Meeting ID is required" },
                { status: 400 }
            );
        }

        const result = await prisma.$transaction(async (tx) => {
            const meeting = await tx.meeting.findUnique({
                where: { id: meetingId },
            });

            if (!meeting) {
                throw new Error("NOT_FOUND");
            }

            if (!meeting.isActive) {
                throw new Error("INACTIVE");
            }

            const existingParticipant = await tx.participant.findFirst({
                where: {
                    meetingId,
                    userId: auth.userId,
                },
            });

            if (existingParticipant) {
                throw new Error("ALREADY_JOINED");
            }

            await tx.participant.create({
                data: {
                    meetingId,
                    userId: auth.userId,
                },
            });

            return meeting;
        });

        return NextResponse.json({
            message: "Joined meeting successfully",
            meeting: result,
        });

    } catch (error: any) {
        console.error("JOIN ERROR:", error);

        if (error.message === "NOT_FOUND") {
            return NextResponse.json(
                { error: "Meeting not found" },
                { status: 404 }
            );
        }

        if (error.message === "INACTIVE") {
            return NextResponse.json(
                { error: "Meeting is not active" },
                { status: 400 }
            );
        }

        if (error.message === "ALREADY_JOINED") {
            return NextResponse.json(
                { error: "Already joined this meeting" },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { error: "Failed to join meeting" },
            { status: 500 }
        );
    }
}