

// ======================================================
// L!N CREDITOS API
// Worker independiente - Cloudflare + D1
// ======================================================

const SERVICE = "lin-creditos-api";
const DAY = 86400;
const SESSION_DAYS = 30;
const ADMIN_HOURS = 8;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });

const uid = () => crypto.randomUUID();

const randomToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map(x => x.toString(16).padStart(2, "0")).join("");
};

const hash = async value => {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)]
    .map(x => x.toString(16).padStart(2, "0")).join("");
};

const passwordHash = async (password, salt) => {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: new TextEncoder().encode(salt),
    iterations: 210000,
    hash: "SHA-256"
  }, key, 256);

  return [...new Uint8Array(bits)]
    .map(x => x.toString(16).padStart(2, "0")).join("");
};

const equal = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++)
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
};

const bodyOf = async request => {
  try { return await request.json(); }
  catch { return {}; }
};

const amount = value => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > 100000000)
    throw new Error("Importe no válido.");
  return Math.round(n * 100) / 100;
};

const resultRows = result => result?.results || [];
const changes = result => Number(result?.meta?.changes || 0);

async function ensureSchema(DB) {
  await DB.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS credit_applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      dni_encrypted TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at TEXT NOT NULL,
      reviewed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS credit_accounts (
      user_id TEXT PRIMARY KEY,
      limit_amount REAL DEFAULT 0,
      available REAL DEFAULT 0,
      used REAL DEFAULT 0,
      status TEXT DEFAULT 'active',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS withdrawals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      amount REAL NOT NULL,
      frequency TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at TEXT NOT NULL,
      reviewed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS loans (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      withdrawal_id TEXT NOT NULL,
      principal REAL NOT NULL,
      interest_rate REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      balance REAL NOT NULL,
      frequency TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS installments (
      id TEXT PRIMARY KEY,
      loan_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      number INTEGER NOT NULL,
      amount_due REAL NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      paid_at TEXT
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      installment_id TEXT NOT NULL,
      amount REAL NOT NULL,
      receipt_url TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at TEXT NOT NULL,
      reviewed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS bank_settings (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      bank_name TEXT DEFAULT '',
      account_holder TEXT DEFAULT '',
      account_number TEXT DEFAULT '',
      pix_key TEXT DEFAULT '',
      instructions TEXT DEFAULT '',
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS credit_audit (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      admin_action TEXT,
      details TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_applications_user ON credit_applications(user_id);
    CREATE INDEX IF NOT EXISTS idx_withdrawals_user ON withdrawals(user_id);
    CREATE INDEX IF NOT EXISTS idx_loans_user ON loans(user_id);
    CREATE INDEX IF NOT EXISTS idx_installments_user ON installments(user_id);
    CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
  `);
}

async function audit(DB, userId, action, details = "") {
  await DB.prepare(`
    INSERT INTO credit_audit(id,user_id,admin_action,details,created_at)
    VALUES(?,?,?,?,?)
  `).bind(uid(), userId || null, action, String(details), new Date().toISOString()).run();
}

// ======================================================
// CIFRADO DEL DOCUMENTO DE IDENTIDAD
// PII_KEY debe ser una clave aleatoria Base64URL de 32 bytes.
// ======================================================

function decodeBase64URL(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

async function encryptDNI(env, value) {
  if (!env.PII_KEY) throw new Error("Falta configurar PII_KEY.");

  const raw = decodeBase64URL(env.PII_KEY);
  if (raw.length !== 32) throw new Error("PII_KEY debe contener 32 bytes.");

  const key = await crypto.subtle.importKey(
    "raw", raw, "AES-GCM", false, ["encrypt"]
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(value)
  );

  const bytes = new Uint8Array(iv.length + encrypted.byteLength);
  bytes.set(iv);
  bytes.set(new Uint8Array(encrypted), iv.length);

  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

// ======================================================
// AUTENTICACIÓN
// ======================================================

function bearer(request) {
  const value = request.headers.get("Authorization") || "";
  return value.startsWith("Bearer ") ? value.slice(7) : "";
}

async function userAuth(request, DB) {
  const token = bearer(request);
  if (!token) return null;

  const tokenHash = await hash(token);
  const row = await DB.prepare(`
    SELECT s.user_id,u.username,u.name,u.email,u.status
    FROM sessions s
    JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>?
  `).bind(tokenHash, Math.floor(Date.now() / 1000)).first();

  if (!row || row.status !== "active") return null;
  return row;
}

async function adminAuth(request, DB) {
  const token = bearer(request);
  if (!token) return false;

  const tokenHash = await hash(token);
  const row = await DB.prepare(`
    SELECT id FROM admin_sessions
    WHERE token_hash=? AND expires_at>?
  `).bind(tokenHash, Math.floor(Date.now() / 1000)).first();

  return !!row;
}

async function createUserSession(DB, userId) {
  const token = randomToken();
  await DB.prepare(`
    INSERT INTO sessions(id,user_id,token_hash,expires_at,created_at)
    VALUES(?,?,?,?,?)
  `).bind(
    uid(), userId, await hash(token),
    Math.floor(Date.now() / 1000) + SESSION_DAYS * DAY,
    new Date().toISOString()
  ).run();
  return token;
}

async function createAdminSession(DB) {
  const token = randomToken();
  await DB.prepare(`
    INSERT INTO admin_sessions(id,token_hash,expires_at,created_at)
    VALUES(?,?,?,?)
  `).bind(
    uid(), await hash(token),
    Math.floor(Date.now() / 1000) + ADMIN_HOURS * 3600,
    new Date().toISOString()
  ).run();
  return token;
}

// ======================================================
// COMPROBACIONES DE CUOTAS ATRASADAS
// ======================================================

async function overdueCheck(DB, userId) {
  const overdue = await DB.prepare(`
    SELECT COUNT(*) AS total
    FROM installments
    WHERE user_id=? AND status='pending'
    AND julianday('now') - julianday(due_date) > 2
  `).bind(userId).first();

  const blocked = Number(overdue?.total || 0) > 0;

  await DB.prepare(`
    UPDATE credit_accounts SET status=?,updated_at=?
    WHERE user_id=?
  `).bind(
    blocked ? "blocked" : "active",
    new Date().toISOString(),
    userId
  ).run();

  return blocked;
}

// ======================================================
// RESPUESTAS DE USUARIO
// ======================================================

async function dashboard(DB, userId) {
  await overdueCheck(DB, userId);

  const account = await DB.prepare(`
    SELECT * FROM credit_accounts WHERE user_id=?
  `).bind(userId).first();

  const loans = resultRows(await DB.prepare(`
    SELECT * FROM loans WHERE user_id=? ORDER BY created_at DESC
  `).bind(userId).all());

  const installments = resultRows(await DB.prepare(`
    SELECT * FROM installments WHERE user_id=? ORDER BY due_date ASC
  `).bind(userId).all());

  return {
    ok: true,
    dashboard: {
      account: account || {
        limit: 0, available: 0, used: 0, status: "inactive"
      },
      loans,
      installments
    }
  };
}

async function userHistory(DB, userId) {
  const rows = resultRows(await DB.prepare(`
    SELECT 'retiro' AS type,amount,status,created_at
    FROM withdrawals WHERE user_id=?
    UNION ALL
    SELECT 'pago' AS type,amount,status,created_at
    FROM payments WHERE user_id=?
    UNION ALL
    SELECT 'solicitud de crédito' AS type,amount,status,created_at
    FROM credit_applications WHERE user_id=?
    ORDER BY created_at DESC
  `).bind(userId, userId, userId).all());

  return { ok: true, history: rows };
}

// ======================================================
// ADMINISTRACIÓN
// ======================================================

async function adminOverview(DB) {
  const queries = await Promise.all([
    DB.prepare("SELECT COUNT(*) AS n FROM users").first(),
    DB.prepare("SELECT COUNT(*) AS n FROM credit_applications WHERE status='pending'").first(),
    DB.prepare("SELECT COUNT(*) AS n FROM withdrawals WHERE status='pending'").first(),
    DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE status='pending'").first()
  ]);

  return {
    ok: true,
    overview: {
      users: Number(queries[0]?.n || 0),
      applications: Number(queries[1]?.n || 0),
      withdrawals: Number(queries[2]?.n || 0),
      payments: Number(queries[3]?.n || 0)
    }
  };
}

async function decideApplication(DB, body) {
  const id = String(body.id || "");
  const decision = body.decision || body.status;

  if (!id || !["approved", "rejected"].includes(decision))
    throw new Error("Decisión no válida.");

  const app = await DB.prepare(`
    SELECT * FROM credit_applications WHERE id=? AND status='pending'
  `).bind(id).first();

  if (!app) throw new Error("La solicitud no existe o ya fue revisada.");

  if (decision === "rejected") {
    await DB.prepare(`
      UPDATE credit_applications SET status='rejected',reviewed_at=?
      WHERE id=? AND status='pending'
    `).bind(new Date().toISOString(), id).run();
  } else {
    const limit = body.amount ? amount(body.amount) : Number(app.amount);
    const old = await DB.prepare(`
      SELECT * FROM credit_accounts WHERE user_id=?
    `).bind(app.user_id).first();

    const used = Number(old?.used || 0);
    if (limit < used) throw new Error("El nuevo límite no puede ser menor al crédito utilizado.");

    await DB.prepare(`
      INSERT INTO credit_accounts(user_id,limit_amount,available,used,status,updated_at)
      VALUES(?,?,?,?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET
        limit_amount=excluded.limit_amount,
        available=MAX(0,excluded.limit_amount-credit_accounts.used),
        updated_at=excluded.updated_at
    `).bind(
      app.user_id, limit, limit - used, used, "active",
      new Date().toISOString()
    ).run();

    await DB.prepare(`
      UPDATE credit_applications SET status='approved',reviewed_at=?
      WHERE id=? AND status='pending'
    `).bind(new Date().toISOString(), id).run();
  }

  await audit(DB, app.user_id, "application_" + decision, id);
  return { ok: true };
}

async function decideWithdrawal(DB, body) {
  const id = String(body.id || "");
  const decision = body.decision || body.status;

  if (!id || !["approved", "rejected"].includes(decision))
    throw new Error("Decisión no válida.");

  const withdrawal = await DB.prepare(`
    SELECT * FROM withdrawals WHERE id=? AND status='pending'
  `).bind(id).first();

  if (!withdrawal) throw new Error("El retiro no existe o ya fue revisado.");

  if (decision === "rejected") {
    await DB.prepare(`
      UPDATE withdrawals SET status='rejected',reviewed_at=?
      WHERE id=? AND status='pending'
    `).bind(new Date().toISOString(), id).run();

    await audit(DB, withdrawal.user_id, "withdrawal_rejected", id);
    return { ok: true };
  }

  const account = await DB.prepare(`
    SELECT * FROM credit_accounts WHERE user_id=?
  `).bind(withdrawal.user_id).first();

  const principal = Number(withdrawal.amount);
  if (!account || account.status !== "active" || Number(account.available) < principal)
    throw new Error("El usuario no tiene crédito disponible suficiente o está bloqueado.");

  const interestRate = Math.max(0, Math.min(100, Number(body.interest_rate || 0)));
  const total = Math.round(principal * (1 + interestRate / 100) * 100) / 100;
  const loanId = uid();
  const now = new Date();
  const frequency = withdrawal.frequency === "weekly" ? "weekly" : "monthly";
  const count = 4;
  const regular = Math.floor((total / count) * 100) / 100;

  const updateAccount = await DB.prepare(`
    UPDATE credit_accounts
    SET available=available-?,used=used+?,updated_at=?
    WHERE user_id=? AND status='active' AND available>=?
  `).bind(principal, principal, now.toISOString(), withdrawal.user_id, principal).run();

  if (changes(updateAccount) !== 1)
    throw new Error("No se pudo reservar el crédito disponible.");

  try {
    await DB.prepare(`
      INSERT INTO loans(id,user_id,withdrawal_id,principal,interest_rate,total_amount,balance,frequency,status,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?)
    `).bind(
      loanId, withdrawal.user_id, id, principal, interestRate,
      total, total, frequency, "active", now.toISOString()
    ).run();

    for (let i = 1; i <= count; i++) {
      const due = new Date(now);
      if (frequency === "weekly") due.setDate(due.getDate() + 7 * i);
      else due.setDate(due.getDate() + 30 * i);

      const installmentAmount = i === count
        ? Math.round((total - regular * 3) * 100) / 100
        : regular;

      await DB.prepare(`
        INSERT INTO installments(id,loan_id,user_id,number,amount_due,due_date,status)
        VALUES(?,?,?,?,?,?,?)
      `).bind(
        uid(), loanId, withdrawal.user_id, i,
        installmentAmount, due.toISOString().slice(0, 10), "pending"
      ).run();
    }

    await DB.prepare(`
      UPDATE withdrawals SET status='approved',reviewed_at=?
      WHERE id=? AND status='pending'
    `).bind(now.toISOString(), id).run();

  } catch (error) {
    // No se confirma el retiro si falla la creación del préstamo.
    throw new Error("No se pudo completar el préstamo. Revisa el estado de la operación antes de reintentar.");
  }

  await audit(DB, withdrawal.user_id, "withdrawal_approved", id);
  return { ok: true, loan_id: loanId };
}

async function decidePayment(DB, body) {
  const id = String(body.id || "");
  const decision = body.decision || body.status;

  if (!id || !["approved", "rejected"].includes(decision))
    throw new Error("Decisión no válida.");

  const payment = await DB.prepare(`
    SELECT * FROM payments WHERE id=? AND status='pending'
  `).bind(id).first();

  if (!payment) throw new Error("El pago no existe o ya fue revisado.");

  if (decision === "rejected") {
    await DB.prepare(`
      UPDATE payments SET status='rejected',reviewed_at=?
      WHERE id=? AND status='pending'
    `).bind(new Date().toISOString(), id).run();

    await audit(DB, payment.user_id, "payment_rejected", id);
    return { ok: true };
  }

  const installment = await DB.prepare(`
    SELECT * FROM installments WHERE id=? AND user_id=? AND status='pending'
  `).bind(payment.installment_id, payment.user_id).first();

  if (!installment) throw new Error("La cuota ya fue pagada o no existe.");
  if (Number(payment.amount) < Number(installment.amount_due))
    throw new Error("El pago no cubre el importe completo de la cuota.");

  const loan = await DB.prepare(`
    SELECT * FROM loans WHERE id=?
  `).bind(installment.loan_id).first();

  if (!loan) throw new Error("No se encontró el préstamo.");

  const paidAmount = Number(installment.amount_due);
  const account = await DB.prepare(`
    SELECT * FROM credit_accounts WHERE user_id=?
  `).bind(payment.user_id).first();

  const now = new Date().toISOString();

  await DB.prepare(`
    UPDATE installments SET status='paid',paid_at=?
    WHERE id=? AND status='pending'
  `).bind(now, installment.id).run();

  await DB.prepare(`
    UPDATE payments SET status='approved',reviewed_at=?
    WHERE id=? AND status='pending'
  `).bind(now, id).run();

  const newBalance = Math.max(0, Number(loan.balance) - paidAmount);
  await DB.prepare(`
    UPDATE loans SET balance=?,status=?
    WHERE id=?
  `).bind(newBalance, newBalance <= 0 ? "completed" : "active", loan.id).run();

  if (account) {
    const capitalPaid = Math.min(Number(loan.principal), paidAmount);
    const restored = Math.min(Number(account.used), capitalPaid);
    await DB.prepare(`
      UPDATE credit_accounts
      SET used=MAX(0,used-?),available=MIN(limit_amount,available+?),updated_at=?
      WHERE user_id=?
    `).bind(restored, restored, now, payment.user_id).run();
  }

  await overdueCheck(DB, payment.user_id);
  await audit(DB, payment.user_id, "payment_approved", id);
  return { ok: true };
}

// ======================================================
// ROUTER PRINCIPAL
// ======================================================

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers: CORS });

    try {
      if (!env.DB) return json({ ok: false, error: "Falta el binding D1 DB." }, 500);

      await ensureSchema(env.DB);

      const url = new URL(request.url);
      const path = url.pathname.replace(/\/+$/, "") || "/";
      const method = request.method;
      const body = ["POST", "PUT", "PATCH"].includes(method)
        ? await bodyOf(request) : {};

      // HEALTH
      if (path === "/" || path === "/api/health") {
        return json({
          ok: true,
          service: SERVICE,
          time: Math.floor(Date.now() / 1000),
          database: true,
          administrator: !!(env.ADMIN_USER && env.ADMIN_PASSWORD),
          documents: !!env.PII_KEY
        });
      }

      // REGISTRO
      if (path === "/api/register" && method === "POST") {
        const name = String(body.name || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");

        if (name.length < 2 || name.length > 100)
          return json({ ok: false, error: "Nombre no válido." }, 400);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
          return json({ ok: false, error: "Correo no válido." }, 400);
        if (password.length < 8 || password.length > 128)
          return json({ ok: false, error: "La contraseña debe tener entre 8 y 128 caracteres." }, 400);

        const exists = await env.DB.prepare(`
          SELECT id FROM users WHERE email=?
        `).bind(email).first();

        if (exists) return json({ ok: false, error: "Ese correo ya está registrado." }, 409);

        const id = uid();
        const username = "lin_" + crypto.randomUUID().replace(/-/g, "").slice(0, 8);
        const salt = randomToken().slice(0, 32);
        const passHash = await passwordHash(password, salt);

        await env.DB.prepare(`
          INSERT INTO users(id,username,name,email,password_salt,password_hash,status,created_at)
          VALUES(?,?,?,?,?,?,?,?)
        `).bind(
          id, username, name, email, salt, passHash,
          "active", new Date().toISOString()
        ).run();

        await env.DB.prepare(`
          INSERT INTO credit_accounts(user_id,limit_amount,available,used,status,updated_at)
          VALUES(?,0,0,0,'active',?)
        `).bind(id, new Date().toISOString()).run();

        const token = await createUserSession(env.DB, id);
        return json({
          ok: true,
          token,
          username,
          user: { id, username, name, email }
        }, 201);
      }

      // LOGIN USUARIO
      if (path === "/api/login" && method === "POST") {
        const identity = String(body.username || body.email || "").trim().toLowerCase();
        const password = String(body.password || "");

        const user = await env.DB.prepare(`
          SELECT * FROM users WHERE lower(username)=? OR lower(email)=?
        `).bind(identity, identity).first();

        if (!user || user.status !== "active")
          return json({ ok: false, error: "Usuario o contraseña incorrectos." }, 401);

        const check = await passwordHash(password, user.password_salt);
        if (!equal(check, user.password_hash))
          return json({ ok: false, error: "Usuario o contraseña incorrectos." }, 401);

        const token = await createUserSession(env.DB, user.id);
        return json({
          ok: true,
          token,
          user: {
            id: user.id, username: user.username,
            name: user.name, email: user.email
          }
        });
      }

      if (path === "/api/logout" && method === "POST") {
        const token = bearer(request);
        if (token) await env.DB.prepare(`
          DELETE FROM sessions WHERE token_hash=?
        `).bind(await hash(token)).run();
        return json({ ok: true });
      }

      // LOGIN ADMINISTRADOR
      if (path === "/api/admin/login" && method === "POST") {
        if (!env.ADMIN_USER || !env.ADMIN_PASSWORD)
          return json({ ok: false, error: "Faltan ADMIN_USER y ADMIN_PASSWORD en Cloudflare." }, 500);

        const username = String(body.username || "");
        const password = String(body.password || "");

        if (!equal(username, env.ADMIN_USER) || !equal(password, env.ADMIN_PASSWORD))
          return json({ ok: false, error: "Credenciales de administrador incorrectas." }, 401);

        const token = await createAdminSession(env.DB);
        return json({ ok: true, token });
      }

      if (path === "/api/admin/logout" && method === "POST") {
        const token = bearer(request);
        if (token) await env.DB.prepare(`
          DELETE FROM admin_sessions WHERE token_hash=?
        `).bind(await hash(token)).run();
        return json({ ok: true });
      }

      // RUTAS ADMINISTRADOR
      if (path.startsWith("/api/admin/")) {
        if (!await adminAuth(request, env.DB))
          return json({ ok: false, error: "Sesión de administrador no válida." }, 401);

        if (path === "/api/admin/overview" && method === "GET")
          return json(await adminOverview(env.DB));

        if (path === "/api/admin/applications" && method === "GET") {
          const rows = resultRows(await env.DB.prepare(`
            SELECT a.id,a.user_id,a.amount,a.status,a.created_at,
                   u.username,u.name,u.email
            FROM credit_applications a
            LEFT JOIN users u ON u.id=a.user_id
            ORDER BY a.created_at DESC
          `).all());
          return json({ ok: true, applications: rows });
        }

        if (path === "/api/admin/applications/decision" && method === "POST")
          return json(await decideApplication(env.DB, body));

        if (path === "/api/admin/withdrawals" && method === "GET") {
          const rows = resultRows(await env.DB.prepare(`
            SELECT w.*,u.username,u.name,u.email
            FROM withdrawals w
            LEFT JOIN users u ON u.id=w.user_id
            ORDER BY w.created_at DESC
          `).all());
          return json({ ok: true, withdrawals: rows });
        }

        if (path === "/api/admin/withdrawals/decision" && method === "POST")
          return json(await decideWithdrawal(env.DB, body));

        if (path === "/api/admin/payments" && method === "GET") {
          const rows = resultRows(await env.DB.prepare(`
            SELECT p.*,u.username,u.name,i.number AS installment_number
            FROM payments p
            LEFT JOIN users u ON u.id=p.user_id
            LEFT JOIN installments i ON i.id=p.installment_id
            ORDER BY p.created_at DESC
          `).all());
          return json({ ok: true, payments: rows });
        }

        if (path === "/api/admin/payments/decision" && method === "POST")
          return json(await decidePayment(env.DB, body));

        if (path === "/api/admin/users" && method === "GET") {
          const rows = resultRows(await env.DB.prepare(`
            SELECT u.id,u.username,u.name,u.email,u.status,u.created_at,
                   c.limit_amount AS "limit",c.available,c.used,c.status AS credit_status
            FROM users u
            LEFT JOIN credit_accounts c ON c.user_id=u.id
            ORDER BY u.created_at DESC
          `).all());
          return json({ ok: true, users: rows });
        }

        const creditMatch = path.match(/^\/api\/admin\/users\/([^/]+)\/credit$/);
        if (creditMatch && method === "PATCH") {
          const userId = decodeURIComponent(creditMatch[1]);
          const limit = Number(body.limit);
          if (!Number.isFinite(limit) || limit < 0)
            return json({ ok: false, error: "Límite no válido." }, 400);

          const account = await env.DB.prepare(`
            SELECT * FROM credit_accounts WHERE user_id=?
          `).bind(userId).first();

          if (!account) return json({ ok: false, error: "Cuenta no encontrada." }, 404);
          if (limit < Number(account.used))
            return json({ ok: false, error: "El límite no puede ser menor al crédito utilizado." }, 400);

          await env.DB.prepare(`
            UPDATE credit_accounts
            SET limit_amount=?,available=?,updated_at=?
            WHERE user_id=?
          `).bind(
            limit, limit - Number(account.used),
            new Date().toISOString(), userId
          ).run();

          await audit(env.DB, userId, "credit_limit_updated", limit);
          return json({ ok: true });
        }

        if (path === "/api/admin/bank" && method === "GET") {
          const bank = await env.DB.prepare(`
            SELECT * FROM bank_settings WHERE id=1
          `).first();
          return json({ ok: true, bank: bank || {} });
        }

        if (path === "/api/admin/bank" && method === "PUT") {
          await env.DB.prepare(`
            INSERT INTO bank_settings(id,bank_name,account_holder,account_number,pix_key,instructions,updated_at)
            VALUES(1,?,?,?,?,?,?)
            ON CONFLICT(id) DO UPDATE SET
              bank_name=excluded.bank_name,
              account_holder=excluded.account_holder,
              account_number=excluded.account_number,
              pix_key=excluded.pix_key,
              instructions=excluded.instructions,
              updated_at=excluded.updated_at
          `).bind(
            String(body.bank_name || ""),
            String(body.account_holder || ""),
            String(body.account_number || ""),
            String(body.pix_key || ""),
            String(body.instructions || ""),
            new Date().toISOString()
          ).run();

          return json({ ok: true });
        }

        return json({ ok: false, error: "Ruta de administrador no encontrada." }, 404);
      }

      // RESTO DE RUTAS: EXIGEN SESIÓN DE USUARIO
      const user = await userAuth(request, env.DB);
      if (!user)
        return json({ ok: false, error: "Debes iniciar sesión nuevamente." }, 401);

      if (path === "/api/me" && method === "GET")
        return json({ ok: true, user });

      if (path === "/api/credit/dashboard" && method === "GET")
        return json(await dashboard(env.DB, user.id));

      if (path === "/api/credit/apply" && method === "POST") {
        const dni = String(body.dni || "").trim();
        const requested = amount(body.amount);

        if (dni.length < 5 || dni.length > 40)
          return json({ ok: false, error: "Documento de identidad no válido." }, 400);

        const encrypted = await encryptDNI(env, dni);
        const id = uid();

        await env.DB.prepare(`
          INSERT INTO credit_applications(id,user_id,dni_encrypted,amount,status,created_at)
          VALUES(?,?,?,?,?,?)
        `).bind(
          id, user.id, encrypted, requested, "pending",
          new Date().toISOString()
        ).run();

        await audit(env.DB, user.id, "credit_application_created", id);
        return json({ ok: true, id }, 201);
      }

      if (path === "/api/credit/withdrawals" && method === "POST") {
        const requested = amount(body.amount);
        const frequency = body.frequency;

        if (!["weekly", "monthly"].includes(frequency))
          return json({ ok: false, error: "Frecuencia no válida." }, 400);

        await overdueCheck(env.DB, user.id);

        const account = await env.DB.prepare(`
          SELECT * FROM credit_accounts WHERE user_id=?
        `).bind(user.id).first();

        if (!account || account.status !== "active")
          return json({ ok: false, error: "Tu cuenta no está habilitada para retiros." }, 403);

        if (requested > Number(account.available))
          return json({ ok: false, error: "No tienes crédito disponible suficiente." }, 400);

        const pending = await env.DB.prepare(`
          SELECT id FROM withdrawals WHERE user_id=? AND status='pending'
        `).bind(user.id).first();

        if (pending)
          return json({ ok: false, error: "Ya tienes un retiro pendiente de revisión." }, 409);

        const id = uid();
        await env.DB.prepare(`
          INSERT INTO withdrawals(id,user_id,amount,frequency,status,created_at)
          VALUES(?,?,?,?,?,?)
        `).bind(
          id, user.id, requested, frequency, "pending",
          new Date().toISOString()
        ).run();

        await audit(env.DB, user.id, "withdrawal_created", id);
        return json({ ok: true, id }, 201);
      }

      if (path === "/api/credit/payments" && method === "POST") {
        const installmentId = String(body.installment_id || "");
        const paid = amount(body.amount);
        const receipt = String(body.receipt_url || "").trim();

        let receiptURL;
        try { receiptURL = new URL(receipt); }
        catch { return json({ ok: false, error: "Enlace del comprobante no válido." }, 400); }

        if (!["https:", "http:"].includes(receiptURL.protocol))
          return json({ ok: false, error: "Enlace no permitido." }, 400);

        const installment = await env.DB.prepare(`
          SELECT * FROM installments
          WHERE id=? AND user_id=? AND status='pending'
        `).bind(installmentId, user.id).first();

        if (!installment)
          return json({ ok: false, error: "La cuota no existe o ya fue pagada." }, 404);

        if (paid < Number(installment.amount_due))
          return json({ ok: false, error: "El importe no cubre la cuota." }, 400);

        const pending = await env.DB.prepare(`
          SELECT id FROM payments
          WHERE installment_id=? AND status='pending'
        `).bind(installmentId).first();

        if (pending)
          return json({ ok: false, error: "Esta cuota ya tiene un comprobante pendiente." }, 409);

        const id = uid();
        await env.DB.prepare(`
          INSERT INTO payments(id,user_id,installment_id,amount,receipt_url,status,created_at)
          VALUES(?,?,?,?,?,?,?)
        `).bind(
          id, user.id, installmentId, paid, receipt, "pending",
          new Date().toISOString()
        ).run();

        await audit(env.DB, user.id, "payment_submitted", id);
        return json({ ok: true, id }, 201);
      }

      if (path === "/api/credit/history" && method === "GET")
        return json(await userHistory(env.DB, user.id));

      if (path === "/api/credit/bank" && method === "GET") {
        const bank = await env.DB.prepare(`
          SELECT bank_name,account_holder,account_number,pix_key,instructions
          FROM bank_settings WHERE id=1
        `).first();
        return json({ ok: true, bank: bank || {} });
      }

      if (path === "/api/account" && method === "GET")
        return json({ ok: true, user });

      return json({ ok: false, error: "Ruta no encontrada." }, 404);

    } catch (error) {
      return json({
        ok: false,
        error: error?.message || "Error interno del servidor."
      }, 500);
    }
  },

  async scheduled(event, env, ctx) {
    if (!env.DB) return;
    await ensureSchema(env.DB);

    await env.DB.prepare(`
      UPDATE credit_accounts
      SET status='blocked',updated_at=?
      WHERE user_id IN (
        SELECT DISTINCT user_id FROM installments
        WHERE status='pending'
        AND julianday('now') - julianday(due_date) > 2
      )
    `).bind(new Date().toISOString()).run();

    await env.DB.prepare(`
      UPDATE credit_accounts
      SET status='active',updated_at=?
      WHERE status='blocked'
      AND user_id NOT IN (
        SELECT DISTINCT user_id FROM installments
        WHERE status='pending'
        AND julianday('now') - julianday(due_date) > 2
      )
    `).bind(new Date().toISOString()).run();

    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare("DELETE FROM sessions WHERE expires_at<?").bind(now).run();
    await env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at<?").bind(now).run();
  }
};
