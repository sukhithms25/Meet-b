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

    // 🔥 Use transaction to avoid race conditions
    const result = await prisma.$transaction(async (tx) => {
      const meeting = await tx.meeting.findUnique({
        where: { id: meetingId },
      });

      if (!meeting) {
        throw new Error("NOT_FOUND");
      }

      if (meeting.hostId !== auth.userId) {
        throw new Error("NOT_HOST");
      }

      if (!meeting.isActive) {
        throw new Error("ALREADY_ENDED");
      }

      const updatedMeeting = await tx.meeting.update({
        where: { id: meetingId },
        data: {
          isActive: false,
          endedAt: new Date(),
        },
      });

      return updatedMeeting;
    });

    return NextResponse.json({
      message: "Meeting ended successfully",
      meeting: result,
    });

  } catch (error: any) {
    console.error("END ERROR:", error);

    if (error.message === "NOT_FOUND") {
      return NextResponse.json(
        { error: "Meeting not found" },
        { status: 404 }
      );
    }

    if (error.message === "NOT_HOST") {
      return NextResponse.json(
        { error: "Only host can end meeting" },
        { status: 403 }
      );
    }

    if (error.message === "ALREADY_ENDED") {
      return NextResponse.json(
        { error: "Meeting already ended" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to end meeting" },
      { status: 500 }
    );
  }
}