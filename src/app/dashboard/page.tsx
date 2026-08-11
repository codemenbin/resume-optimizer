"use client";

import { useState, useEffect } from "react";
import {
  Card,
  Upload,
  Button,
  Input,
  Spin,
  message,
  Row,
  Col,
  Typography,
  Divider,
  List,
  Tag,
  Progress,
} from "antd";
import {
  UploadOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  LogoutOutlined,
} from "@ant-design/icons";
import { useRouter } from "next/navigation";

const { Title, Text } = Typography;
const { TextArea } = Input;

interface OptimizationResult {
  optimizedResume: {
    name: string;
    email: string;
    phone: string;
    education: string[];
    experience: string[];
    skills: string[];
    projects: string[];
  };
  reasons: string[];
}

interface AtsResult {
  totalScore: number;
  keywordScore: number;
  formatScore: number;
  relevanceScore: number;
  skillScore: number;
  suggestions: string[];
}

export default function Dashboard() {
  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [optimizedResult, setOptimizedResult] = useState<OptimizationResult | null>(null);
  const [atsResult, setAtsResult] = useState<AtsResult | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/");
    } else {
      setUserEmail(localStorage.getItem("email") || '');
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    router.push("/");
  };

  const handleFileUpload = async (info: any) => {
    const fileObj = info.file?.originFileObj || info.file;
    if (!fileObj) {
      message.error("文件读取失败");
      return;
    }

    if (info.file?.status === "uploading") return;
    if (info.file?.status === "error") {
      message.error("文件上传失败");
      return;
    }

    const fileName = info.file?.name || (fileObj as any)?.name || "resume.docx";
    setFile(fileObj as File);
    setLoading(true);

    try {
      const fileType = fileName.toLowerCase().endsWith(".pdf") ? "pdf" : "docx";
      let text = "";

      if (fileType === "pdf") {
        // 前端 PDF 解析 - 使用 pdfjs-dist
        const arrayBuffer = await fileObj.arrayBuffer();
        const pdfjsLib = await import("pdfjs-dist");

        // 使用匹配版本的 worker (pdfjs-dist@5.6.205)
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/5.6.205/pdf.worker.min.mjs`;

        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const textParts: string[] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          textParts.push(content.items.map((item: any) => item.str).join(" "));
        }
        text = textParts.join("\n");
      } else {
        // DOCX 发送到后端解析
        const formData = new FormData();
        formData.append("file", fileObj as File);
        formData.append("fileType", "docx");
        const res = await fetch("/api/resume/parse", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "解析失败");
        text = data.rawText;
      }

      setResumeText(text);
      message.success("简历解析成功");
    } catch (e: any) {
      console.error("解析错误:", e);
      message.error(e.message || "解析失败");
    } finally {
      setLoading(false);
    }
  };

  const handleOptimize = async () => {
    if (!resumeText) {
      message.warning("请先上传简历");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/resume/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, jobDescription }),
      });
      const data = await res.json();
      if (res.ok) {
        setOptimizedResult(data);
        message.success("优化完成");
      } else {
        message.error(data.error || "优化失败");
      }
    } catch {
      message.error("优化失败");
    } finally {
      setLoading(false);
    }
  };

  const handleAtsScore = async () => {
    if (!resumeText || !jobDescription) {
      message.warning("请先上传简历并输入职位描述");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/resume/ats-score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, jobDescription }),
      });
      const data = await res.json();
      if (res.ok) {
        setAtsResult(data);
        message.success("评分完成");
      } else {
        message.error(data.error || "评分失败");
      }
    } catch {
      message.error("评分失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <Title level={2} className="m-0">
              <RobotOutlined /> AI简历优化器
            </Title>
            <Text type="secondary">
              欢迎，{userEmail}
            </Text>
          </div>
          <Button icon={<LogoutOutlined />} onClick={handleLogout}>
            退出
          </Button>
        </div>

        <Row gutter={16}>
          {/* Left Column - Input */}
          <Col span={12}>
            <Card title="上传简历" className="mb-4">
              <Upload
                accept=".pdf,.docx"
                showUploadList={false}
                beforeUpload={() => false}
                onChange={handleFileUpload}
              >
                <Button icon={<UploadOutlined />}>选择简历文件 (PDF/DOCX)</Button>
              </Upload>
              {file && (
                <Text type="secondary" className="ml-4">
                  已选择: {file.name}
                </Text>
              )}
            </Card>

            <Card title="简历内容" className="mb-4">
              <TextArea
                rows={10}
                placeholder="简历文本将自动解析显示在这里..."
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
              />
            </Card>

            <Card title="目标职位描述 (JD)" className="mb-4">
              <TextArea
                rows={6}
                placeholder="粘贴目标职位描述，提升优化效果..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
              />
              <div className="mt-4 flex gap-4">
                <Button
                  type="primary"
                  icon={<RobotOutlined />}
                  onClick={handleOptimize}
                  loading={loading}
                >
                  AI优化简历
                </Button>
                <Button
                  icon={<SafetyCertificateOutlined />}
                  onClick={handleAtsScore}
                  loading={loading}
                >
                  ATS评分
                </Button>
              </div>
            </Card>
          </Col>

          {/* Right Column - Output */}
          <Col span={12}>
            <Spin spinning={loading}>
              {/* Optimization Result */}
              <Card
                title={
                  <>
                    <RobotOutlined /> 优化结果
                  </>
                }
                className="mb-4"
              >
                {optimizedResult ? (
                  <div>
                    <Title level={5}>{optimizedResult.optimizedResume.name}</Title>
                    <Text type="secondary">
                      {optimizedResult.optimizedResume.email} |{" "}
                      {optimizedResult.optimizedResume.phone}
                    </Text>

                    <Divider>教育背景</Divider>
                    <List
                      size="small"
                      dataSource={optimizedResult.optimizedResume.education}
                      renderItem={(item) => <List.Item>{item}</List.Item>}
                    />

                    <Divider>工作经历</Divider>
                    <List
                      size="small"
                      dataSource={optimizedResult.optimizedResume.experience}
                      renderItem={(item) => <List.Item>{item}</List.Item>}
                    />

                    <Divider>技能</Divider>
                    <div className="flex flex-wrap gap-2">
                      {optimizedResult.optimizedResume.skills.map((skill, i) => (
                        <Tag key={i} color="blue">{skill}</Tag>
                      ))}
                    </div>

                    <Divider>优化理由</Divider>
                    <List
                      size="small"
                      dataSource={optimizedResult.reasons}
                      renderItem={(reason, i) => (
                        <List.Item>
                          <Text type="secondary">{i + 1}. {reason}</Text>
                        </List.Item>
                      )}
                    />
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Text type="secondary">点击"AI优化简历"开始优化</Text>
                  </div>
                )}
              </Card>

              {/* ATS Score Result */}
              <Card
                title={
                  <>
                    <SafetyCertificateOutlined /> ATS评分
                  </>
                }
              >
                {atsResult ? (
                  <div>
                    <div className="text-center mb-6">
                      <Progress
                        type="circle"
                        percent={Math.round(atsResult.totalScore)}
                        size={120}
                        strokeColor={
                          atsResult.totalScore >= 70
                            ? "#52c41a"
                            : atsResult.totalScore >= 50
                            ? "#faad14"
                            : "#f5222d"
                        }
                      />
                      <Title level={4} className="mt-4">
                        {atsResult.totalScore >= 70
                          ? "优秀"
                          : atsResult.totalScore >= 50
                          ? "一般"
                          : "需要改进"}
                      </Title>
                    </div>

                    <Row gutter={16} className="mb-4">
                      <Col span={12}>
                        <Text type="secondary">关键词匹配</Text>
                        <Progress percent={atsResult.keywordScore} size="small" />
                      </Col>
                      <Col span={12}>
                        <Text type="secondary">格式规范</Text>
                        <Progress percent={atsResult.formatScore} size="small" />
                      </Col>
                      <Col span={12}>
                        <Text type="secondary">经历相关</Text>
                        <Progress percent={atsResult.relevanceScore} size="small" />
                      </Col>
                      <Col span={12}>
                        <Text type="secondary">技能匹配</Text>
                        <Progress percent={atsResult.skillScore} size="small" />
                      </Col>
                    </Row>

                    <Divider>优化建议</Divider>
                    <List
                      size="small"
                      dataSource={atsResult.suggestions}
                      renderItem={(suggestion) => (
                        <List.Item>
                          <Text>{suggestion}</Text>
                        </List.Item>
                      )}
                    />
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Text type="secondary">
                      输入职位描述后点击"ATS评分"查看评分结果
                    </Text>
                  </div>
                )}
              </Card>
            </Spin>
          </Col>
        </Row>
      </div>
    </div>
  );
}
