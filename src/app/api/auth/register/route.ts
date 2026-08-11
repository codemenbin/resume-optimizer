import { NextRequest, NextResponse } from "next/server";
import { createUser, generateToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "邮箱和密码不能为空" },
        { status: 400 }
      );
    }

    const user = createUser(email, password);
    const token = generateToken(user.id, user.email);

    return NextResponse.json({ token, email: user.email });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "注册失败" },
      { status: 400 }
    );
  }
}
