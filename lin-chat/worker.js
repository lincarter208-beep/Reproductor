
// ======================================================
// L!N CREDITOS - CLOUDFLARE WORKER
// Usuarios compatibles con L!N CHAT
// Administrador integrado con sesión privada
// D1: DB | R2: MEDIA
//
// SECRETOS CLOUDFLARE:
// ADMIN_USER
// ADMIN_PASSWORD
// PII_KEY (32 bytes en Base64URL)
// ======================================================

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};

const DAY = 86400;
const enc = new TextEncoder();
const dec = new TextDecoder();

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS
    }
  });

const err = (message, status = 400) =>
  json({ ok: false, error: message }, status);

const now = () => Math.floor(Date.now() / 1000);
const uid = () => crypto.randomUUID();

const b64url = bytes =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

const fromB64 = value => {
  const s = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(
    atob(s + "=".repeat((4 - s.length % 4) % 4)),
    c => c.charCodeAt(0)
  );
};

const hash = async value =>
  b64url(await crypto.subtle.digest("SHA-256", enc.encode(value)));

const randomToken = () =>
  b64url(crypto.getRandomValues(new Uint8Array(32)));

async function passwordHash(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: enc.encode(salt),
    iterations: 100000,
    hash: "SHA-256"
  }, material, 256);

  return b64url(bits);
}

async function body(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

function bearer(req) {
  const h = req.headers.get("Authorization") || "";
  return h.startsWith("Bearer ") ? h.slice(7) : "";
}

function cleanUser(u) {
  return u && {
    id: u.id,
    username: u.username,
    display_name: u.display_name,
    avatar_url: u.avatar_url || "",
    bio: u.bio || "",
    created_at: u.created_at
  };
}

// ======================================================
// CIFRADO DE DATOS PERSONALES
// ======================================================

async function encryptPII(value, env) {
  if (!env.PII_KEY) {
    throw new Error("Falta configurar PII_KEY.");
  }

  const raw = fromB64(env.PII_KEY);

  if (raw.length !== 32) {
    throw new Error("PII_KEY debe contener 32 bytes Base64URL.");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    raw,
    "AES-GCM",
    false,
    ["encrypt"]
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(String(value))
  );

  return b64url(iv) + "." + b64url(encrypted);
}

async function decryptPII(value, env) {
  if (!value || !env.PII_KEY) return "";

  const parts = value.split(".");
  if (parts.length !== 2) return "";

  const key = await crypto.subtle.importKey(
    "raw",
    fromB64(env.PII_KEY),
    "AES-GCM",
    false,
    ["decrypt"]
  );

  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(parts[0]) },
    key,
    fromB64(parts[1])
  );

  return dec.decode(plain);
}

// ======================================================
// BASE DE DATOS
// ======================================================

async function ensureSchema(env) {
  if (!env.DB) throw new Error("Falta el binding D1 DB.");

  const sql = [

    // Usuarios originales de L!N CHAT
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      avatar_url TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    )`,

    `CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_sessions_user
      ON sessions(user_id)`,

    // Sesiones privadas del administrador
    `CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_admin_sessions_expiry
      ON admin_sessions(expires_at)`,

    // Solicitudes de crédito
    `CREATE TABLE IF NOT EXISTS credit_applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE,
      dni_encrypted TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      admin_note TEXT DEFAULT '',
      reviewed_at INTEGER,
      created_at INTEGER NOT NULL
    )`,

    // Cuentas de crédito
    `CREATE TABLE IF NOT EXISTS credit_accounts (
      user_id TEXT PRIMARY KEY,
      credit_limit INTEGER NOT NULL DEFAULT 0,
      available INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      updated_at INTEGER NOT NULL
    )`,

    // Retiros
    `CREATE TABLE IF NOT EXISTS withdrawals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      frequency TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL,
      reviewed_at INTEGER,
      admin_note TEXT DEFAULT '',
      loan_id TEXT
    )`,

    // Préstamos
    `CREATE TABLE IF NOT EXISTS loans (
      id TEXT PRIMARY KEY,
      withdrawal_id TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL,
      principal INTEGER NOT NULL,
      interest_percent REAL NOT NULL DEFAULT 0,
      total_due INTEGER NOT NULL,
      paid_amount INTEGER NOT NULL DEFAULT 0,
      frequency TEXT NOT NULL,
      installments_count INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at INTEGER NOT NULL
    )`,

    // Cuotas
    `CREATE TABLE IF NOT EXISTS installments (
      id TEXT PRIMARY KEY,
      loan_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      installment_number INTEGER NOT NULL,
      principal_amount INTEGER NOT NULL,
      amount_due INTEGER NOT NULL,
      due_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      paid_at INTEGER
    )`,

    // Pagos y comprobantes
    `CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      installment_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      reference TEXT DEFAULT '',
      receipt_url TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL,
      reviewed_at INTEGER,
      admin_note TEXT DEFAULT ''
    )`,

    // Datos bancarios
    `CREATE TABLE IF NOT EXISTS bank_settings (
      id INTEGER PRIMARY KEY CHECK(id=1),
      holder TEXT NOT NULL DEFAULT '',
      alias TEXT NOT NULL DEFAULT '',
      cbu TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL
    )`,

    // Auditoría
    `CREATE TABLE IF NOT EXISTS credit_audit (
      id TEXT PRIMARY KEY,
      admin_action TEXT NOT NULL,
      target_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    )`,

    `CREATE INDEX IF NOT EXISTS idx_app_status
      ON credit_applications(status)`,

    `CREATE INDEX IF NOT EXISTS idx_withdrawals_user
      ON withdrawals(user_id,created_at)`,

    `CREATE INDEX IF NOT EXISTS idx_withdrawals_status
      ON withdrawals(status)`,

    `CREATE INDEX IF NOT EXISTS idx_installments_user
      ON installments(user_id,due_at)`,

    `CREATE INDEX IF NOT EXISTS idx_payments_status
      ON payments(status)`
  ];

  for (const statement of sql) {
    await env.DB.prepare(statement).run();
  }
}

// ======================================================
// AUTENTICACIÓN DE USUARIOS
// ======================================================

async function auth(req, env) {
  const token = bearer(req);
  if (!token) return null;

  return await env.DB.prepare(`
    SELECT u.*
    FROM sessions s
    JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>?
  `).bind(await hash(token), now()).first();
}

async function createSession(user, env) {
  const token = randomToken();

  await env.DB.prepare(`
    INSERT INTO sessions(token_hash,user_id,expires_at)
    VALUES(?,?,?)
  `).bind(
    await hash(token),
    user.id,
    now() + 30 * DAY
  ).run();

  return token;
}

// ======================================================
// AUTENTICACIÓN DEL ADMINISTRADOR
// ======================================================

async function createAdminSession(env) {
  const token = randomToken();

  await env.DB.prepare(`
    INSERT INTO admin_sessions(token_hash,expires_at,created_at)
    VALUES(?,?,?)
  `).bind(
    await hash(token),
    now() + 8 * 60 * 60,
    now()
  ).run();

  return token;
}

async function isAdmin(req, env) {
  const token = bearer(req);
  if (!token) return false;

  const session = await env.DB.prepare(`
    SELECT token_hash
    FROM admin_sessions
    WHERE token_hash=? AND expires_at>?
  `).bind(await hash(token), now()).first();

  return !!session;
}

async function adminLog(env, action, target, details = "") {
  await env.DB.prepare(`
    INSERT INTO credit_audit(
      id,admin_action,target_id,details,created_at
    ) VALUES(?,?,?,?,?)
  `).bind(
    uid(),
    action,
    target || "",
    String(details).slice(0, 1000),
    now()
  ).run();
}

// ======================================================
// BLOQUEO POR ATRASOS
// ======================================================

async function overdueCheck(env, userId) {
  const overdue = await env.DB.prepare(`
    SELECT COUNT(*) AS total
    FROM installments
    WHERE user_id=?
      AND status='pending'
      AND due_at<?
  `).bind(userId, now() - 2 * DAY).first();

  if (Number(overdue?.total || 0) > 0) {
    await env.DB.prepare(`
      UPDATE credit_accounts
      SET status='blocked',updated_at=?
      WHERE user_id=?
    `).bind(now(), userId).run();

    return true;
  }

  const account = await env.DB.prepare(`
    SELECT status FROM credit_accounts WHERE user_id=?
  `).bind(userId).first();

  if (account?.status === "blocked") {
    await env.DB.prepare(`
      UPDATE credit_accounts
      SET status='active',updated_at=?
      WHERE user_id=?
    `).bind(now(), userId).run();
  }

  return false;
}

// ======================================================
// PANEL DEL USUARIO
// ======================================================

async function dashboard(env, userId) {
  await overdueCheck(env, userId);

  const account = await env.DB.prepare(`
    SELECT * FROM credit_accounts WHERE user_id=?
  `).bind(userId).first();

  const application = await env.DB.prepare(`
    SELECT id,status,admin_note,created_at,reviewed_at
    FROM credit_applications
    WHERE user_id=?
  `).bind(userId).first();

  const loans = await env.DB.prepare(`
    SELECT * FROM loans
    WHERE user_id=?
    ORDER BY created_at DESC
  `).bind(userId).all();

  const installments = await env.DB.prepare(`
    SELECT i.*,l.frequency
    FROM installments i
    JOIN loans l ON l.id=i.loan_id
    WHERE i.user_id=? AND i.status='pending'
    ORDER BY i.due_at ASC
  `).bind(userId).all();

  const payments = await env.DB.prepare(`
    SELECT * FROM payments
    WHERE user_id=?
    ORDER BY created_at DESC
    LIMIT 50
  `).bind(userId).all();

  return {
    application,
    account: account || {
      credit_limit: 0,
      available: 0,
      status: "pending"
    },
    loans: loans.results || [],
    installments: installments.results || [],
    payments: payments.results || []
  };
}

// ======================================================
// ROUTER PRINCIPAL
// ======================================================

async function handle(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  if (method === "OPTIONS") {
    return new Response(null, { headers: CORS });
  }

  await ensureSchema(env);

  // ESTADO DEL SERVICIO
  if (path === "/api/health" && method === "GET") {
    return json({
      ok: true,
      service: "L!N CREDITOS API",
      time: now(),
      database: !!env.DB,
      administrator: !!env.ADMIN_USER && !!env.ADMIN_PASSWORD,
      documents: !!env.PII_KEY,
      media: !!env.MEDIA
    });
  }

  // ====================================================
  // REGISTRO DE USUARIOS
  // ====================================================

  if (path === "/api/register" && method === "POST") {
    const b = await body(req);

    const display = String(
      b.display_name || b.name || ""
    ).trim().slice(0, 40);

    const password = String(b.password || "");

    if (display.length < 2) {
      return err("Escribe un nombre de al menos 2 caracteres.");
    }

    if (password.length < 8) {
      return err("La contraseña debe tener al menos 8 caracteres.");
    }

    const salt = randomToken();
    const pwh = await passwordHash(password, salt);

    let userId = "";
    let username = "";
    let created = false;

    for (let i = 0; i < 12; i++) {
      userId = uid();

      username = "lin_" +
        Math.floor(1000 + Math.random() * 9000) +
        Math.random().toString(36).slice(2, 5);

      try {
        await env.DB.prepare(`
          INSERT INTO users(
            id,username,display_name,
            password_salt,password_hash,created_at
          ) VALUES(?,?,?,?,?,?)
        `).bind(
          userId,
          username,
          display,
          salt,
          pwh,
          now()
        ).run();

        created = true;
        break;
      } catch (e) {
        if (i === 11) throw e;
      }
    }

    if (!created) {
      return err("No se pudo crear el usuario.", 500);
    }

    const user = await env.DB.prepare(`
      SELECT * FROM users WHERE id=?
    `).bind(userId).first();

    const token = await createSession(user, env);

    return json({
      ok: true,
      token,
      user: cleanUser(user)
    }, 201);
  }

  // ====================================================
  // INICIO DE SESIÓN DE USUARIOS
  // ====================================================

  if (path === "/api/login" && method === "POST") {
    const b = await body(req);

    const username = String(b.username || "")
      .trim()
      .replace(/^@/, "")
      .toLowerCase();

    const password = String(b.password || "");

    const user = await env.DB.prepare(`
      SELECT * FROM users
      WHERE lower(username)=?
    `).bind(username).first();

    if (
      !user ||
      await passwordHash(password, user.password_salt) !== user.password_hash
    ) {
      return err("Usuario o contraseña incorrectos.", 401);
    }

    const token = await createSession(user, env);

    return json({
      ok: true,
      token,
      user: cleanUser(user)
    });
  }

  // ====================================================
  // SESIÓN DEL USUARIO
  // ====================================================

  if (path === "/api/me" && method === "GET") {
    const user = await auth(req, env);

    return user
      ? json({ ok: true, user: cleanUser(user) })
      : err("No autorizado.", 401);
  }

  if (path === "/api/logout" && method === "POST") {
    const token = bearer(req);

    if (token) {
      await env.DB.prepare(`
        DELETE FROM sessions WHERE token_hash=?
      `).bind(await hash(token)).run();
    }

    return json({ ok: true });
  }

  // ====================================================
  // INICIO DE SESIÓN DEL ADMINISTRADOR
  // ====================================================

  if (path === "/api/admin/login" && method === "POST") {
    const b = await body(req);

    const username = String(b.username || "").trim();
    const password = String(b.password || "");

    if (!env.ADMIN_USER || !env.ADMIN_PASSWORD) {
      return err("Administrador no configurado en Cloudflare.", 503);
    }

    const validUser = username === env.ADMIN_USER;
    const validPassword = password === env.ADMIN_PASSWORD;

    if (!validUser || !validPassword) {
      return err("Usuario o contraseña de administrador incorrectos.", 401);
    }

    const token = await createAdminSession(env);

    return json({
      ok: true,
      token,
      role: "admin",
      expires_in: 28800
    });
  }

  // CIERRE DE SESIÓN ADMINISTRATIVA
  if (path === "/api/admin/logout" && method === "POST") {
    const token = bearer(req);

    if (token) {
      await env.DB.prepare(`
        DELETE FROM admin_sessions WHERE token_hash=?
      `).bind(await hash(token)).run();
    }

    return json({ ok: true });
  }

  // ====================================================
  // RUTAS EXCLUSIVAS DEL ADMINISTRADOR
  // ====================================================

  if (path.startsWith("/api/admin/")) {
    if (!await isAdmin(req, env)) {
      return err("Sesión de administrador inválida o vencida.", 403);
    }

    // RESUMEN
    if (path === "/api/admin/overview" && method === "GET") {
      const applications = await env.DB.prepare(`
        SELECT COUNT(*) AS n
        FROM credit_applications WHERE status='pending'
      `).first();

      const withdrawals = await env.DB.prepare(`
        SELECT COUNT(*) AS n
        FROM withdrawals WHERE status='pending'
      `).first();

      const payments = await env.DB.prepare(`
        SELECT COUNT(*) AS n
        FROM payments WHERE status='pending'
      `).first();

      const users = await env.DB.prepare(`
        SELECT COUNT(*) AS n FROM users
      `).first();

      return json({
        ok: true,
        users: users.n,
        pending_applications: applications.n,
        pending_withdrawals: withdrawals.n,
        pending_payments: payments.n
      });
    }

    // SOLICITUDES
    if (path === "/api/admin/applications" && method === "GET") {
      const rows = await env.DB.prepare(`
        SELECT a.*,u.username,u.display_name,
        u.created_at AS user_created_at
        FROM credit_applications a
        JOIN users u ON u.id=a.user_id
        ORDER BY a.created_at DESC
      `).all();

      const applications = [];

      for (const row of rows.results || []) {
        let dni = "";

        try {
          dni = await decryptPII(row.dni_encrypted, env);
        } catch {}

        applications.push({
          ...row,
          dni,
          dni_encrypted: undefined
        });
      }

      return json({ ok: true, applications });
    }

    // APROBAR O RECHAZAR SOLICITUD
    const appDecision = path.match(
      /^\/api\/admin\/applications\/([^/]+)\/decision$/
    );

    if (appDecision && method === "POST") {
      const b = await body(req);
      const id = appDecision[1];
      const decision = String(b.decision || "");

      const application = await env.DB.prepare(`
        SELECT * FROM credit_applications WHERE id=?
      `).bind(id).first();

      if (!application) {
        return err("Solicitud no encontrada.", 404);
      }

      if (application.status !== "pending") {
        return err("La solicitud ya fue revisada.");
      }

      if (decision === "approve") {
        const limit = Math.floor(Number(b.credit_limit));

        if (
          !Number.isSafeInteger(limit) ||
          limit < 1 ||
          limit > 100000000
        ) {
          return err("Importe de crédito no válido.");
        }

        await env.DB.prepare(`
          UPDATE credit_applications
          SET status='approved',
          reviewed_at=?,
          admin_note=?
          WHERE id=? AND status='pending'
        `).bind(
          now(),
          String(b.admin_note || "").slice(0, 500),
          id
        ).run();

        await env.DB.prepare(`
          INSERT INTO credit_accounts(
            user_id,credit_limit,available,status,updated_at
          )
          VALUES(?,?,?,'active',?)
          ON CONFLICT(user_id) DO UPDATE SET
          credit_limit=excluded.credit_limit,
          available=excluded.available,
          status='active',
          updated_at=excluded.updated_at
        `).bind(
          application.user_id,
          limit,
          limit,
          now()
        ).run();

      } else if (decision === "reject") {
        await env.DB.prepare(`
          UPDATE credit_applications
          SET status='rejected',
          reviewed_at=?,
          admin_note=?
          WHERE id=? AND status='pending'
        `).bind(
          now(),
          String(b.admin_note || "").slice(0, 500),
          id
        ).run();

      } else {
        return err("Decisión inválida.");
      }

      await adminLog(
        env,
        "application_" + decision,
        id,
        b.admin_note || ""
      );

      return json({ ok: true });
    }

    // RETIROS
    if (path === "/api/admin/withdrawals" && method === "GET") {
      const rows = await env.DB.prepare(`
        SELECT w.*,u.username,u.display_name
        FROM withdrawals w
        JOIN users u ON u.id=w.user_id
        ORDER BY w.created_at DESC
      `).all();

      return json({
        ok: true,
        withdrawals: rows.results || []
      });
    }

    // DECISIÓN DE RETIRO
    const withdrawalDecision = path.match(
      /^\/api\/admin\/withdrawals\/([^/]+)\/decision$/
    );

    if (withdrawalDecision && method === "POST") {
      const b = await body(req);
      const id = withdrawalDecision[1];
      const decision = String(b.decision || "");

      const withdrawal = await env.DB.prepare(`
        SELECT * FROM withdrawals WHERE id=?
      `).bind(id).first();

      if (!withdrawal) {
        return err("Retiro no encontrado.", 404);
      }

      if (withdrawal.status !== "pending") {
        return err("El retiro ya fue revisado.");
      }

      if (decision === "reject") {
        await env.DB.prepare(`
          UPDATE withdrawals
          SET status='rejected',
          reviewed_at=?,
          admin_note=?
          WHERE id=? AND status='pending'
        `).bind(
          now(),
          String(b.admin_note || "").slice(0, 500),
          id
        ).run();

        await adminLog(env, "withdrawal_rejected", id);

        return json({ ok: true });
      }

      if (decision !== "approve") {
        return err("Decisión inválida.");
      }

      const account = await env.DB.prepare(`
        SELECT * FROM credit_accounts WHERE user_id=?
      `).bind(withdrawal.user_id).first();

      if (
        !account ||
        account.status !== "active" ||
        account.available < withdrawal.amount
      ) {
        return err("La cuenta está bloqueada o no tiene crédito suficiente.");
      }

      const interest = Number(b.interest_percent ?? 0);

      if (
        !Number.isFinite(interest) ||
        interest < 0 ||
        interest > 100
      ) {
        return err("Interés no válido. Debe estar entre 0 y 100.");
      }

      const count = withdrawal.frequency === "weekly" ? 4 : 1;
      const total = Math.ceil(
        withdrawal.amount * (1 + interest / 100)
      );

      const base = Math.floor(total / count);
      const loanId = uid();

      // Actualizar disponibilidad solo si sigue habiendo saldo.
      const deduction = await env.DB.prepare(`
        UPDATE credit_accounts
        SET available=available-?,updated_at=?
        WHERE user_id=?
          AND status='active'
          AND available>=?
      `).bind(
        withdrawal.amount,
        now(),
        withdrawal.user_id,
        withdrawal.amount
      ).run();

      if (!deduction.meta?.changes) {
        return err("No se pudo reservar el crédito disponible.", 409);
      }

      await env.DB.prepare(`
        INSERT INTO loans(
          id,withdrawal_id,user_id,principal,
          interest_percent,total_due,paid_amount,
          frequency,installments_count,status,created_at
        )
        VALUES(?,?,?,?,?,?,0,?,?,'active',?)
      `).bind(
        loanId,
        id,
        withdrawal.user_id,
        withdrawal.amount,
        interest,
        total,
        withdrawal.frequency,
        count,
        now()
      ).run();

      const start = now();

      for (let i = 1; i <= count; i++) {
        const installmentAmount = i === count
          ? total - base * (count - 1)
          : base;

        const principalAmount = i === count
          ? withdrawal.amount -
            Math.floor(withdrawal.amount / count) * (count - 1)
          : Math.floor(withdrawal.amount / count);

        await env.DB.prepare(`
          INSERT INTO installments(
            id,loan_id,user_id,installment_number,
            principal_amount,amount_due,due_at,status
          )
          VALUES(?,?,?,?,?,?,?,'pending')
        `).bind(
          uid(),
          loanId,
          withdrawal.user_id,
          i,
          principalAmount,
          installmentAmount,
          start + (
            withdrawal.frequency === "weekly"
              ? i * 7
              : i * 30
          ) * DAY
        ).run();
      }

      await env.DB.prepare(`
        UPDATE withdrawals
        SET status='approved',
        reviewed_at=?,
        loan_id=?,
        admin_note=?
        WHERE id=? AND status='pending'
      `).bind(
        now(),
        loanId,
        String(b.admin_note || "").slice(0, 500),
        id
      ).run();

      await adminLog(
        env,
        "withdrawal_approved",
        id,
        String(interest)
      );

      return json({
        ok: true,
        loan_id: loanId,
        total_due: total,
        installments: count
      });
    }

    // PAGOS
    if (path === "/api/admin/payments" && method === "GET") {
      const rows = await env.DB.prepare(`
        SELECT p.*,u.username,u.display_name,
        i.installment_number,i.amount_due,i.due_at
        FROM payments p
        JOIN users u ON u.id=p.user_id
        JOIN installments i ON i.id=p.installment_id
        ORDER BY p.created_at DESC
      `).all();

      return json({
        ok: true,
        payments: rows.results || []
      });
    }

    // APROBAR O RECHAZAR PAGO
    const paymentDecision = path.match(
      /^\/api\/admin\/payments\/([^/]+)\/decision$/
    );

    if (paymentDecision && method === "POST") {
      const b = await body(req);
      const id = paymentDecision[1];
      const decision = String(b.decision || "");

      const payment = await env.DB.prepare(`
        SELECT * FROM payments WHERE id=?
      `).bind(id).first();

      if (!payment) {
        return err("Pago no encontrado.", 404);
      }

      if (payment.status !== "pending") {
        return err("El pago ya fue revisado.");
      }

      if (decision === "reject") {
        await env.DB.prepare(`
          UPDATE payments
          SET status='rejected',
          reviewed_at=?,
          admin_note=?
          WHERE id=? AND status='pending'
        `).bind(
          now(),
          String(b.admin_note || "").slice(0, 500),
          id
        ).run();

        await adminLog(env, "payment_rejected", id);

        return json({ ok: true });
      }

      if (decision !== "approve") {
        return err("Decisión inválida.");
      }

      const installment = await env.DB.prepare(`
        SELECT * FROM installments WHERE id=?
      `).bind(payment.installment_id).first();

      if (!installment || installment.status !== "pending") {
        return err("La cuota ya fue pagada o no existe.");
      }

      if (payment.amount !== installment.amount_due) {
        return err("El importe no coincide con la cuota.");
      }

      const paid = await env.DB.prepare(`
        UPDATE installments
        SET status='paid',paid_at=?
        WHERE id=? AND status='pending'
      `).bind(now(), installment.id).run();

      if (!paid.meta?.changes) {
        return err("La cuota ya fue procesada.", 409);
      }

      await env.DB.prepare(`
        UPDATE payments
        SET status='approved',
        reviewed_at=?,
        admin_note=?
        WHERE id=? AND status='pending'
      `).bind(
        now(),
        String(b.admin_note || "").slice(0, 500),
        id
      ).run();

      await env.DB.prepare(`
        UPDATE loans
        SET paid_amount=paid_amount+?
        WHERE id=?
      `).bind(
        payment.amount,
        installment.loan_id
      ).run();

      // Devuelve el capital amortizado al crédito disponible.
      await env.DB.prepare(`
        UPDATE credit_accounts
        SET available=MIN(credit_limit,available+?),
        updated_at=?
        WHERE user_id=?
      `).bind(
        installment.principal_amount,
        now(),
        payment.user_id
      ).run();

      const remaining = await env.DB.prepare(`
        SELECT COUNT(*) AS n
        FROM installments
        WHERE loan_id=? AND status='pending'
      `).bind(installment.loan_id).first();

      if (Number(remaining.n) === 0) {
        await env.DB.prepare(`
          UPDATE loans SET status='paid' WHERE id=?
        `).bind(installment.loan_id).run();
      }

      await overdueCheck(env, payment.user_id);

      await adminLog(env, "payment_approved", id);

      return json({
        ok: true,
        loan_completed: Number(remaining.n) === 0
      });
    }

    // CONFIGURACIÓN BANCARIA
    if (path === "/api/admin/bank" && method === "GET") {
      const bank = await env.DB.prepare(`
        SELECT * FROM bank_settings WHERE id=1
      `).first();

      return json({
        ok: true,
        bank: bank || null
      });
    }

    if (path === "/api/admin/bank" && method === "PUT") {
      const b = await body(req);

      const holder = String(b.holder || "")
        .trim()
        .slice(0, 100);

      const alias = String(b.alias || "")
        .trim()
        .slice(0, 100);

      const cbu = String(b.cbu || "")
        .replace(/\s/g, "");

      if (!holder || !alias || !/^\d{22}$/.test(cbu)) {
        return err("Indica titular, alias y CBU válido de 22 dígitos.");
      }

      await env.DB.prepare(`
        INSERT INTO bank_settings(
          id,holder,alias,cbu,updated_at
        )
        VALUES(1,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET
        holder=excluded.holder,
        alias=excluded.alias,
        cbu=excluded.cbu,
        updated_at=excluded.updated_at
      `).bind(
        holder,
        alias,
        cbu,
        now()
      ).run();

      await adminLog(env, "bank_settings_updated", "1");

      return json({ ok: true });
    }

    // LISTA DE USUARIOS
    if (path === "/api/admin/users" && method === "GET") {
      const rows = await env.DB.prepare(`
        SELECT
          u.id,
          u.username,
          u.display_name,
          u.created_at,
          a.credit_limit,
          a.available,
          a.status AS credit_status,
          ca.status AS application_status
        FROM users u
        LEFT JOIN credit_accounts a ON a.user_id=u.id
        LEFT JOIN credit_applications ca ON ca.user_id=u.id
        ORDER BY u.created_at DESC
        LIMIT 500
      `).all();

      return json({
        ok: true,
        users: rows.results || []
      });
    }

    // CAMBIAR LÍMITE DE CRÉDITO
    const accountMatch = path.match(
      /^\/api\/admin\/users\/([^/]+)\/credit$/
    );

    if (accountMatch && method === "PATCH") {
      const b = await body(req);
      const userId = accountMatch[1];

      const limit = Math.floor(Number(b.credit_limit));

      if (
        !Number.isSafeInteger(limit) ||
        limit < 0 ||
        limit > 100000000
      ) {
        return err("Límite de crédito no válido.");
      }

      const account = await env.DB.prepare(`
        SELECT * FROM credit_accounts WHERE user_id=?
      `).bind(userId).first();

      if (!account) {
        return err("El usuario todavía no tiene cuenta de crédito.");
      }

      const used = account.credit_limit - account.available;

      if (limit < used) {
        return err("El límite no puede ser menor al crédito utilizado.");
      }

      await env.DB.prepare(`
        UPDATE credit_accounts
        SET credit_limit=?,
        available=?,
        updated_at=?
        WHERE user_id=?
      `).bind(
        limit,
        limit - used,
        now(),
        userId
      ).run();

      await adminLog(
        env,
        "credit_limit_changed",
        userId,
        String(limit)
      );

      return json({ ok: true });
    }

    return err("Ruta de administrador no encontrada.", 404);
  }

  // ====================================================
  // DESDE AQUÍ SE REQUIERE SESIÓN DE USUARIO
  // ====================================================

  const user = await auth(req, env);

  if (!user) {
    return err("Inicia sesión para continuar.", 401);
  }

  const me = user.id;

  // SOLICITAR CRÉDITO
  if (path === "/api/credit/apply" && method === "POST") {
    const b = await body(req);

    const dni = String(b.dni || "").replace(/\D/g, "");
    const phone = String(b.phone || "").trim().slice(0, 30);
    const address = String(b.address || "").trim().slice(0, 200);

    if (dni.length < 7 || dni.length > 12) {
      return err("DNI no válido.");
    }

    if (phone.length < 6) {
      return err("Teléfono no válido.");
    }

    const existing = await env.DB.prepare(`
      SELECT id,status
      FROM credit_applications
      WHERE user_id=?
    `).bind(me).first();

    if (existing && existing.status !== "rejected") {
      return err("Ya tienes una solicitud registrada.");
    }

    const encryptedDni = await encryptPII(dni, env);
    const id = uid();

    await env.DB.prepare(`
      INSERT INTO credit_applications(
        id,user_id,dni_encrypted,phone,address,status,created_at
      )
      VALUES(?,?,?,?,?,'pending',?)
      ON CONFLICT(user_id) DO UPDATE SET
      id=excluded.id,
      dni_encrypted=excluded.dni_encrypted,
      phone=excluded.phone,
      address=excluded.address,
      status='pending',
      admin_note='',
      reviewed_at=NULL,
      created_at=excluded.created_at
    `).bind(
      id,
      me,
      encryptedDni,
      phone,
      address,
      now()
    ).run();

    return json({
      ok: true,
      application_id: id,
      status: "pending",
      message: "Tu solicitud está siendo revisada. El proceso puede tardar entre 6 y 24 horas."
    }, 201);
  }

  // PANEL DE CRÉDITO
  if (path === "/api/credit/dashboard" && method === "GET") {
    return json({
      ok: true,
      dashboard: await dashboard(env, me)
    });
  }

  // DATOS BANCARIOS PARA EL USUARIO
  if (path === "/api/credit/bank" && method === "GET") {
    const bank = await env.DB.prepare(`
      SELECT holder,alias,cbu
      FROM bank_settings
      WHERE id=1
    `).first();

    return json({
      ok: true,
      bank: bank || null
    });
  }

  // SOLICITAR RETIRO
  if (path === "/api/credit/withdrawals" && method === "POST") {
    await overdueCheck(env, me);

    const b = await body(req);

    const amount = Math.floor(Number(b.amount));
    const frequency = String(b.frequency || "");

    if (!Number.isSafeInteger(amount) || amount < 1) {
      return err("Cantidad no válida.");
    }

    if (!["weekly", "monthly"].includes(frequency)) {
      return err("Elige pago semanal o mensual.");
    }

    const account = await env.DB.prepare(`
      SELECT * FROM credit_accounts WHERE user_id=?
    `).bind(me).first();

    if (!account || account.status !== "active") {
      return err("Tu cuenta todavía no está habilitada para retirar.");
    }

    if (amount > account.available) {
      return err("No tienes crédito disponible suficiente.");
    }

    const pending = await env.DB.prepare(`
      SELECT id FROM withdrawals
      WHERE user_id=? AND status='pending'
    `).bind(me).first();

    if (pending) {
      return err("Ya tienes una solicitud de retiro pendiente.");
    }

    const id = uid();

    await env.DB.prepare(`
      INSERT INTO withdrawals(
        id,user_id,amount,frequency,status,created_at
      )
      VALUES(?,?,?,?,'pending',?)
    `).bind(
      id,
      me,
      amount,
      frequency,
      now()
    ).run();

    return json({
      ok: true,
      withdrawal_id: id,
      status: "pending",
      message: "Tu solicitud será revisada en un plazo de 24 a 48 horas."
    }, 201);
  }

  // ENVIAR COMPROBANTE DE PAGO
  if (path === "/api/credit/payments" && method === "POST") {
    const b = await body(req);

    const installmentId = String(b.installment_id || "");
    const reference = String(b.reference || "").trim().slice(0, 200);
    const receiptUrl = String(b.receipt_url || "").trim().slice(0, 500);

    if (!installmentId) {
      return err("Indica la cuota que deseas pagar.");
    }

    const installment = await env.DB.prepare(`
      SELECT * FROM installments
      WHERE id=? AND user_id=?
    `).bind(installmentId, me).first();

    if (!installment || installment.status !== "pending") {
      return err("La cuota no está pendiente o no existe.");
    }

    const pending = await env.DB.prepare(`
      SELECT id FROM payments
      WHERE installment_id=? AND status='pending'
    `).bind(installmentId).first();

    if (pending) {
      return err("Ya enviaste un comprobante para esta cuota.");
    }

    const id = uid();

    await env.DB.prepare(`
      INSERT INTO payments(
        id,user_id,installment_id,amount,
        reference,receipt_url,status,created_at
      )
      VALUES(?,?,?,?,?,?,'pending',?)
    `).bind(
      id,
      me,
      installmentId,
      installment.amount_due,
      reference,
      receiptUrl,
      now()
    ).run();

    return json({
      ok: true,
      payment_id: id,
      status: "pending",
      amount: installment.amount_due,
      message: "Tu comprobante fue enviado para revisión."
    }, 201);
  }

  // HISTORIAL DEL USUARIO
  if (path === "/api/credit/history" && method === "GET") {
    const withdrawals = await env.DB.prepare(`
      SELECT * FROM withdrawals
      WHERE user_id=?
      ORDER BY created_at DESC
    `).bind(me).all();

    const loans = await env.DB.prepare(`
      SELECT l.*,(
        SELECT COUNT(*)
        FROM installments i
        WHERE i.loan_id=l.id AND i.status='paid'
      ) AS paid_installments
      FROM loans l
      WHERE l.user_id=?
      ORDER BY l.created_at DESC
    `).bind(me).all();

    const payments = await env.DB.prepare(`
      SELECT p.*,i.installment_number
      FROM payments p
      JOIN installments i ON i.id=p.installment_id
      WHERE p.user_id=?
      ORDER BY p.created_at DESC
    `).bind(me).all();

    return json({
      ok: true,
      withdrawals: withdrawals.results || [],
      loans: loans.results || [],
      payments: payments.results || []
    });
  }

  // ELIMINAR CUENTA
  if (path === "/api/account" && method === "DELETE") {
    const b = await body(req);

    if (
      !b.password ||
      await passwordHash(
        String(b.password),
        user.password_salt
      ) !== user.password_hash
    ) {
      return err("Contraseña incorrecta.", 403);
    }

    const loans = await env.DB.prepare(`
      SELECT id FROM loans
      WHERE user_id=? AND status='active'
    `).bind(me).first();

    if (loans) {
      return err("No puedes eliminar una cuenta con préstamos pendientes.", 409);
    }

    await env.DB.prepare(`
      DELETE FROM sessions WHERE user_id=?
    `).bind(me).run();

    await env.DB.prepare(`
      DELETE FROM credit_applications WHERE user_id=?
    `).bind(me).run();

    await env.DB.prepare(`
      DELETE FROM payments WHERE user_id=?
    `).bind(me).run();

    await env.DB.prepare(`
      DELETE FROM installments WHERE user_id=?
    `).bind(me).run();

    await env.DB.prepare(`
      DELETE FROM withdrawals WHERE user_id=?
    `).bind(me).run();

    await env.DB.prepare(`
      DELETE FROM loans WHERE user_id=?
    `).bind(me).run();

    await env.DB.prepare(`
      DELETE FROM credit_accounts WHERE user_id=?
    `).bind(me).run();

    await env.DB.prepare(`
      DELETE FROM users WHERE id=?
    `).bind(me).run();

    return json({ ok: true });
  }

  return err("Ruta no encontrada.", 404);
}

// ======================================================
// WORKER
// ======================================================

export default {
  async fetch(request, env, ctx) {
    try {
      return await handle(request, env);
    } catch (e) {
      console.error(
        "L!N CREDITOS ERROR:",
        e?.message || e
      );

      return json({
        ok: false,
        error: "Error interno del servidor."
      }, 500);
    }
  },

  async scheduled(event, env, ctx) {
    await ensureSchema(env);

    const t = now();

    const overdue = await env.DB.prepare(`
      SELECT DISTINCT user_id
      FROM installments
      WHERE status='pending' AND due_at<?
    `).bind(t - 2 * DAY).all();

    for (const row of overdue.results || []) {
      await env.DB.prepare(`
        UPDATE credit_accounts
        SET status='blocked',updated_at=?
        WHERE user_id=?
      `).bind(t, row.user_id).run();
    }

    await env.DB.prepare(`
      DELETE FROM admin_sessions WHERE expires_at<?
    `).bind(t).run();

    await env.DB.prepare(`
      DELETE FROM sessions WHERE expires_at<?
    `).bind(t).run();
  }
};
