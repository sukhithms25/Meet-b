import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authenticate } from "@/lib/auth-middleware";

export async function GET(
    req: Request,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const auth = authenticate(req);

        if ("error" in auth) {
            return NextResponse.json(
                { error: auth.error },
                { status: auth.status }
            );
        }

        // Fix for Next.js 15: await context.params
        const { id: meetingId } = await context.params;

        if (!meetingId) {
            return NextResponse.json(
                { error: "Meeting ID missing" },
                { status: 400 }
            );
        }

        const meeting = await prisma.meeting.findUnique({
            where: { id: meetingId },
            include: {
                recording: true,
                transcript: true,
                summary: true,
                participants: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            },
                        },
                    },
                },
            },
        });

        if (!meeting) {
            return NextResponse.json(
                { error: "Meeting not found" },
                { status: 404 }
            );
        }

        return NextResponse.json({
            meetingId: meeting.id,
            title: meeting.title,
            isActive: meeting.isActive,
            recordingStatus: meeting.recording?.status ?? null,
            transcript: meeting.transcript?.content ?? null,
            summary: meeting.summary ?? null,
            participants: meeting.participants,
        });

    } catch (error) {
        console.error("INSIGHTS ERROR:", error);
        return NextResponse.json(
            { error: "Failed to fetch insights" },
            { status: 500 }
        );
    }
}
