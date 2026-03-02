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

    const recording = await prisma.recording.findUnique({
      where: { meetingId },
    });

    if (!recording) {
      return NextResponse.json(
        { error: "Recording not found" },
        { status: 404 }
      );
    }

    if (recording.status === "PROCESSING") {
      return NextResponse.json(
        { error: "Transcript is already being generated" },
        { status: 400 }
      );
    }

    if (recording.status === "COMPLETED") {
      return NextResponse.json(
        { error: "Transcript already generated" },
        { status: 400 }
      );
    }

    // Mark as PROCESSING
    await prisma.recording.update({
      where: { meetingId },
      data: { status: "PROCESSING" },
    });

    try {
      // Simulated transcript generation
      const transcriptText =
        "Host discussed quarterly goals. " +
        "Second user suggested performance improvements. " +
        "Action item: Prepare financial report.";

      await prisma.transcript.create({
        data: {
          meetingId,
          content: transcriptText,
        },
      });

      // Mark as COMPLETED
      await prisma.recording.update({
        where: { meetingId },
        data: { status: "COMPLETED" },
      });

      return NextResponse.json({
        message: "Transcript generated successfully",
      });

    } catch (processingError) {

      // If transcript fails → mark FAILED
      await prisma.recording.update({
        where: { meetingId },
        data: {
          status: "FAILED",
          error: "Transcript generation failed",
        },
      });

      throw processingError;
    }

  } catch (error) {
    console.error("TRANSCRIPT ERROR:", error);

    return NextResponse.json(
      { error: "Failed to generate transcript" },
      { status: 500 }
    );
  }
}