import mammoth from "mammoth";

export interface ParsedResume {
  rawText: string;
  email?: string;
  phone?: string;
}

/**
 * 解析 DOCX 文件 - 服务端使用
 */
export async function parseDocx(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } catch (error) {
    console.error("DOCX 解析失败:", error);
    throw new Error("DOCX 解析失败");
  }
}

/**
 * 解析简历文件（仅 DOCX）
 */
export async function parseResume(
  fileBuffer: Buffer,
  fileType: "pdf" | "docx"
): Promise<ParsedResume> {
  if (fileType !== "docx") {
    throw new Error("服务端仅支持 DOCX 解析，PDF 请在前端解析");
  }

  const rawText = await parseDocx(fileBuffer);

  // 简单提取联系信息
  const emailMatch = rawText.match(/[\w.-]+@[\w.-]+\.\w+/);
  const phoneMatch = rawText.match(/1[3-9]\d{9}/);

  return {
    rawText: rawText.trim(),
    email: emailMatch?.[0],
    phone: phoneMatch?.[0],
  };
}
