"use client";

import { useState } from "react";
import { Form, Input, Button, Card, message, Tabs, Upload, Typography } from "antd";
import { UserOutlined, LockOutlined, UploadOutlined, FileTextOutlined } from "@ant-design/icons";
import { useRouter } from "next/navigation";

const { Title, Text } = Typography;

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("login");
  const router = useRouter();

  const onLogin = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("email", data.email);
        message.success("登录成功");
        router.push("/dashboard");
      } else {
        message.error(data.error);
      }
    } catch {
      message.error("登录失败");
    } finally {
      setLoading(false);
    }
  };

  const onRegister = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("email", data.email);
        message.success("注册成功");
        router.push("/dashboard");
      } else {
        message.error(data.error);
      }
    } catch {
      message.error("注册失败");
    } finally {
      setLoading(false);
    }
  };

  const tabItems = [
    {
      key: "login",
      label: "登录",
      children: (
        <Form onFinish={onLogin} layout="vertical">
          <Form.Item name="email" rules={[{ required: true, message: "请输入邮箱" }]}>
            <Input prefix={<UserOutlined />} placeholder="邮箱" size="large" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: "请输入密码" }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            登录
          </Button>
        </Form>
      ),
    },
    {
      key: "register",
      label: "注册",
      children: (
        <Form onFinish={onRegister} layout="vertical">
          <Form.Item name="email" rules={[{ required: true, message: "请输入邮箱" }]}>
            <Input prefix={<UserOutlined />} placeholder="邮箱" size="large" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: "请输入密码" }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            注册
          </Button>
        </Form>
      ),
    },
  ];

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-gradient-to-b from-blue-50 to-white p-8">
      <Card className="w-full max-w-md shadow-lg">
        <div className="text-center mb-8">
          <FileTextOutlined className="text-4xl text-blue-500 mb-4" />
          <Title level={2}>AI简历优化器</Title>
          <Text type="secondary">智能优化简历，轻松通过ATS筛选</Text>
        </div>

        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
          centered
        />
      </Card>

      <Text type="secondary" className="mt-8 text-sm">
        上传简历 → AI优化 → 获取高分
      </Text>
    </div>
  );
}
