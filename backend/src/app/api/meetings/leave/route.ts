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

      const participant = await tx.participant.findFirst({
        where: {
          meetingId,
          userId: auth.userId,
        },
      });

      if (!participant) {
        throw new Error("NOT_PARTICIPANT");
      }

      // 🔥 If host leaves → end meeting
      if (meeting.hostId === auth.userId) {
        const updatedMeeting = await tx.meeting.update({
          where: { id: meetingId },
          data: {
            isActive: false,
            endedAt: new Date(),
          },
        });

        return { type: "HOST_LEFT", meeting: updatedMeeting };
      }

      // Normal participant leave
      await tx.participant.delete({
        where: { id: participant.id },
      });

      return { type: "PARTICIPANT_LEFT" };
    });

    if (result.type === "HOST_LEFT") {
      return NextResponse.json({
        message: "Host left. Meeting ended.",
        meeting: result.meeting,
      });
    }

    return NextResponse.json({
      message: "Left meeting successfully",
    });

  } catch (error: any) {
    console.error("LEAVE ERROR:", error);

    if (error.message === "NOT_FOUND") {
      return NextResponse.json(
        { error: "Meeting not found" },
        { status: 404 }
      );
    }

    if (error.message === "NOT_PARTICIPANT") {
      return NextResponse.json(
        { error: "You are not part of this meeting" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to leave meeting" },
      { status: 500 }
    );
  }
}