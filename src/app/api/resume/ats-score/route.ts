import { NextRequest, NextResponse } from "next/server";
import { atsScoreResume, extractJson } from "@/lib/minimax";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { resumeText, jobDescription } = body;

    if (!resumeText || !jobDescription) {
      return NextResponse.json(
        { error: "缺少简历文本或职位描述" },
        { status: 400 }
      );
    }

    const result = await atsScoreResume(resumeText, jobDescription);
    const parsed = extractJson(result);

    if (!parsed) {
      return NextResponse.json(
        { error: "AI 返回格式错误，请重试" },
        { status: 500 }
      );
    }

    return NextResponse.json(parsed);
  } catch (error: any) {
    console.error("ATS 评分失败:", error);
    return NextResponse.json(
      { error: error.message || "ATS 评分失败" },
      { status: 500 }
    );
  }
}
