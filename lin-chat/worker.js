// LIN CHAT API - Cloudflare Worker
// Bindings required:
// D1: DB -> lin-chat-db
// R2: MEDIA -> lin-chat-media
// Durable Object: CHAT -> ChatRoom (SQLite storage)
// Secrets recommended: APP_ORIGIN (your exact app origin; optional during testing)
// This Worker creates its additional tables automatically without deleting existing data.

const CORS = {
  "Access-Control-Allow-Origin": "*", // Replace * with your exact app origin before production.
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};
const DAY = 86400;
const json = (data, status=200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type":"application/json; charset=utf-8", ...CORS }
});
const err = (message, status=400) => json({ ok:false, error:message }, status);
const now = () => Math.floor(Date.now()/1000);
const uid = () => crypto.randomUUID();
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const fromB64url = (s) => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c=>c.charCodeAt(0));
const hash = async (s) => b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const randomToken = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
const cleanUser = (u) => u && ({
  id:u.id, username:u.username, display_name:u.display_name,
  avatar_url:u.avatar_url || "", bio:u.bio || "", created_at:u.created_at
});

async function passwordHash(password, salt) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2", salt:new TextEncoder().encode(salt), iterations:210000, hash:"SHA-256"}, material, 256);
  return b64url(bits);
}
async function body(req) {
  try { return await req.json(); } catch { return {}; }
}
function bearer(req) {
  const h=req.headers.get("Authorization") || "";
  return h.startsWith("Bearer ") ? h.slice(7) : "";
}
async function auth(req, env) {
  let token=bearer(req);
  // Browser WebSocket cannot set Authorization headers; allow a query token only on realtime.
  if (!token && new URL(req.url).pathname === "/api/realtime") {
    token = new URL(req.url).searchParams.get("token") || "";
  }
  if (!token) return null;
  const tokenHash=await hash(token);
  const row=await env.DB.prepare(
    "SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?"
  ).bind(tokenHash,now()).first();
  return row || null;
}
async function createSession(user, env) {
  const token=randomToken(), tokenHash=await hash(token), t=now();
  await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)")
    .bind(tokenHash,user.id,t+30*DAY).run();
  return token;
}
async function ensureSchema(env) {
  // Safe additive setup: does not drop or overwrite existing tables.
  const statements = [
`CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, display_name TEXT NOT NULL,
 password_salt TEXT NOT NULL, password_hash TEXT NOT NULL, avatar_url TEXT DEFAULT '',
 bio TEXT DEFAULT '', created_at INTEGER NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS contacts (
 user_id TEXT NOT NULL, contact_id TEXT NOT NULL, created_at INTEGER NOT NULL,
 PRIMARY KEY(user_id,contact_id)
)`,
`CREATE TABLE IF NOT EXISTS blocks (
 user_id TEXT NOT NULL, blocked_id TEXT NOT NULL, created_at INTEGER NOT NULL,
 PRIMARY KEY(user_id,blocked_id)
)`,
`CREATE TABLE IF NOT EXISTS conversations (
 id TEXT PRIMARY KEY, type TEXT NOT NULL, title TEXT DEFAULT '', avatar_url TEXT DEFAULT '',
 created_by TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS conversation_members (
 conversation_id TEXT NOT NULL, user_id TEXT NOT NULL, role TEXT DEFAULT 'member',
 joined_at INTEGER NOT NULL, PRIMARY KEY(conversation_id,user_id)
)`,
`CREATE TABLE IF NOT EXISTS messages (
 id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL, sender_id TEXT NOT NULL,
 kind TEXT NOT NULL DEFAULT 'text', content TEXT DEFAULT '', media_key TEXT DEFAULT '',
 created_at INTEGER NOT NULL, edited_at INTEGER, deleted_at INTEGER
)`,
`CREATE TABLE IF NOT EXISTS message_receipts (
 message_id TEXT NOT NULL, user_id TEXT NOT NULL, delivered_at INTEGER, read_at INTEGER,
 PRIMARY KEY(message_id,user_id)
)`,
`CREATE TABLE IF NOT EXISTS statuses (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, media_key TEXT DEFAULT '',
 text TEXT DEFAULT '', created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
 privacy TEXT NOT NULL DEFAULT 'contacts'
)`,
`CREATE TABLE IF NOT EXISTS status_views (
 status_id TEXT NOT NULL, viewer_id TEXT NOT NULL, viewed_at INTEGER NOT NULL,
 PRIMARY KEY(status_id,viewer_id)
)`,
`CREATE TABLE IF NOT EXISTS push_subscriptions (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL, endpoint TEXT NOT NULL,
 p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at INTEGER NOT NULL
)`,
`CREATE TABLE IF NOT EXISTS media_files (
 media_key TEXT PRIMARY KEY, owner_id TEXT NOT NULL, content_type TEXT NOT NULL,
 size INTEGER NOT NULL, created_at INTEGER NOT NULL
)`,
`CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id,created_at)`,
`CREATE INDEX IF NOT EXISTS idx_status_expiry ON statuses(expires_at)`,
`CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at)`
  ];
  for (const sql of statements) await env.DB.prepare(sql).run();
  // Additive migration for the original users table created in the first setup.
  const userCols = await env.DB.prepare("PRAGMA table_info(users)").all();
  if (!(userCols.results || []).some(col => col.name === "bio")) {
    await env.DB.prepare("ALTER TABLE users ADD COLUMN bio TEXT DEFAULT ''").run();
  }
}
async function isMember(env, conversationId, userId) {
  return !!(await env.DB.prepare("SELECT 1 FROM conversation_members WHERE conversation_id=? AND user_id=?")
    .bind(conversationId,userId).first());
}
async function blockedEitherWay(env, a, b) {
  return !!(await env.DB.prepare("SELECT 1 FROM blocks WHERE (user_id=? AND blocked_id=?) OR (user_id=? AND blocked_id=?)")
    .bind(a,b,b,a).first());
}
async function broadcast(env, conversationId, event) {
  if (!env.CHAT) return;
  const id=env.CHAT.idFromName("conversation:"+conversationId);
  const stub=env.CHAT.get(id);
  await stub.fetch("https://chat.internal/broadcast", {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(event)
  });
}
async function handle(req, env, ctx) {
  const url=new URL(req.url), path=url.pathname, method=req.method;
  if (method==="OPTIONS") return new Response(null,{headers:CORS});
  await ensureSchema(env);

  if (path==="/api/health" && method==="GET")
    return json({ok:true,service:"LIN CHAT API",time:now(),database:!!env.DB,media:!!env.MEDIA,realtime:!!env.CHAT});

  if (path==="/api/register" && method==="POST") {
    const b=await body(req);
    const display=(b.display_name||b.name||"").trim().slice(0,40);
    const password=String(b.password||"");
    if (display.length<2 || password.length<8) return err("Escribe un nombre y una contraseña de al menos 8 caracteres.");
    const salt=randomToken();
    const pwh=await passwordHash(password,salt);
    let username="";
    for(let i=0;i<8;i++){
      username="lin_"+Math.floor(1000+Math.random()*9000)+Math.random().toString(36).slice(2,5);
      try {
        await env.DB.prepare("INSERT INTO users(id,username,display_name,password_salt,password_hash,created_at) VALUES(?,?,?,?,?,?)")
          .bind(uid(),username,display,salt,pwh,now()).run();
        break;
      } catch(e) { if(i===7) throw e; }
    }
    const user=await env.DB.prepare("SELECT * FROM users WHERE username=?").bind(username).first();
    const token=await createSession(user,env);
    return json({ok:true,token,user:cleanUser(user)},201);
  }

  if (path==="/api/login" && method==="POST") {
    const b=await body(req), username=String(b.username||"").trim().replace(/^@/,"").toLowerCase();
    const user=await env.DB.prepare("SELECT * FROM users WHERE lower(username)=?").bind(username).first();
    if(!user || await passwordHash(String(b.password||""),user.password_salt)!==user.password_hash)
      return err("Usuario o contraseña incorrectos.",401);
    const token=await createSession(user,env);
    return json({ok:true,token,user:cleanUser(user)});
  }

  const user=await auth(req,env);
  if (path==="/api/me" && method==="GET") return user ? json({ok:true,user:cleanUser(user)}) : err("No autorizado.",401);
  if (path==="/api/logout" && method==="POST") {
    const token=bearer(req); if(token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await hash(token)).run();
    return json({ok:true});
  }
  if(!user) return err("Inicia sesión para continuar.",401);
  const me=user.id;

  if(path==="/api/profile" && method==="PATCH") {
    const b=await body(req);
    const name=String(b.display_name||"").trim().slice(0,40), bio=String(b.bio||"").slice(0,160);
    if(name.length<2) return err("El nombre debe tener al menos 2 caracteres.");
    await env.DB.prepare("UPDATE users SET display_name=?,bio=? WHERE id=?").bind(name,bio,me).run();
    return json({ok:true,user:cleanUser(await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(me).first())});
  }

  if(path==="/api/users/search" && method==="GET") {
    const q=(url.searchParams.get("username")||"").trim().replace(/^@/,"").toLowerCase();
    if(q.length<3) return err("Escribe al menos 3 caracteres.");
    const found=await env.DB.prepare("SELECT id,username,display_name,avatar_url,bio FROM users WHERE lower(username) LIKE ? AND id<>? LIMIT 20")
      .bind("%"+q+"%",me).all();
    return json({ok:true,users:found.results||[]});
  }

  if(path==="/api/contacts" && method==="GET") {
    const r=await env.DB.prepare(`SELECT u.id,u.username,u.display_name,u.avatar_url,u.bio,c.created_at
      FROM contacts c JOIN users u ON u.id=c.contact_id WHERE c.user_id=? ORDER BY u.display_name`).bind(me).all();
    return json({ok:true,contacts:r.results||[]});
  }
  if(path==="/api/contacts" && method==="POST") {
    const b=await body(req), target=await env.DB.prepare("SELECT id FROM users WHERE username=?")
      .bind(String(b.username||"").replace(/^@/,"").toLowerCase()).first();
    if(!target || target.id===me) return err("No se encontró ese usuario.");
    if(await blockedEitherWay(env,me,target.id)) return err("No se puede agregar este contacto.");
    await env.DB.prepare("INSERT OR IGNORE INTO contacts(user_id,contact_id,created_at) VALUES(?,?,?)")
      .bind(me,target.id,now()).run();
    return json({ok:true});
  }
  if(path.startsWith("/api/contacts/") && method==="DELETE") {
    const id=path.split("/").pop();
    await env.DB.prepare("DELETE FROM contacts WHERE user_id=? AND contact_id=?").bind(me,id).run();
    return json({ok:true});
  }

  if(path==="/api/blocks" && method==="GET") {
    const r=await env.DB.prepare("SELECT u.id,u.username,u.display_name,u.avatar_url FROM blocks b JOIN users u ON u.id=b.blocked_id WHERE b.user_id=?")
      .bind(me).all();
    return json({ok:true,blocks:r.results||[]});
  }
  if(path==="/api/blocks" && method==="POST") {
    const b=await body(req), target=await env.DB.prepare("SELECT id FROM users WHERE username=?")
      .bind(String(b.username||"").replace(/^@/,"").toLowerCase()).first();
    if(!target) return err("Usuario no encontrado.");
    await env.DB.prepare("INSERT OR IGNORE INTO blocks(user_id,blocked_id,created_at) VALUES(?,?,?)").bind(me,target.id,now()).run();
    await env.DB.prepare("DELETE FROM contacts WHERE (user_id=? AND contact_id=?) OR (user_id=? AND contact_id=?)")
      .bind(me,target.id,target.id,me).run();
    return json({ok:true});
  }
  if(path.startsWith("/api/blocks/") && method==="DELETE") {
    await env.DB.prepare("DELETE FROM blocks WHERE user_id=? AND blocked_id=?").bind(me,path.split("/").pop()).run();
    return json({ok:true});
  }

  if(path==="/api/conversations" && method==="GET") {
    const r=await env.DB.prepare(`SELECT c.*, cm.role,
      (SELECT content FROM messages m WHERE m.conversation_id=c.id AND m.deleted_at IS NULL ORDER BY m.created_at DESC LIMIT 1) last_message,
      (SELECT created_at FROM messages m WHERE m.conversation_id=c.id AND m.deleted_at IS NULL ORDER BY m.created_at DESC LIMIT 1) last_at
      FROM conversations c JOIN conversation_members cm ON cm.conversation_id=c.id
      WHERE cm.user_id=? ORDER BY COALESCE(last_at,c.updated_at) DESC`).bind(me).all();
    return json({ok:true,conversations:r.results||[]});
  }
  if(path==="/api/conversations" && method==="POST") {
    const b=await body(req), type=b.type==="group"?"group":"private";
    const members=Array.isArray(b.members)?[...new Set(b.members.filter(x=>typeof x==="string"))]:[];
    if(type==="private" && members.length!==1) return err("Para un chat privado indica un único usuario.");
    if(type==="group" && (members.length<1 || members.length>99)) return err("Un grupo necesita entre 1 y 99 integrantes.");
    if(type==="private" && await blockedEitherWay(env,me,members[0])) return err("No puedes iniciar este chat.");
    const id=uid(), t=now(), title=String(b.title||"").trim().slice(0,60);
    await env.DB.prepare("INSERT INTO conversations(id,type,title,avatar_url,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?)")
      .bind(id,type,title,String(b.avatar_url||""),me,t,t).run();
    await env.DB.prepare("INSERT INTO conversation_members(conversation_id,user_id,role,joined_at) VALUES(?,?,?,?)")
      .bind(id,me,"admin",t).run();
    for(const member of members) {
      const exists=await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(member).first();
      if(!exists) return err("Uno de los integrantes no existe.");
      await env.DB.prepare("INSERT OR IGNORE INTO conversation_members(conversation_id,user_id,role,joined_at) VALUES(?,?,?,?)")
        .bind(id,member,type==="group"?"member":"member",t).run();
    }
    return json({ok:true,conversation:{id,type,title,created_at:t}},201);
  }

  const convMatch=path.match(/^\/api\/conversations\/([^/]+)$/);
  if(convMatch && method==="GET") {
    const id=convMatch[1]; if(!await isMember(env,id,me)) return err("Conversación no encontrada.",404);
    const c=await env.DB.prepare("SELECT * FROM conversations WHERE id=?").bind(id).first();
    const m=await env.DB.prepare(`SELECT u.id,u.username,u.display_name,u.avatar_url,cm.role
      FROM conversation_members cm JOIN users u ON u.id=cm.user_id WHERE cm.conversation_id=?`).bind(id).all();
    return json({ok:true,conversation:c,members:m.results||[]});
  }
  if(convMatch && method==="PATCH") {
    const id=convMatch[1], b=await body(req);
    const role=await env.DB.prepare("SELECT role FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(id,me).first();
    const c=await env.DB.prepare("SELECT type FROM conversations WHERE id=?").bind(id).first();
    if(!role || !c || c.type!=="group" || role.role!=="admin") return err("Solo un administrador del grupo puede modificarlo.",403);
    await env.DB.prepare("UPDATE conversations SET title=?,avatar_url=?,updated_at=? WHERE id=?")
      .bind(String(b.title||"").trim().slice(0,60),String(b.avatar_url||""),now(),id).run();
    return json({ok:true});
  }
  const memberMatch=path.match(/^\/api\/conversations\/([^/]+)\/members$/);
  if(memberMatch && method==="POST") {
    const id=memberMatch[1], b=await body(req), target=String(b.user_id||"");
    const admin=await env.DB.prepare("SELECT role FROM conversation_members WHERE conversation_id=? AND user_id=?").bind(id,me).first();
    const c=await env.DB.prepare("SELECT type FROM conversations WHERE id=?").bind(id).first();
    if(!admin || admin.role!=="admin" || !c || c.type!=="group") return err("No tienes permisos.",403);
    if(!(await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(target).first())) return err("Usuario no encontrado.");
    await env.DB.prepare("INSERT OR IGNORE INTO conversation_members(conversation_id,user_id,role,joined_at) VALUES(?,?,?,?)")
      .bind(id,target,"member",now()).run();
    return json({ok:true});
  }

  const msgsMatch=path.match(/^\/api\/conversations\/([^/]+)\/messages$/);
  if(msgsMatch && method==="GET") {
    const id=msgsMatch[1]; if(!await isMember(env,id,me)) return err("No tienes acceso.",403);
    const before=Number(url.searchParams.get("before")||now()+1), limit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)));
    const r=await env.DB.prepare(`SELECT m.*,u.username,u.display_name,u.avatar_url,
      (SELECT delivered_at FROM message_receipts WHERE message_id=m.id AND user_id=? ) delivered_at,
      (SELECT read_at FROM message_receipts WHERE message_id=m.id AND user_id=? ) read_at
      FROM messages m JOIN users u ON u.id=m.sender_id
      WHERE m.conversation_id=? AND m.deleted_at IS NULL AND m.created_at<?
      ORDER BY m.created_at DESC LIMIT ?`).bind(me,me,id,before,limit).all();
    return json({ok:true,messages:(r.results||[]).reverse()});
  }
  if(msgsMatch && method==="POST") {
    const id=msgsMatch[1]; if(!await isMember(env,id,me)) return err("No tienes acceso.",403);
    const b=await body(req), kind=["text","image","video","audio","sticker","file"].includes(b.kind)?b.kind:"text";
    const content=String(b.content||"").slice(0,10000), mediaKey=String(b.media_key||"");
    if(!content && !mediaKey) return err("El mensaje está vacío.");
    const members=await env.DB.prepare("SELECT user_id FROM conversation_members WHERE conversation_id=? AND user_id<>?")
      .bind(id,me).all();
    for(const m of members.results||[]) if(await blockedEitherWay(env,me,m.user_id)) return err("No puedes enviar mensajes a este contacto.");
    const mid=uid(), t=now();
    await env.DB.prepare("INSERT INTO messages(id,conversation_id,sender_id,kind,content,media_key,created_at) VALUES(?,?,?,?,?,?,?)")
      .bind(mid,id,me,kind,content,mediaKey,t).run();
    for(const m of members.results||[]) await env.DB.prepare("INSERT OR IGNORE INTO message_receipts(message_id,user_id) VALUES(?,?)").bind(mid,m.user_id).run();
    await env.DB.prepare("UPDATE conversations SET updated_at=? WHERE id=?").bind(t,id).run();
    const message={id:mid,conversation_id:id,sender_id:me,kind,content,media_key:mediaKey,created_at:t};
    await broadcast(env,id,{type:"message",message});
    return json({ok:true,message},201);
  }

  const receiptMatch=path.match(/^\/api\/messages\/([^/]+)\/(delivered|read)$/);
  if(receiptMatch && method==="POST") {
    const [,mid,kind]=receiptMatch;
    const msg=await env.DB.prepare("SELECT conversation_id FROM messages WHERE id=?").bind(mid).first();
    if(!msg || !await isMember(env,msg.conversation_id,me)) return err("Mensaje no encontrado.",404);
    const col=kind==="read"?"read_at":"delivered_at";
    await env.DB.prepare(`UPDATE message_receipts SET ${col}=COALESCE(${col},?) WHERE message_id=? AND user_id=?`).bind(now(),mid,me).run();
    if(kind==="read") await broadcast(env,msg.conversation_id,{type:"receipt",message_id:mid,user_id:me,read_at:now()});
    return json({ok:true});
  }
  if(path.startsWith("/api/messages/") && method==="DELETE") {
    const id=path.split("/").pop(), msg=await env.DB.prepare("SELECT * FROM messages WHERE id=?").bind(id).first();
    if(!msg || msg.sender_id!==me) return err("Solo puedes borrar tus propios mensajes.",403);
    await env.DB.prepare("UPDATE messages SET deleted_at=? WHERE id=?").bind(now(),id).run();
    await broadcast(env,msg.conversation_id,{type:"message_deleted",message_id:id});
    return json({ok:true});
  }

    if(path==="/api/media/" && method==="GET") return err("Indica la clave del archivo.");
