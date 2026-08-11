import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, email, phone } = body;

    if (!text) {
      return NextResponse.json(
        { error: "缺少简历文本" },
        { status: 400 }
      );
    }

    // 简单返回解析后的结构
    return NextResponse.json({
      rawText: text.trim(),
      email: email || null,
      phone: phone || null,
    });
  } catch (error: any) {
    console.error("解析简历失败:", error);
    return NextResponse.json(
      { error: `解析失败: ${error.message}` },
      { status: 500 }
    );
  }
}
