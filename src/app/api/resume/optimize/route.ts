import { NextRequest, NextResponse } from "next/server";
import { optimizeResume, extractJson } from "@/lib/minimax";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { resumeText, jobDescription } = body;

    if (!resumeText) {
      return NextResponse.json(
        { error: "缺少简历文本" },
        { status: 400 }
      );
    }

    const result = await optimizeResume(resumeText, jobDescription);
    const parsed = extractJson(result);

    if (!parsed) {
      return NextResponse.json(
        { error: "AI 返回格式错误，请重试" },
        { status: 500 }
      );
    }

    return NextResponse.json(parsed);
  } catch (error: any) {
    console.error("优化简历失败:", error);
    return NextResponse.json(
      { error: error.message || "优化简历失败" },
      { status: 500 }
    );
  }
}
