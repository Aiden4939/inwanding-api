import express from "express";
import pg from "pg";

const { Pool } = pg;

const app = express();
app.use(express.json());

// 由環境變數帶入（docker compose 會設定）
const pool = new Pool({
  host: process.env.DB_HOST || "db",
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || "appdb",
  user: process.env.DB_USER || "appuser",
  password: process.env.DB_PASSWORD || "supersecretpassword",
  max: 10,
  idleTimeoutMillis: 30_000,
});

async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1;");
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
});

// 建表（第一次啟動自動做）
app.post("/_init", async (req, res) => {
  try {
    await ensureSchema();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
});

// 新增 user
app.post("/users", async (req, res) => {
  try {
    await ensureSchema();
    const name = String(req.body?.name || "").trim();
    if (!name) return res.status(400).json({ ok: false, error: "name is required" });

    const r = await pool.query(
      "INSERT INTO users (name) VALUES ($1) RETURNING id, name, created_at;",
      [name]
    );
    res.json({ ok: true, user: r.rows[0] });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
});

// 列出 users
app.get("/users", async (req, res) => {
  try {
    await ensureSchema();
    const r = await pool.query("SELECT id, name, created_at FROM users ORDER BY id DESC LIMIT 50;");
    res.json({ ok: true, users: r.rows });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`[api] listening on :${port}`);
});
