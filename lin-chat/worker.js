// ============================================================
// LIN CHAT API - CLOUDFLARE WORKER (ACTUALIZADO)
// D1: DB -> lin-chat-db
// R2: MEDIOS -> lin-chat-media
// Objeto duradero: CHAT -> Sala de chat
//
// Compatible con los datos existentes.
// No eliminar usuarios, contraseñas, mensajes ni conversaciones.
// Los chats eliminados se ocultan solo para el usuario que los elimina.
// ============================================================

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};

const DÍA = 86400;
const MAX_UPLOAD = 25 * 1024 * 1024;

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    estado,
    encabezados: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS,
      ...extra
    }
  });

const err = (mensaje, estado = 400) =>
  json({ ok: false, error: message }, status);

const now = () => Math.floor(Date.now() / 1000);
const uid = () => crypto.randomUUID();

const b64url = bytes =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

const hash = valor asíncrono =>
  b64url(
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(value)
    )
  );

const randomToken = () =>
  b64url(crypto.getRandomValues(new Uint8Array(32)));

const cleanUser = u => u && ({
  id: u.id,
  nombre de usuario: u.username,
  display_name: u.display_name,
  avatar_url: u.avatar_url || "",
  bio: u.bio || "",
  created_at: u.created_at
});

función asíncrona passwordHash(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    falso,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits({
    nombre: "PBKDF2",
    salt: new TextEncoder().encode(salt),
    iteraciones: 100000,
    hash: "SHA-256"
  }, material, 256);

  return b64url(bits);
}

cuerpo de la función asíncrona(req) {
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

// ============================================================
// BASE DE DATOS / MIGRACIONES
// ============================================================

función asíncrona addColumn(env, tabla, columna, definición) {
  const info = await env.DB.prepare(
    `PRAGMA table_info(${table})`
  ).all();

  const columnas = info.resultados || [];

  if (!columns.some(c => c.name === column)) {
    await env.DB.prepare(
      `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`
    ).run();
  }
}

función asíncrona ensureSchema(env) {
  if (!env.DB) throw new Error("Falta el enlace D1 DB.");

  declaraciones constantes = [

`CREATE TABLE IF NOT EXISTS users (
 id CLAVE PRIMARIA DE TEXTO,
 nombre de usuario TEXTO ÚNICO NO NULO,
 nombre_para_mostrar TEXTO NO NULO,
 contraseña_sal TEXTO NO NULO,
 hash de contraseña TEXTO NO NULO,
 avatar_url TEXTO PREDETERMINADO '',
 bio TEXTO PREDETERMINADO '',
 creado_en ENTERO NO NULO
)`,

`CREATE TABLE IF NOT EXISTS sessions (
 token_hash CLAVE PRIMARIA DE TEXTO,
 user_id TEXTO NO NULO,
 expira_en INTEGER NO NULO
)`,

`CREATE TABLE IF NOT EXISTS contacts (
 user_id TEXTO NO NULO,
 contact_id TEXTO NO NULO,
 creado_en ENTERO NO NULO,
 CLAVE PRIMARIA(user_id, contact_id)
)`,

`CREATE TABLE IF NOT EXISTS blocks (
 user_id TEXTO NO NULO,
 blocked_id TEXTO NO NULO,
 creado_en ENTERO NO NULO,
 CLAVE PRIMARIA(user_id, blocked_id)
)`,

`CREATE TABLE IF NOT EXISTS conversaciones (
 id CLAVE PRIMARIA DE TEXTO,
 tipo TEXTO NO NULO,
 título TEXTO PREDETERMINADO '',
 avatar_url TEXTO PREDETERMINADO '',
 creado_por TEXTO NO NULO,
 creado_en ENTERO NO NULO,
 actualizado_en ENTERO NO NULO
)`,

`CREATE TABLE IF NOT EXISTS conversation_members (
 conversation_id TEXTO NO NULO,
 user_id TEXTO NO NULO,
 rol TEXTO PREDETERMINADO 'miembro',
 unido_en ENTERO NO NULO,
 CLAVE PRIMARIA(conversation_id, user_id)
)`,

`CREATE TABLE IF NOT EXISTS conversation_hides (
 conversation_id TEXTO NO NULO,
 user_id TEXTO NO NULO,
 oculto_en ENTERO NO NULO,
 CLAVE PRIMARIA(conversation_id, user_id)
)`,

`CREATE TABLE IF NOT EXISTS messages (
 id CLAVE PRIMARIA DE TEXTO,
 conversation_id TEXTO NO NULO,
 sender_id TEXTO NO NULO,
 tipo TEXTO NO NULO PREDETERMINADO 'texto',
 contenido TEXTO PREDETERMINADO '',
 media_key TEXTO PREDETERMINADO '',
 creado_en ENTERO NO NULO,
 editado_en_ENTERO,
 eliminado_en_ENTERO
)`,

`CREATE TABLE IF NOT EXISTS message_receipts (
 message_id TEXTO NO NULO,
 user_id TEXTO NO NULO,
 entregado_en_ENTERO,
 read_at INTEGER,
 CLAVE PRIMARIA(message_id, user_id)
)`,

`CREATE TABLE IF NOT EXISTS statuses (
 id CLAVE PRIMARIA DE TEXTO,
 user_id TEXTO NO NULO,
 tipo TEXTO NO NULO,
 media_key TEXTO PREDETERMINADO '',
 texto TEXTO PREDETERMINADO '',
 creado_en ENTERO NO NULO,
 expira_en ENTERO NO NULO,
 privacidad TEXTO NO NULO PREDETERMINADO 'contactos'
)`,

`CREATE TABLE IF NOT EXISTS status_views (
 status_id TEXTO NO NULO,
 viewer_id TEXTO NO NULO,
 visto_en ENTERO NO NULO,
 CLAVE PRIMARIA(status_id, viewer_id)
)`,

`CREATE TABLE IF NOT EXISTS status_recipients (
 status_id TEXTO NO NULO,
 user_id TEXTO NO NULO,
 CLAVE PRIMARIA(status_id, user_id)
)`,

`CREATE TABLE IF NOT EXISTS push_subscriptions (
 id CLAVE PRIMARIA DE TEXTO,
 user_id TEXTO NO NULO,
 punto final TEXTO NO NULO,
 p256dh TEXTO NO NULO,
 TEXTO DE AUTORIZACIÓN NO NULO,
 creado_en ENTERO NO NULO
)`,

`CREATE TABLE IF NOT EXISTS media_files (
 media_key CLAVE PRIMARIA DE TEXTO,
 ID_propietario TEXTO NO NULO,
 tipo_de_contenido TEXTO NO NULO,
 tamaño ENTERO NO NULO,
 creado_en ENTERO NO NULO
)`,

`CREATE INDEX IF NOT EXISTS idx_messages_conversation
 ON messages(conversation_id, created_at)`,

`CREATE INDEX IF NOT EXISTS idx_status_expiry
 ON statuses(expires_at)`,

`CREATE INDEX IF NOT EXISTS idx_sessions_expiry
 ON sessions(expires_at)`,

`CREATE INDEX IF NOT EXISTS idx_members_user
 ON conversation_members(user_id)`,

`CREATE INDEX IF NOT EXISTS idx_contacts_user
 ON contacts(user_id, contact_id)`,

`CREATE INDEX IF NOT EXISTS idx_hides_user
 ON conversation_hides(user_id, conversation_id)`

  ];

  para (const sql de sentencias) {
    await env.DB.prepare(sql).run();
  }

  // Migraciones aditivas para instalaciones anteriores.
  await addColumn(env, "users", "avatar_url", "TEXT DEFAULT ''");
  await addColumn(env, "users", "bio", "TEXT DEFAULT ''");
  await addColumn(env, "conversaciones", "avatar_url", "TEXTO PREDETERMINADO ''");
  await addColumn(env, "messages", "edited_at", "INTEGER");
  await addColumn(env, "messages", "deleted_at", "INTEGER");
  await addColumn(env, "estados", "privacidad", "TEXTO PREDETERMINADO 'contactos'");
}

// ============================================================
// AUTENTICACIÓN
// ============================================================

función asíncrona auth(req, env) {
  let token = bearer(req);

  si (
    !token &&
    nueva URL(req.url).pathname === "/api/realtime"
  ) {
    token = new URL(req.url).searchParams.get("token") || "";
  }

  Si (!token) devuelve null;

  const tokenHash = await hash(token);

  return await env.DB.prepare(`
    SELECT u.*
    DE sesiones s
    UNIR usuarios u EN u.id = s.user_id
    DONDE s.token_hash = ?
      Y s.expires_at > ?
  `).bind(tokenHash, now()).first();
}

función asíncrona createSession(usuario, entorno) {
  const token = randomToken();

  await env.DB.prepare(`
    INSERTAR EN sessions(token_hash, user_id, expires_at)
    VALORES(?,?,?)
  `).bind(
    await hash(token),
    user.id,
    ahora() + 30 * DÍA
  ).run();

  token de retorno;
}

función asíncrona isMember(env, conversationId, userId) {
  ¡¡regresar!!(await env.DB.prepare(`
    SELECCIONAR 1 DE conversation_members
    DONDE conversation_id = ? Y user_id = ?
  `).bind(conversationId, userId).first());
}

función asíncrona blockedEitherWay(env, a, b) {
  ¡¡regresar!!(await env.DB.prepare(`
    SELECCIONAR 1 DE bloques
    DONDE (user_id = ? Y blocked_id = ?)
       O (user_id = ? Y blocked_id = ?)
  `).bind(a, b, b, a).first());
}

// ============================================================
// MEDIA HELPERS
// ============================================================

// Las fotos de perfil son visibles para otros usuarios.
// Solo se permite acceso público a archivos que estén actualmente
// guardados como avatar_url; el resto de R2 continúa protegido.
función asíncrona isRegisteredAvatar(env, key, requestUrl) {
  const base = new URL(requestUrl).origin + "/api/media/";
  const encoded = base + encodeURIComponent(key);
  const raw = base + clave;

  const encontrado = esperar env.DB.prepare(`
    SELECCIONAR 1 DE usuarios
    DONDE avatar_url = ? O avatar_url = ?
    LÍMITE 1
  `).bind(encoded, raw).first();

  ¡¡encontrado!!
}

función asíncrona serveMedia(env, key, publicAvatar = false) {
  const obj = await env.MEDIA.get(key);

  if (!obj) return err("Archivo no encontrado.", 404);

  const encabezados = nuevo Encabezados(CORS);
  obj.writeHttpMetadata(headers);
  headers.set("Cache-Control", publicAvatar ? "public, max-age=300" : "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(obj.body, { headers });
}

// ============================================================
// TRANSMISIÓN EN TIEMPO REAL
// ============================================================

función asíncrona broadcast(env, conversationId, event) {
  if (!env.CHAT) return;

  const id = env.CHAT.idFromName(
    "conversación:" + conversationId
  );

  const stub = env.CHAT.get(id);

  await stub.fetch("https://chat.internal/broadcast", {
    método: "POST",
    encabezados: { "Content-Type": "application/json" },
    cuerpo: JSON.stringify(evento)
  });
}

// ============================================================
// LIN CHAT - SISTEMA DE NOTIFICACIONES WEB PUSH
// ============================================================

const fromB64url = valor => {
  const s = String(valor || "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const padded = s + "=".repeat((4 - s.length % 4) % 4);

  return Uint8Array.from(
    atob(relleno),
    c => c.charCodeAt(0)
  );
};

const toB64url = bytes => b64url(bytes);

const concatBytes = (...partes) => {
  const size = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(size);
  sea ​​desplazamiento = 0;

  para (const parte de partes) {
    out.set(part, offset);
    offset += part.length;
  }

  devolver salida;
};

const utf8 = valor => nuevo TextEncoder().encode(valor);

función asíncrona hmacSha256(keyBytes, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    bytes clave,
    {
      nombre: "HMAC",
      hash: "SHA-256"
    },
    falso,
    ["sign"]
  );

  return new Uint8Array(
    esperar crypto.subtle.sign("HMAC", clave, datos)
  );
}

función asíncrona hkdfExpand(prk, info, length) {
  let previous = new Uint8Array(0);
  let output = new Uint8Array(0);
  sea ​​contador = 1;

  mientras (longitud de salida < longitud) {
    anterior = esperar hmacSha256(
      prk,
      concatBytes(
        anterior,
        información,
        new Uint8Array([counter++])
      )
    );

    salida = concatBytes(salida, anterior);
  }

  return output.slice(0, length);
}

función asíncrona vapidAuthorization(endpoint, env) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    throw new Error("Faltan las claves VAPID.");
  }

  const audiencia = nueva URL(punto final).origen;

  const encabezado = toB64url(
    utf8(JSON.stringify({
      tipo: "JWT",
      alg: "ES256"
    }))
  );

  const claims = toB64url(
    utf8(JSON.stringify({
      aud: audiencia,
      exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
      sub: env.VAPID_SUBJECT || "mailto:admin@linchat.app"
    }))
  );

  const signingInput = `${header}.${claims}`;

  const pub = fromB64url(env.VAPID_PUBLIC_KEY);

  si (pub.length !== 65) {
    throw new Error("Clave pública VAPID inválida.");
  }

  const d = fromB64url(env.VAPID_PRIVATE_KEY);

  const jwk = {
    kty: "EC",
    crv: "P-256",
    x: toB64url(pub.slice(1, 33)),
    y: toB64url(pub.slice(33, 65)),
    d: toB64url(d),
    ext: true,
    key_ops: ["sign"]
  };

  const privateKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    {
      nombre: "ECDSA",
      namedCurve: "P-256"
    },
    falso,
    ["sign"]
  );

  const signature = new Uint8Array(
    await crypto.subtle.sign(
      {
        nombre: "ECDSA",
        hash: "SHA-256"
      },
      Clave privada,
      utf8(signingInput)
    )
  );

  const jwt = `${signingInput}.${toB64url(signature)}`;

  return `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`;
}

función asíncrona encryptPushPayload(suscripción, carga útil) {
  const uaPublic = fromB64url(subscription.p256dh);
  const authSecret = fromB64url(subscription.auth);

  if (uaPublic.length !== 65 || authSecret.length !== 16) {
    throw new Error("Claves de suscripción inválidas.");
  }

  const receiverKey = await crypto.subtle.importKey(
    "raw",
    uaPublic,
    {
      nombre: "ECDH",
      namedCurve: "P-256"
    },
    falso,
    []
  );

  const localKeys = await crypto.subtle.generateKey(
    {
      nombre: "ECDH",
      namedCurve: "P-256"
    },
    verdadero,
    ["deriveBits"]
  );

  const shared = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        nombre: "ECDH",
        público: receiverKey
      },
      localKeys.privateKey,
      256
    )
  );

  const localPublic = new Uint8Array(
    await crypto.subtle.exportKey(
      "raw",
      localKeys.publicKey
    )
  );

  const authPrk = await hmacSha256(
    authSecret,
    compartido
  );

  const keyInfo = concatBytes(
    utf8("WebPush: info\0"),
    uaPublic,
    localPublic
  );

  const ikm = await hkdfExpand(
    authPrk,
    keyInfo,
    32
  );

  const salt = crypto.getRandomValues(
    new Uint8Array(16)
  );

  const prk = await hmacSha256(salt, ikm);

  const cek = await hkdfExpand(
    prk,
    utf8("Content-Encoding: aes128gcm\0"),
    16
  );

  const nonce = await hkdfExpand(
    prk,
    utf8("Content-Encoding: nonce\0"),
    12
  );

  const plain = concatBytes(
    utf8(JSON.stringify(payload)),
    new Uint8Array([2])
  );

  const aesKey = await crypto.subtle.importKey(
    "raw",
    cek,
    { nombre: "AES-GCM" },
    falso,
    ["encrypt"]
  );

  const cifrado = nuevo Uint8Array(
    await crypto.subtle.encrypt(
      {
        nombre: "AES-GCM",
        iv: nonce,
        tagLength: 128
      },
      aesKey,
      simple
    )
  );

  const recordSize = new Uint8Array([0, 0, 16, 0]);

  return concatBytes(
    sal,
    recordSize,
    new Uint8Array([localPublic.length]),
    localPublic,
    cifrado
  );
}

función asíncrona sendWebPush(suscripción, carga útil, entorno) {
  const encrypted = await encryptPushPayload(
    suscripción,
    carga útil
  );

  const autorización = esperar autorización vacía(
    subscription.endpoint,
    env
  );

  const respuesta = esperar a obtener(suscripción.punto final, {
    método: "POST",

    encabezados: {
      "Autorización": autorización,
      "TTL": "86400",
      "Urgencia": "alta",
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream"
    },

    cuerpo: cifrado
  });

  Si (respuesta.estado === 404 || respuesta.estado === 410) {
    devolver { caducado: verdadero };
  }

  if (!response.ok) {
    lanzar nuevo error(
      `Error del servicio Push: ${response.status}`
    );
  }

  devolver { enviado: verdadero };
}

Función asíncrona notificarDestinatariosDelMensaje(
  env,
  recipientIds,
  remitente,
  mensaje,
  conversationId
) {
  si (
    !env.VAPID_PUBLIC_KEY ||
    !env.VAPID_PRIVATE_KEY
  ) {
    devolver;
  }

  const título = String(
    sender.display_name ||
    sender.username ||
    "Nuevo mensaje"
  ).slice(0, 80);

  let notificationBody =
    mensaje.kind === "imagen"? "Te envié una foto":
    mensaje.kind === "vídeo"? "Te envié un vídeo":
    mensaje.kind === "audio"? "Te envié un audio":
    mensaje.kind === "archivo"? "Te envié un archivo":
    String(message.content || "Nuevo mensaje").slice(0, 140);

  para (const recipientId de recipientIds) {
    const subscriptions = await env.DB.prepare(`
      SELECCIONAR id, endpoint, p256dh, auth
      FROM push_subscriptions
      DONDE user_id = ?
    `).bind(recipientId).all();

    para (const suscripción de subscriptions.results || []) {
      try {
        const resultado = esperar sendWebPush(
          suscripción,
          {
            título,
            cuerpo: notificationBody,
            url: "/Reproductor/lin-chat/",
            etiqueta: `lin-chat-${conversationId}`,
            conversationId,
            senderId: sender.id
          },
          env
        );

        if (result.expired) {
          await env.DB.prepare(`
            ELIMINAR DE push_subscriptions
            DONDE id = ?
          `).bind(subscription.id).run();
        }

      } catch (error) {
        console.error(
          "Error de notificación:",
          error?.message || error
        );
      }
    }
  }
}

// ============================================================
// API PRINCIPAL
// ============================================================

función asíncrona handle(req, env) {
  const url = nueva URL(req.url);
  const ruta = url.ruta;
  const método = req.method;

  si (método === "OPCIONES") {
    return new Response(null, { headers: CORS });
  }

  // ==========================================================
  // CLAVE PÚBLICA VAPID - PÚBLICA, SIN AUTENTICACIÓN
  // Compilación: LIN-CHAT-PUSH-PUBLIC-KEY-2026-12-12
  // Debe permanecer antes de sureSchema() y de cualquier auth().
  // ==========================================================
  if (path === "/api/push/public-key" && method === "GET") {
    return json({
      ok: verdadero,
      publicKey: env.VAPID_PUBLIC_KEY || ""
    });
  }

  await ensureSchema(env);

  // SALUD

  si (ruta === "/api/health" && método === "GET") {
    return json({
      ok: verdadero,
      servicio: "API de chat LIN",
      tiempo: ahora(),
      base de datos: !!env.DB,
      media: !!env.MEDIA,
      tiempo real: !!env.CHAT
    });
  }
// REGISTRARSE

  if (path === "/api/register" && method === "POST") {
    const b = await body(req);

    const display = String(
      b.display_name || b.name || ""
    ).trim().slice(0, 40);

    const password = String(b.password || "");

    Si (display.length < 2) {
      return err("Escribe un nombre de al menos 2 caracteres.");
    }

    Si (password.length < 8) {
      return err("La contraseña debe tener al menos 8 caracteres.");
    }

    const sal = token aleatorio();
    const pwh = await passwordHash(password, salt);

    let userId = "";
    let username = "";
    let created = false;

    para (sea i = 0; i < 12; i++) {
      userId = uid();

      nombre de usuario =
        "lin_" +
        Math.floor(1000 + Math.random() * 9000) +
        Math.random().toString(36).slice(2, 5);

      try {
        await env.DB.prepare(`
          INSERTAR EN usuarios(
            id, nombre de usuario, nombre para mostrar,
            contraseña_sal, contraseña_hash, creado_en
          )
          VALORES(?,?,?,?,?,?)
        `).bind(
          userId,
          nombre de usuario,
          mostrar,
          sal,
          pwh,
          ahora()
        ).run();

        creado = verdadero;
        break;
      } capturar (e) {
        si (i === 11) lanzar e;
      }
    }

    if (!created) {
      return err("No se pudo crear el usuario. Intenta nuevamente.", 500);
    }

    const usuario = esperar env.DB.prepare(
      "SELECT * FROM users WHERE id = ?"
    ).bind(userId).first();

    const token = await createSession(user, env);

    return json({
      ok: verdadero,
      token,
      usuario: cleanUser(usuario)
    }, 201);
  }

  // INICIAR SESIÓN

  if (path === "/api/login" && method === "POST") {
    const b = await body(req);

    const username = String(b.username || "")
      .trim()
      .replace(/^@/, "")
      .toLowerCase();

    const password = String(b.password || "");

    const usuario = await env.DB.prepare(`
      SELECCIONAR * DE usuarios
      DONDE lower(username) = ?
    `).bind(username).first();

    si (
      !usuario ||
      esperar passwordHash(password, user.password_salt) !==
      usuario.hash_contraseña
    ) {
      return err("Usuario o contraseñas incorrectas.", 401);
    }

    const token = await createSession(user, env);

    return json({
      ok: verdadero,
      token,
      usuario: cleanUser(usuario)
    });
  }

  // Permitir ver únicamente avatares registrados sin token.
  // Esto permite que <img src="avatar_url"> funcione en otros móviles.
  si (
    path.startsWith("/api/media/") &&
    método === "GET" &&
    env.MEDIA
  ) {
    const publicKey = decodeURIComponent(
      path.slice("/api/media/".length)
    );

    si (
      publicKey &&
      await isRegisteredAvatar(env, publicKey, req.url)
    ) {
      return await serveMedia(env, publicKey, true);
    }
  }

  const usuario = await auth(req, env);

  si (ruta === "/api/me" && método === "GET") {
    devolver usuario
      json({ ok: true, user: cleanUser(user) })
      : err("No autorizado.", 401);
  }

  if (path === "/api/logout" && method === "POST") {
    const token = bearer(req);

    if (token) {
      await env.DB.prepare(
        "ELIMINAR DE sesiones DONDE token_hash = ?"
      ).bind(await hash(token)).run();
    }

    return json({ ok: true });
  }

  if (!user) {
    return err("Inicia sesión para continuar.", 401);
  }

  const yo = usuario.id;

  // ==========================================================
  // PERFIL
  // ==========================================================

  if (path === "/api/profile" && method === "PATCH") {
    const b = await body(req);

    const nombre = String(
      b.display_name ?? user.display_name
    ).trim().slice(0, 40);

    const bio = String(
      b.bio ?? user.bio ?? ""
    ).slice(0, 160);

    const avatar = String(
      b.avatar_url ?? user.avatar_url ?? ""
    ).slice(0, 500);

    Si (name.length < 2) {
      return err("El nombre debe tener al menos 2 caracteres.");
    }

    // Evitar guardar URL arbitrarias como avatar.
    si (avatar && !/^https?:\/\//i.test(avatar)) {
      return err("La dirección de la foto de perfil no es válida.");
    }

    await env.DB.prepare(`
      ACTUALIZAR usuarios
      ESTABLECER display_name = ?, bio = ?, avatar_url = ?
      DONDE id = ?
    `).bind(nombre, biografía, avatar, yo).run();

    const actualizado = esperar env.DB.prepare(
      "SELECT * FROM users WHERE id = ?"
    ).bind(me).first();

    return json({
      ok: verdadero,
      usuario: cleanUser(actualizado)
    });
  }

  // ==========================================================
  // BÚSQUEDA DE USUARIO
  // ==========================================================

  if (path === "/api/users/search" && method === "GET") {
    const q = (url.searchParams.get("username") || "")
      .trim()
      .replace(/^@/, "")
      .toLowerCase();

    si (q.length < 3) {
      return err("Escribe al menos 3 caracteres.");
    }

    const encontrado = esperar env.DB.prepare(`
      SELECCIONAR id, nombre_de_usuario, nombre_para_mostrar, URL_del_avatar, biografía
      DE los usuarios
      DONDE lower(username) LIKE ?
        Y id <> ?
      LÍMITE 20
    `).bind("%" + q + "%", me).all();

    return json({
      ok: verdadero,
      usuarios: resultados encontrados || []
    });
  }

  // ==========================================================
  // CONTACTOS
  // ==========================================================

  if (path === "/api/contacts" && method === "GET") {
    const r = await env.DB.prepare(`
      SELECCIONAR u.id, u.username, u.display_name,
             u.avatar_url, u.bio, c.created_at
      DE contactos c
      UNIR usuarios u EN u.id = c.contact_id
      DONDE c.user_id = ?
      ORDENAR POR u.display_name
    `).bind(me).all();

    return json({
      ok: verdadero,
      contactos: r.resultados || []
    });
  }

  if (path === "/api/contacts" && method === "POST") {
    const b = await body(req);

    const username = String(b.username || "")
      .replace(/^@/, "")
      .trim()
      .toLowerCase();

    const target = await env.DB.prepare(
      "SELECT id FROM users WHERE lower(username) = ?"
    ).bind(username).first();

    si (!objetivo || target.id === yo) {
      return err("No se encontró ese usuario.");
    }

    si (esperar bloqueadoEitherWay(env, me, target.id)) {
      return err("No se puede agregar este contacto.");
    }

    await env.DB.prepare(`
      INSERTAR O IGNORAR EN contactos(user_id, contact_id, created_at)
      VALORES(?,?,?)
    `).bind(me, target.id, now()).run();

    return json({ ok: true });
  }

  si (
    path.startsWith("/api/contacts/") &&
    método === "ELIMINAR"
  ) {
    const id = path.split("/").pop();

    await env.DB.prepare(`
      ELIMINAR DE contactos
      DONDE user_id = ? Y contact_id = ?
    `).bind(me, id).run();

    return json({ ok: true });
  }

  // ==========================================================
  // BLOQUES
  // ==========================================================

  if (path === "/api/blocks" && method === "GET") {
    const r = await env.DB.prepare(`
      SELECCIONAR u.id, u.username, u.display_name, u.avatar_url
      Desde bloques b
      UNIR usuarios u EN u.id = b.blocked_id
      DONDE b.user_id = ?
    `).bind(me).all();

    return json({
      ok: verdadero,
      bloques: r.resultados || []
    });
  }

  if (path === "/api/blocks" && method === "POST") {
    const b = await body(req);

    const target = await env.DB.prepare(`
      SELECCIONAR id DE usuarios DONDE lower(username) = ?
    `).bind(
      String(b.username || "").replace(/^@/, "").toLowerCase()
    ).first();

    si (!objetivo || target.id === yo) {
      return err("Usuario no encontrado.");
    }

    await env.DB.prepare(`
      INSERTAR O IGNORAR EN blocks(user_id, blocked_id, created_at)
      VALORES(?,?,?)
    `).bind(me, target.id, now()).run();

    await env.DB.prepare(`
      ELIMINAR DE contactos
      DONDE (user_id = ? Y contact_id = ?)
         O (user_id = ? Y contact_id = ?)
    `).bind(me, target.id, target.id, me).run();

    return json({ ok: true });
  }

  si (
    path.startsWith("/api/blocks/") &&
    método === "ELIMINAR"
  ) {
    await env.DB.prepare(`
      ELIMINAR DE bloques
      DONDE user_id = ? Y blocked_id = ?
    `).bind(me, path.split("/").pop()).run();

    return json({ ok: true });
  }

  // ==========================================================
  // CONVERSACIONES
  // ==========================================================

  if (path === "/api/conversations" && method === "GET") {
    const r = await env.DB.prepare(`
      SELECT c.*, cm.role,
        other_u.id AS other_user_id,
        other_u.username AS other_username,
        other_u.display_name AS other_display_name,
        other_u.avatar_url AS other_avatar_url,
        (
          SELECCIONAR m.content
          Desde mensajes m
          DONDE m.conversation_id = c.id
            Y m.deleted_at ES NULO
          ORDENAR POR m.created_at DESC
          LÍMITE 1
        ) AS last_message,
        (
          SELECT m.created_at
          Desde mensajes m
          DONDE m.conversation_id = c.id
            Y m.deleted_at ES NULO
          ORDENAR POR m.created_at DESC
          LÍMITE 1
        ) AS last_at
      DE conversaciones c
      UNIRSE a la conversación de los miembros cm
        ON cm.conversation_id = c.id
      IZQUIERDA UNIRSE conversación_miembros otro_cm
        ON other_cm.conversation_id = c.id
        Y c.type = 'privado'
        Y other_cm.user_id <> ?
      IZQUIERDA UNIR usuarios otro_u
        ON other_u.id = other_cm.user_id
      DONDE cm.user_id = ?
        Y NO EXISTE (
          SELECCIONAR 1 DE conversation_hides h
          DONDE h.conversation_id = c.id
            Y h.user_id = ?
        )
      ORDENAR POR COALESCE(last_at, c.updated_at) DESC
    `).bind(me, me, me).all();

    // Deduplicar visualmente chats privados antiguos por usuario.
    // No se elimina ningún registro ni mensaje de D1.
    const seenPrivate = new Set();
    const conversaciones = [];

    para (const conv de (r.resultados || [])) {
      si (conv.type === "private" && conv.other_user_id) {
        if (seenPrivate.has(conv.other_user_id)) continue;
        seenPrivate.add(conv.other_user_id);
      }
      conversaciones.push(conv);
    }

    return json({
      ok: verdadero,
      conversaciones
    });
  }

  if (path === "/api/conversations" && method === "POST") {
    const b = await body(req);

    const type = b.type === "group" ? "group" : "private";

    const members = Array.isArray(b.members)
      ? [...new Set(
          b.members.filter(
            x => typeof x === "string" && x !== me
          )
        )]
      : [];

    si (tipo === "privado" && longitud de miembros !== 1) {
      return err("Para un chat privado indica un único usuario.");
    }

    if (type === "group" && (members.length < 1 || members.length > 99)) {
      return err("Un grupo necesita entre 1 y 99 integrantes.");
    }

    para (const miembro de miembros) {
      const existe = esperar env.DB.prepare(
        "SELECT id FROM users WHERE id = ?"
      ).bind(member).first();

      if (!exists) {
        return err("Uno de los integrantes no existe.");
      }
    }

    si (
      tipo === "privado" &&
      esperar bloqueadoDeTodasLasVidas(env, me, members[0])
    ) {
      return err("No puedes iniciar este chat.");
    }

    // Reutilizar chat privado existente y volver a mostrarlo
    // si este usuario lo había ocultado anteriormente.
    si (tipo === "privado") {
      const existente = esperar env.DB.prepare(`
        SELECCIONAR c.id, c.type, c.title, c.created_at
        DE conversaciones c
        UNIRSE a la conversación de los miembros
          ON a.conversation_id = c.id AND a.user_id = ?
        UNIRSE a la conversación de los miembros b
          ON b.conversation_id = c.id AND b.user_id = ?
        DONDE c.type = 'private'
          Y (
            SELECCIONAR CONTAR(*)
            FROM conversation_members x
            DONDE x.conversation_id = c.id
          ) = 2
        ORDENAR POR c.actualizado_en DESC
        LÍMITE 1
      `).bind(me, members[0]).first();

      if (existing) {
        await env.DB.prepare(`
          ELIMINAR DE conversation_hides
          DONDE conversation_id = ? Y user_id = ?
        `).bind(existing.id, me).run();

        return json({
          ok: verdadero,
          existente: verdadero,
          conversación: existente
        });
      }
    }

    const id = uid();
    const t = ahora();
    const título = String(b.título || "").trim().slice(0, 60);

    await env.DB.prepare(`
      INSERTAR EN conversaciones(
        id, tipo, título, URL del avatar,
        creado_por, creado_en, actualizado_en
      )
      VALORES(?,?,?,?,?,?,?)
    `).bind(
      id,
      tipo,
      título,
      String(b.avatar_url || ""),
      yo,
      t,
      t
    ).run();

    await env.DB.prepare(`
      INSERTAR EN conversation_members(
        ID de conversación, ID de usuario, rol, se unió en
      )
      VALORES(?,?,?,?)
    `).bind(id, me, "admin", t).run();

    para (const miembro de miembros) {
      await env.DB.prepare(`
        INSERTAR O IGNORAR EN conversation_members(
          ID de conversación, ID de usuario, rol, se unió en
        )
        VALORES(?,?,?,?)
      `).bind(id, member, "member", t).run();
    }

    return json({
      ok: verdadero,
      conversación: {
        id,
        tipo,
        título,
        created_at: t
      }
    }, 201);
  }

  const convMatch = path.match(
    /^\/api\/conversations\/([^/]+)$/
  );

  // eliminar chat solo de la lista del usuario actual.
  // No borra mensajes, miembros ni la conversación del otro usuario.
  si (convMatch && método === "DELETE") {
    const id = convMatch[1];

    if (!await isMember(env, id, me)) {
      return err("Conversación no encontrada.", 404);
    }

    await env.DB.prepare(`
      INSERTAR O IGNORAR EN conversation_hides(
        conversation_id, user_id, hidden_at
      )
      VALORES(?,?,?)
    `).bind(id, me, now()).run();

    return json({ ok: true, hidden: true });
  }

  si (convMatch && método === "GET") {
    const id = convMatch[1];

    if (!await isMember(env, id, me)) {
      return err("Conversación no encontrada.", 404);
    }

    const conversación = esperar env.DB.preparar(
      "SELECT * FROM conversations WHERE id = ?"
    ).bind(id).first();

    const members = await env.DB.prepare(`
      SELECCIONAR u.id, u.username, u.display_name,
             u.avatar_url, cm.role
      FROM conversation_members cm
      UNIR usuarios u EN u.id = cm.user_id
      DONDE cm.conversation_id = ?
    `).bind(id).all();

    return json({
      ok: verdadero,
      conversación,
      miembros: resultados.miembros || []
    });
  }

  si (convMatch && método === "PATCH") {
    const id = convMatch[1];
    const b = await body(req);

    const rol = esperar env.DB.prepare(`
      SELECCIONAR rol DE miembros_de_conversación
      DONDE conversation_id = ? Y user_id = ?
    `).bind(id, me).first();

    const c = await env.DB.prepare(
      "SELECT type FROM conversations WHERE id = ?"
    ).bind(id).first();

    if (!role || !c || c.type !== "group" || role.role !== "admin") {
      return err("Solo un administrador del grupo puede modificarlo.", 403);
    }

    await env.DB.prepare(`
      Actualizar conversaciones
      ESTABLECER título = ?, avatar_url = ?, actualizado_en = ?
      DONDE id = ?
    `).bind(
      String(b.title || "").trim().slice(0, 60),
      String(b.avatar_url || ""),
      ahora(),
      id
    ).run();

    return json({ ok: true });
  }

  const memberMatch = path.match(
    /^\/api\/conversations\/([^/]+)\/members$/
  );

  si (memberMatch && method === "POST") {
    const id = memberMatch[1];
    const b = await body(req);
    const target = String(b.user_id || "");

    const admin = await env.DB.prepare(`
      SELECCIONAR rol DE miembros_de_conversación
      DONDE conversation_id = ? Y user_id = ?
    `).bind(id, me).first();

    const c = await env.DB.prepare(
      "SELECT type FROM conversations WHERE id = ?"
    ).bind(id).first();

    if (!admin || admin.role !== "admin" || !c || c.type !== "group") {
      return err("No tienes permisos.", 403);
    }

    if (!await env.DB.prepare(
      "SELECT id FROM users WHERE id = ?"
    ).bind(target).first()) {
      return err("Usuario no encontrado.");
    }

    await env.DB.prepare(`
      INSERTAR O IGNORAR EN conversation_members(
        ID de conversación, ID de usuario, rol, se unió en
      )
      VALORES(?,?,?,?)
    `).bind(id, target, "member", now()).run();

    esperar transmisión(env, id, {
      tipo: "members_updated"
    });

    return json({ ok: true });
  }

  // ==========================================================
  // MENSAJES
  // ==========================================================

  const msgsMatch = path.match(
    /^\/api\/conversations\/([^/]+)\/messages$/
  );

  si (msgsMatch && método === "GET") {
    const id = msgsMatch[1];

    if (!await isMember(env, id, me)) {
      return err("No tienes acceso.", 403);
    }

    const antes = Número(
      url.searchParams.get("before") || now() + 1
    );

    const límite = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get("limit") || 50))
    );

    const r = await env.DB.prepare(`
      SELECCIONAR
        m.*,
        u.username,
        u.display_name,
        u.avatar_url,

        (
          SELECCIONAR MÁXIMO(mr.delivered_at)
          FROM message_receipts mr
          DONDE mr.message_id = m.id
            Y mr.user_id <> m.sender_id
        ) AS delivered_at,

        (
          SELECCIONAR MÁXIMO(mr.read_at)
          FROM message_receipts mr
          DONDE mr.message_id = m.id
            Y mr.user_id <> m.sender_id
        ) AS read_at,

        (
          SELECCIONAR CONTAR(*)
          FROM message_receipts mr
          DONDE mr.message_id = m.id
            Y mr.read_at NO ES NULO
            Y mr.user_id <> m.sender_id
        ) AS read_count

      Desde mensajes m
      UNIR usuarios u EN u.id = m.sender_id
      DONDE m.conversation_id = ?
        Y m.deleted_at ES NULO
        Y m.created_at < ?
      ORDENAR POR m.created_at DESC
      ¿LÍMITE?
    `).bind(id, before, limit).all();

    return json({
      ok: verdadero,
      mensajes: (r.resultados || []).reverse()
    });
  }

  si (msgsMatch && método === "POST") {
    const id = msgsMatch[1];

    if (!await isMember(env, id, me)) {
      return err("No tienes acceso.", 403);
    }

    const b = await body(req);

    const tipo = [
      "texto", "imagen", "video",
      "audio", "sticker", "file"
    ].incluye(b.kind) ? b.kind : "texto";

    const content = String(b.content || "").slice(0, 10000);
    const mediaKey = String(b.media_key || "");

    si (!content && !mediaKey) {
      return err("El mensaje está vacío.");
    }

    const members = await env.DB.prepare(`
      SELECCIONAR user_id
      FROM conversation_members
      DONDE conversation_id = ?
        Y user_id <> ?
    `).bind(id, me).all();

    para (const m de members.results || []) {
      si (esperar bloqueadoEitherWay(env, me, m.user_id)) {
        return err("No puedes enviar mensajes a este contacto.");
      }
    }

    if (mediaKey) {
      const media = await env.DB.prepare(`
        SELECCIONAR media_key DE media_files
        DONDE media_key = ? Y owner_id = ?
      `).bind(mediaKey, me).first();

      if (!media) {
        return err("El archivo adjunto no existe o no te pertenece.", 403);
      }
    }

    const mid = uid();
    const t = ahora();

    await env.DB.prepare(`
      INSERTAR EN mensajes(
        id, conversation_id, sender_id,
        tipo, contenido, clave_de_medios, creado_en
      )
      VALORES(?,?,?,?,?,?,?)
    `).bind(
      mid, id, me, kind, content, mediaKey, t
    ).run();

    para (const m de members.results || []) {
      await env.DB.prepare(`
        INSERTAR O IGNORAR EN message_receipts(message_id, user_id)
        VALORES(?,?)
      `).bind(mid, m.user_id).run();
    }

    await env.DB.prepare(`
      ACTUALIZAR conversaciones ESTABLECER actualizado_en = ?
      DONDE id = ?
    `).bind(t, id).run();

    const mensaje = {
      id: mid,
      conversation_id: id,
      sender_id: yo,
      tipo,
      contenido,
      media_key: mediaKey,
      created_at: t
    };

    esperar transmisión(env, id, {
      tipo: "mensaje",
      mensaje
    });

    // ==========================================================
    // ENVIAR NOTIFICACIONES A LOS DEMÁS INTEGRANTES DEL CHAT
    // ==========================================================

    const recipientIds = (members.results || []).map(m => m.user_id);

    await notifyMessageRecipients(
      env,
      recipientIds,
      usuario,
      mensaje,
      id
    );

    return json({
      ok: verdadero,
      mensaje
    }, 201);
  }

  // ==========================================================
  // CONFIRMACIONES DE MENSAJES: ENTREGADO / LEÍDO
  // ==========================================================

  const receiptMatch = path.match(
    /^\/api\/messages\/([^/]+)\/(delivered|read)$/
  );

  si (receiptMatch && method === "POST") {
    const [, mid, kind] = receiptMatch;

    const msg = await env.DB.prepare(`
      SELECCIONAR conversation_id, sender_id
      FROM messages WHERE id = ?
    `).bind(mid).first();

    if (!msg || !await isMember(env, msg.conversation_id, me)) {
      return err("Mensaje no encontrado.", 404);
    }

    si (msg.sender_id === yo) {
      return err("No puedes marcar tu propio mensaje como recibido.", 400);
    }

    const col = kind === "read" ? "read_at" : "delivered_at";
    const t = ahora();

    await env.DB.prepare(`
      ACTUALIZAR recibos de mensajes
      ESTABLECER ${col} = COALESCE(${col}, ?)
      DONDE message_id = ? Y user_id = ?
    `).bind(t, mid, me).run();

    esperar transmisión(env, msg.conversation_id, {
      tipo: "recibo",
      message_id: mid,
      user_id: yo,
      [col]: t
    });

    return json({ ok: true, [col]: t });
  }

  si (
    path.startsWith("/api/messages/") &&
    método === "ELIMINAR"
  ) {
    const id = path.split("/").pop();

    const msg = await env.DB.prepare(
      "SELECT * FROM messages WHERE id = ?"
    ).bind(id).first();

    Si (!msg || msg.sender_id !== yo) {
      return err("Solo puedes borrar tus propios mensajes.", 403);
    }

    await env.DB.prepare(`
      ACTUALIZAR mensajes ESTABLECER eliminado_en = ?
      DONDE id = ?
    `).bind(now(), id).run();

    esperar transmisión(env, msg.conversation_id, {
      tipo: "mensaje_eliminado",
      message_id: id
    });

    return json({ ok: true });
  }

  // ==========================================================
  // ESTADOS / HISTORIAS
  // ==========================================================

  if (path === "/api/statuses" && method === "GET") {
    await env.DB.prepare(
      "DELETE FROM statuses WHERE expires_at <= ?"
    ).bind(now()).run();

    const r = await env.DB.prepare(`
      SELECCIONAR
        s.*,
        u.username,
        u.display_name,
        u.avatar_url,

        (
          SELECT viewed_at
          FROM status_views v
          DONDE v.status_id = s.id
            Y v.viewer_id = ?
        ) AS viewed_at,

        (
          SELECCIONAR CONTAR(*)
          FROM status_views v
          DONDE v.status_id = s.id
        ) AS views_count

      DE estados s
      UNIR usuarios u EN u.id = s.user_id
      ¿DÓNDE s.expires_at > ?
        Y (
          s.user_id = ?
          O s.privacy = 'todos'
          O (
            s.privacy = 'contacts'
            Y EXISTE (
              SELECCIONAR 1
              DE contactos c
              DONDE c.user_id = s.user_id
                Y c.contact_id = ?
            )
          )
          O (
            s.privacy = 'selected'
            Y EXISTE (
              SELECCIONAR 1
              FROM status_recipients sr
              DONDE sr.status_id = s.id
                Y sr.user_id = ?
            )
          )
        )
      ORDENAR POR s.created_at DESC
      LÍMITE 200
    `).bind(yo, ahora(), yo, yo, yo).all();

    return json({
      ok: verdadero,
      estados: r.resultados || []
    });
  }

  if (path === "/api/statuses" && method === "POST") {
    const b = await body(req);

    const privacidad = [
      "contactos", "todos", "seleccionados"
    ].incluye(b.privacy) ? b.privacy : "contactos";

    const tipo = [
      "imagen", "video", "texto"
    ].incluye(b.kind) ? b.kind : "texto";

    const mediaKey = String(b.media_key || "");
    const texto = String(b.texto || "").slice(0, 700);

    si (!mediaKey && !text) {
      return err("El estado está vacío.");
    }

    if (mediaKey) {
      const media = await env.DB.prepare(`
        SELECCIONAR media_key DE media_files
        DONDE media_key = ? Y owner_id = ?
      `).bind(mediaKey, me).first();

      if (!media) {
        return err("El archivo del estado no existe o no te pertenece.", 403);
      }
    }

    const id = uid();
    const t = ahora();

    await env.DB.prepare(`
      INSERTAR EN statuses(
        id, user_id, kind, media_key,
        texto, creado_en, expira_en, privacidad
      )
      VALORES(?,?,?,?,?,?,?,?)
    `).bind(
      id, yo, tipo, mediaKey, texto,
      t, t + DÍA, privacidad
    ).run();

    si (privacidad === "seleccionada") {
      const destinatarios = Array.isArray(b.selected_users)
        ? [...new Set(
            b.selected_users.filter(
              x => typeof x === "string" && x !== me
            )
          )]
        : [];

      para (const destinatario de destinatarios) {
        const existe = esperar env.DB.prepare(
          "SELECT id FROM users WHERE id = ?"
        ).bind(recipient).first();

        si (existe && !await blockedEitherWay(env, me, recipient)) {
          await env.DB.prepare(`
            INSERTAR O IGNORAR EN status_recipients(status_id, user_id)
            VALORES(?,?)
          `).bind(id, recipient).run();
        }
      }
    }

    return json({
      ok: verdadero,
      estado: {
        id,
        expira_en: t + DÍA
      }
    }, 201);
  }

  const statusView = path.match(
    /^\/api\/statuses\/([^/]+)\/view$/
  );

  if (statusView && method === "POST") {
    const s = await env.DB.prepare(`
      SELECCIONAR * DE estados
      DONDE id = ? Y expires_at > ?
    `).bind(statusView[1], now()).first();

    if (!s) {
      return err("Estado vencido o inexistente.", 404);
    }

    si (s.user_id !== yo) {
      if (await blockedEitherWay(env, me, s.user_id)) {
        return err("No tienes permiso.", 403);
      }

      si (s.privacy === "contactos") {
        const allowed = await env.DB.prepare(`
          SELECCIONE 1 DE contactos
          DONDE user_id = ? Y contact_id = ?
        `).bind(s.user_id, me).first();

        if (!allowed) return err("No tienes permiso.", 403);
      }

      si (s.privacy === "selected") {
        const allowed = await env.DB.prepare(`
          SELECCIONAR 1 DE status_recipients
          DONDE status_id = ? Y user_id = ?
        `).bind(s.id, me).first();

        if (!allowed) return err("No tienes permiso.", 403);
      }
    }

    await env.DB.prepare(`
      INSERTAR O REEMPLAZAR EN status_views(
        status_id, viewer_id, viewed_at
      )
      VALORES(?,?,?)
    `).bind(s.id, me, now()).run();

    return json({ ok: true });
  }

  si (
    path.startsWith("/api/statuses/") &&
    método === "ELIMINAR"
  ) {
    const id = path.split("/").pop();

    const s = await env.DB.prepare(`
      SELECCIONAR media_key DE statuses
      DONDE id = ? Y user_id = ?
    `).bind(id, me).first();

    if (!s) {
      return err("Estado no encontrado.", 404);
    }

    await env.DB.prepare(
      "DELETE FROM status_views WHERE status_id = ?"
    ).bind(id).run();

    await env.DB.prepare(
      "DELETE FROM status_recipients WHERE status_id = ?"
    ).bind(id).run();

    await env.DB.prepare(
      "DELETE FROM statuses WHERE id = ?"
    ).bind(id).run();

    si (s.media_key && env.MEDIA) {
      await env.MEDIA.delete(s.media_key);
      await env.DB.prepare(
        "DELETE FROM media_files WHERE media_key = ?"
      ).bind(s.media_key).run();
    }

    return json({ ok: true });
  }

  // ==========================================================
  // CARGA DE MEDIOS
  // ==========================================================

  if (path === "/api/media/upload" && method === "POST") {
    if (!env.MEDIA) {
      return err("Falta el enlace R2 MEDIA.", 500);
    }

    const tipo = (
      req.headers.get("Content-Type") ||
      "application/octet-stream"
    ).split(";")[0].trim().toLowerCase();

    const allowed =
      /^(imagen|video|audio)\//.test(tipo) ||
      tipo === "application/pdf";

    if (!allowed) {
      return err("Tipo de archivo no permitido.", 415);
    }

    const len ​​= Number(
      req.headers.get("Content-Length") || 0
    );

    si (len > MAX_UPLOAD) {
      return err("El archivo supera el límite de 25 MB.", 413);
    }

    const key = `${me}/${uid()}`;

    const resultado = await env.MEDIA.put(clave, req.body, {
      httpMetadata: { contentType: type }
    });

    await env.DB.prepare(`
      INSERTAR EN media_files(
        media_key, owner_id, content_type, size, created_at
      )
      VALORES(?,?,?,?,?)
    `).bind(
      clave,
      yo,
      tipo,
      result.size || len,
      ahora()
    ).run();

    return json({
      ok: verdadero,
      media_key: key,
      tamaño: result.size || longitud
    }, 201);
  }

  if (path.startsWith("/api/media/") && method === "GET") {
    const key = decodeURIComponent(
      path.slice("/api/media/".length)
    );

    if (!key) return err("Indica la clave del archivo.");

    const meta = await env.DB.prepare(`
      SELECCIONAR * DE media_files DONDE media_key = ?
    `).bind(key).first();

    si (!meta || !env.MEDIA) {
      return err("Archivo no encontrado.", 404);
    }

    const owned = meta.owner_id === me;

    const shared = await env.DB.prepare(`
      SELECCIONAR 1
      Desde mensajes m
      UNIRSE a la conversación de los miembros cm
        ON cm.conversation_id = m.conversation_id
      DONDE m.media_key = ?
        Y cm.user_id = ?
        Y m.deleted_at ES NULO

      UNIÓN

      SELECCIONAR 1
      DE estados s
      DONDE s.media_key = ?
        Y s.expires_at > ?
        Y (
          s.user_id = ?
          O s.privacy = 'todos'
          O (
            s.privacy = 'contacts'
            Y EXISTE (
              SELECCIONE 1 DE contactos c
              DONDE c.user_id = s.user_id
                Y c.contact_id = ?
            )
          )
          O (
            s.privacy = 'selected'
            Y EXISTE (
              SELECCIONAR 1 DE status_recipients sr
              DONDE sr.status_id = s.id
                Y sr.user_id = ?
            )
          )
        )
      LÍMITE 1
    `).bind(
      clave, yo,
      clave, ahora(), yo, yo, yo
    ).first();

    si (!propiedad && !compartido) {
      return err("No tienes permiso para ver este archivo.", 403);
    }

    return await serveMedia(env, key);
  }

  // ==========================================================
  // SUSCRIPCIONES PUSH
  // ==========================================================

  if (path === "/api/push/subscribe" && method === "POST") {
    const b = await body(req);
    const s = b.subscription || b;

    si (!s.endpoint || !s.keys?.p256dh || !s.keys?.auth) {
      return err("Suscripción push inválida.");
    }

    await env.DB.prepare(`
      INSERTAR O REEMPLAZAR EN push_subscriptions(
        id, user_id, endpoint, p256dh, auth, created_at
      )
      VALORES(?,?,?,?,?,?)
    `).bind(
      uid(),
      yo,
      s.endpoint,
      s.keys.p256dh,
      s.keys.auth,
      ahora()
    ).run();

    return json({
      ok: verdadero,
      guardado: verdadero,
      aviso: "Suscripción guardada. El envío de notificaciones requiere configurar claves VAPID."
    });
  }

  // ==========================================================
  // ELIMINAR CUENTA
  // ==========================================================

  si (ruta === "/api/account" && método === "DELETE") {
    const b = await body(req);

    si (
      !b.password ||
      await passwordHash(
        Cadena(b.password),
        user.password_salt
      ) !== user.password_hash
    ) {
      return err("Contraseña incorrecta.", 403);
    }

    const files = await env.DB.prepare(`
      SELECCIONAR media_key DE media_files DONDE owner_id = ?
    `).bind(me).all();

    para (const f de files.results || []) {
      if (env.MEDIA) {
        await env.MEDIA.delete(f.media_key);
      }
    }

    await env.DB.prepare(
      "ELIMINAR DE sesiones DONDE user_id = ?"
    ).bind(me).run();

    await env.DB.prepare(
      "DELETE FROM contacts WHERE user_id = ? OR contact_id = ?"
    ).bind(me, me).run();

    await env.DB.prepare(
      "DELETE FROM blocks WHERE user_id = ? OR blocked_id = ?"
    ).bind(me, me).run();

    await env.DB.prepare(`
      ELIMINAR DE status_views
      DONDE viewer_id = ?
         O status_id EN (SELECT id FROM statuses WHERE user_id = ?)
    `).bind(me, me).run();

    await env.DB.prepare(`
      ELIMINAR DE status_recipients
      DONDE user_id = ?
         O status_id EN (SELECT id FROM statuses WHERE user_id = ?)
    `).bind(me, me).run();

    await env.DB.prepare(
      "DELETE FROM statuses WHERE user_id = ?"
    ).bind(me).run();

    await env.DB.prepare(
      "DELETE FROM push_subscriptions WHERE user_id = ?"
    ).bind(me).run();

    await env.DB.prepare(`
      ELIMINAR DE message_receipts
      DONDE user_id = ?
         O message_id EN (SELECT id FROM messages WHERE sender_id = ?)
    `).bind(me, me).run();

    await env.DB.prepare(
      "ELIMINAR DE mensajes DONDE sender_id = ?"
    ).bind(me).run();

    await env.DB.prepare(
      "DELETE FROM conversation_hides WHERE user_id = ?"
    ).bind(me).run();

    await env.DB.prepare(
      "DELETE FROM conversation_members WHERE user_id = ?"
    ).bind(me).run();

    await env.DB.prepare(
      "ELIMINAR DE users DONDE id = ?"
    ).bind(me).run();

    await env.DB.prepare(
      "DELETE FROM media_files WHERE owner_id = ?"
    ).bind(me).run();

    return json({ ok: true });
  }

  return err("Ruta no encontrada.", 404);
}

// ============================================================
// OBJETO DURADERO - CHAT EN TIEMPO REAL
// ============================================================

exportar clase ChatRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request) {
    const url = nueva URL(solicitud.url);

    si (
      url.pathname === "/broadcast" &&
      request.method === "POST"
    ) {
      const evento = esperar solicitud.json();
      const datos = JSON.stringify(evento);

      para (const ws de this.ctx.getWebSockets()) {
        try {
          ws.send(data);
        } catch {}
      }

      return new Response("ok");
    }

    si (
      url.pathname === "/connect" &&
      request.headers.get("Upgrade") === "websocket"
    ) {
      const pair = new WebSocketPair();
      const [cliente, servidor] = Object.values(pair);

      this.ctx.acceptWebSocket(servidor);

      servidor.send(JSON.stringify({
        tipo: "conectado"
      }));

      devolver nueva Respuesta(null, {
        estado: 101,
        webSocket: cliente
      });
    }

    return new Response("No encontrado", { status: 404 });
  }
}

// ============================================================
// PUNTO DE ENTRADA DEL TRABAJADOR
// ============================================================

export default {
  async fetch(request, env, ctx) {
    try {
      const url = nueva URL(solicitud.url);

      si (
        url.pathname === "/api/realtime" &&
        request.headers.get("Upgrade") === "websocket"
      ) {
        await ensureSchema(env);

        if (!env.CHAT) {
          return err("Falta el enlace Durable Object CHAT.", 500);
        }

        const usuario = await auth(solicitud, env);

        if (!user) {
          return err("No autorizado.", 401);
        }

        const conversación =
          url.searchParams.get("conversation");

        si (
          ¡conversación!
          !await isMember(env, conversation, user.id)
        ) {
          return err("No tienes acceso.", 403);
        }

        const id = env.CHAT.idFromName(
          "conversación:" + conversación
        );

        return env.CHAT.get(id).fetch(
          "https://chat.internal/connect",
          {
            encabezados: { Upgrade: "websocket" }
          }
        );
      }

      return await handle(request, env);

    } capturar (e) {
      return json({
        ok: false,
        error: "Error interno del servidor.",
        detalle: Cadena(e?.mensaje || e)
      }, 500);
    }
  },

  // ==========================================================
  // LIMPIEZA PROGRAMADA
  // Solo limpia estados vencidos y sesiones expiradas.
  // ==========================================================

  async scheduled(evento, entorno, ctx) {
    await ensureSchema(env);

    const t = ahora();

    const expired = await env.DB.prepare(`
      SELECCIONAR id, media_key
      DE estados
      DONDE expires_at <= ?
    `).bind(t).all();

    para (const fila de expired.results || []) {
      if (row.media_key) {
        await env.DB.prepare(
          "DELETE FROM media_files WHERE media_key = ?"
        ).bind(row.media_key).run();

        if (env.MEDIA) {
          await env.MEDIA.delete(row.media_key);
        }
      }

      await env.DB.prepare(
        "DELETE FROM status_views WHERE status_id = ?"
      ).bind(row.id).run();

      await env.DB.prepare(
        "DELETE FROM status_recipients WHERE status_id = ?"
      ).bind(row.id).run();
    }

    await env.DB.prepare(
      "DELETE FROM statuses WHERE expires_at <= ?"
    ).bind(t).run();

    await env.DB.prepare(
      "ELIMINAR DE sesiones DONDE expires_at <= ?"
    ).bind(t).run();

    await env.DB.prepare(
      "DELETE FROM push_subscriptions WHERE created_at < ?"
    ).bind(t - 180 * DAY).run();
  }
};
