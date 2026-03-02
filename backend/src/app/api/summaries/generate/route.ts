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

        const { meetingId } = await req.json();

        if (!meetingId) {
            return NextResponse.json(
                { error: "meetingId is required" },
                { status: 400 }
            );
        }

        // 1️⃣ Check transcript exists
        const transcript = await prisma.transcript.findUnique({
            where: { meetingId },
        });

        if (!transcript) {
            return NextResponse.json(
                { error: "Transcript not found" },
                { status: 404 }
            );
        }

        // 2️⃣ Check summary does not already exist
        const existingSummary = await prisma.summary.findUnique({
            where: { meetingId },
        });

        if (existingSummary) {
            return NextResponse.json(
                { error: "Summary already generated" },
                { status: 400 }
            );
        }

        // 3️⃣ Simulated AI summary generation
        const overview = "Meeting focused on quarterly goals and performance improvements.";

        const actionItems = [
            "Prepare financial report",
            "Review performance metrics",
            "Schedule follow-up meeting"
        ];

        // 4️⃣ Create summary
        const summary = await prisma.summary.create({
            data: {
                meetingId,
                overview,
                actionItems,
            },
        });

        return NextResponse.json({
            message: "Summary generated successfully",
            summary,
        });

    } catch (error) {
        console.error("SUMMARY ERROR:", error);
        return NextResponse.json(
            { error: "Failed to generate summary" },
            { status: 500 }
        );
    }
}
