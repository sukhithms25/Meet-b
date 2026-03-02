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

        const { meetingId, fileUrl, duration } = await req.json();

        if (!meetingId || !fileUrl) {
            return NextResponse.json(
                { error: "meetingId and fileUrl are required" },
                { status: 400 }
            );
        }

        const meeting = await prisma.meeting.findUnique({
            where: { id: meetingId },
        });

        if (!meeting) {
            return NextResponse.json(
                { error: "Meeting not found" },
                { status: 404 }
            );
        }

        if (meeting.isActive) {
            return NextResponse.json(
                { error: "Meeting must be ended before uploading recording" },
                { status: 400 }
            );
        }

        const existingRecording = await prisma.recording.findUnique({
            where: { meetingId },
        });

        if (existingRecording) {
            return NextResponse.json(
                { error: "Recording already exists for this meeting" },
                { status: 400 }
            );
        }

        const recording = await prisma.recording.create({
            data: {
                meetingId,
                fileUrl,
                duration,
                status: "PENDING",
            },
        });

        return NextResponse.json({
            message: "Recording uploaded successfully",
            recording,
        });

    } catch (error) {
        console.error("UPLOAD ERROR:", error);
        return NextResponse.json(
            { error: "Failed to upload recording" },
            { status: 500 }
        );
    }
}
