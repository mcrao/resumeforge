import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { generateOutreachMessage } from "@/lib/llm/outreach-generator";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { recruiterName, roleName, companyName, applicantSkill } = body;

    if (!recruiterName || !roleName || !companyName) {
      return NextResponse.json(
        { error: "recruiterName, roleName, and companyName are required" },
        { status: 400 }
      );
    }

    const message = await generateOutreachMessage({
      recruiterName,
      roleName,
      companyName,
      applicantSkill: applicantSkill ?? "relevant experience",
    });

    return NextResponse.json({ success: true, data: { message } });
  } catch (error) {
    console.error("Outreach generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate outreach message" },
      { status: 500 }
    );
  }
}
