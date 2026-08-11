import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const JWT_SECRET = process.env.JWT_SECRET || "resume-optimizer-secret-key";
const dbDir = path.join(process.cwd(), "data");
const dbPath = path.join(dbDir, "users.db");

// 确保 data 目录存在
function ensureDataDir() {
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
}

// 初始化数据库
function getDb() {
  ensureDataDir();
  const db = new Database(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  return db;
}

export interface User {
  id: number;
  email: string;
  password: string;
  created_at: string;
}

export function createUser(email: string, password: string) {
  const db = getDb();
  const hashedPassword = bcrypt.hashSync(password, 10);

  try {
    const stmt = db.prepare("INSERT INTO users (email, password) VALUES (?, ?)");
    const result = stmt.run(email, hashedPassword);
    return { id: result.lastInsertRowid as number, email };
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string };
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
      throw new Error("邮箱已被注册");
    }
    throw error;
  } finally {
    db.close();
  }
}

export function findUserByEmail(email: string) {
  const db = getDb();
  try {
    const stmt = db.prepare("SELECT * FROM users WHERE email = ?");
    const user = stmt.get(email) as User | undefined;
    return user;
  } finally {
    db.close();
  }
}

export function verifyPassword(password: string, hashedPassword: string) {
  return bcrypt.compareSync(password, hashedPassword);
}

export function generateToken(userId: number, email: string) {
  return jwt.sign({ userId, email }, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string) {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: number; email: string };
  } catch {
    return null;
  }
}
