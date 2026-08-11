/**
 * MiniMax API 服务
 * 直接使用 fetch 调用 MiniMax API（OpenAI 兼容格式）
 */

/**
 * 从文本中提取 JSON 对象
 */
export function extractJson(text: string): any {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch {
      try {
        return JSON.parse(jsonMatch[0].replace(/[\n\r]/g, ' ').replace(/,\s*([\]}])/g, '$1'));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function getConfig() {
  const apiKey = process.env.MINIMAX_API_KEY;
  if (!apiKey) {
    throw new Error("请在 .env 中配置 MINIMAX_API_KEY");
  }

  // MiniMax API 配置
  // group id 是 MiniMax API 的必需参数
  const groupId = process.env.MINIMAX_GROUP_ID;
  const baseUrl = process.env.MINIMAX_BASE_URL || "https://api.minimax.chat/v1";

  return { apiKey, groupId, baseUrl };
}

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
}

/**
 * 调用 MiniMax Chat API
 */
export async function chat(request: ChatRequest): Promise<string> {
  const { apiKey, baseUrl } = getConfig();

  const url = `${baseUrl}/chat/completions`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("MiniMax API 错误:", response.status, errorText);
    throw new Error(`MiniMax API 错误 ${response.status}: ${errorText.substring(0, 300)}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || "";
}

/**
 * 优化简历
 */
export async function optimizeResume(
  resumeText: string,
  jobDescription?: string
): Promise<string> {
  return chat({
    model: "abab6.5s-chat",
    messages: [
      {
        role: "system",
        content: `你是一位专业的简历优化顾问。请根据目标职位(Job Description)优化简历。

要求：
1. 关键词匹配度提升，使简历更容易通过 ATS 系统
2. 量化成果（将模糊描述改为具体数字）
3. IT 专业术语规范化
4. 去除冗余内容，保留精华
5. 保持真实，不要虚构经历

请以 JSON 格式输出：
{
  "optimizedResume": {
    "name": "姓名",
    "email": "邮箱",
    "phone": "电话",
    "education": ["教育经历"],
    "experience": ["工作经历"],
    "skills": ["技能"],
    "projects": ["项目经验"]
  },
  "reasons": ["优化理由列表"]
}`,
      },
      {
        role: "user",
        content: `目标职位描述：\n${jobDescription || "通用职位"}\n\n原始简历：\n${resumeText}`,
      },
    ],
    temperature: 0.7,
    max_tokens: 4096,
  });
}

/**
 * ATS 评分
 */
export async function atsScoreResume(
  resumeText: string,
  jobDescription: string
): Promise<string> {
  return chat({
    model: "abab6.5s-chat",
    messages: [
      {
        role: "system",
        content: `你是一个 ATS (Applicant Tracking System) 模拟器。请评估简历与职位的匹配度。

从以下维度评分（0-100）：
1. 关键词匹配度
2. 格式规范性
3. 经历相关性
4. 技能匹配度

输出 JSON 格式：
{
  "totalScore": 总分,
  "keywordScore": 关键词分数,
  "formatScore": 格式分数,
  "relevanceScore": 相关性分数,
  "skillScore": 技能分数,
  "suggestions": ["优化建议列表"]
}`,
      },
      {
        role: "user",
        content: `职位描述：\n${jobDescription}\n\n简历内容：\n${resumeText}`,
      },
    ],
    temperature: 0.7,
    max_tokens: 2048,
  });
}
