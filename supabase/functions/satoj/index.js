// SATOJ v1.3.1 · Supabase Edge Function · 서버 전용 · npm run edge 로 재생성

// server/edge.js
import { Buffer as Buffer3 } from "node:buffer";

// lib/settings.js
import { Buffer } from "node:buffer";

// lib/project.js
var projectURL = "https://gxocwezuakdzzvplhjkc.supabase.co";

// lib/settings.js
function value(name) {
  return typeof Deno !== "undefined" ? Deno.env.get(name) : process.env[name];
}
function injected(name) {
  const raw = value(name);
  if (!raw) return "";
  try {
    return JSON.parse(raw).default || "";
  } catch {
    return "";
  }
}
function setting(name) {
  if (name === "SUPABASE_URL") return value(name) || projectURL;
  if (name === "SUPABASE_SECRET_KEY")
    return injected("SUPABASE_SECRET_KEYS") || value("SUPABASE_SECRET_KEY") || value("SUPABASE_SERVICE_ROLE_KEY");
  return value(name);
}
function realtimeConfig() {
  const url = setting("SUPABASE_URL");
  const key = injected("SUPABASE_PUBLISHABLE_KEYS") || value("SUPABASE_PUBLISHABLE_KEY") || value("SUPABASE_ANON_KEY");
  if (!key || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) return null;
  if (key.startsWith("sb_publishable_")) return { url, key };
  try {
    const parts = key.split(".");
    if (parts.length !== 3) return null;
    const info = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    if (info.role === "anon" && info.iss === "supabase" && url === "https://" + info.ref + ".supabase.co")
      return { url, key };
  } catch {
  }
  return null;
}

// lib/server.js
import { randomBytes, createHash } from "node:crypto";
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
var Fault = class extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
};
var secret = () => randomBytes(32).toString("hex");
var digest = (s) => createHash("sha256").update(s).digest("hex");
var cookie = (name, value2, ttl) => `__Host-satoj_${name}=${value2}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${ttl}`;
function readCookie(req, name) {
  return (req.headers.get("cookie") || "").split(/;\s*/).find((x) => x.startsWith("__Host-satoj_" + name + "="))?.split("=")[1];
}
function site() {
  const raw = setting("SITE_URL") || (setting("VERCEL_PROJECT_PRODUCTION_URL") ? "https://" + setting("VERCEL_PROJECT_PRODUCTION_URL") : "");
  if (!/^https:\/\/[a-z0-9.-]+\/?$/i.test(raw)) throw new Fault("\uC11C\uBC84\uC758 SITE_URL\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.", 503);
  return new URL(raw).origin;
}
function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" }
  });
}
function redirect(url, ...cookies) {
  const headers = new Headers({
    location: url,
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer"
  });
  cookies.forEach((c) => headers.append("Set-Cookie", c));
  return new Response(null, { status: 303, headers });
}
var client;
function supabase() {
  const url = setting("SUPABASE_URL"), key = setting("SUPABASE_SECRET_KEY");
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !key)
    throw new Fault("Supabase \uD658\uACBD\uBCC0\uC218\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.", 503);
  return client ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
}
async function rpc(key, op, input = {}) {
  const { data, error } = await supabase().rpc("satoj_api", { p_key: key, p_op: op, p: input });
  if (error) {
    if (error.code === "P0001") {
      if (error.message.startsWith("\uC694\uCCAD\uC774 \uB108\uBB34")) throw new Fault(error.message, 429);
      if (error.message === "AUTH") throw new Fault("\uC138\uC158\uC774 \uB9CC\uB8CC\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uB85C\uADF8\uC778\uD574 \uC8FC\uC138\uC694.", 401);
      throw new Fault(error.message, 403);
    }
    if (error.code?.startsWith("22")) throw new Fault("\uB0A0\uC9DC, \uBC88\uD638 \uB4F1 \uC785\uB825 \uD615\uC2DD\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
    console.error("Supabase RPC", op, error.code || "unavailable");
    throw new Fault(
      "\uB370\uC774\uD130\uBCA0\uC774\uC2A4\uC5D0 \uC5F0\uACB0\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. Supabase \uC124\uC815\uACFC SQL \uC2E4\uD589 \uC5EC\uBD80\uB97C \uD655\uC778\uD558\uC138\uC694.",
      503
    );
  }
  return data;
}
function failure(e) {
  if (e instanceof Fault) return json({ error: e.message }, e.status);
  console.error("SATOJ", e?.name || "unexpected");
  return json({ error: "\uC694\uCCAD\uC744 \uCC98\uB9AC\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694." }, 500);
}

// server/login.js
var login_default = {
  async fetch(req) {
    try {
      if (req.method !== "GET") throw new Fault("\uD5C8\uC6A9\uB418\uC9C0 \uC54A\uB294 \uC694\uCCAD\uC785\uB2C8\uB2E4.", 405);
      const url = site();
      if (new URL(req.url).origin !== url) return redirect(url + "/api/login");
      if (!setting("DISCORD_CLIENT_ID") || !setting("DISCORD_CLIENT_SECRET"))
        return redirect("/?error=config");
      const state = secret();
      const params = new URLSearchParams({
        client_id: setting("DISCORD_CLIENT_ID"),
        redirect_uri: url + "/api/callback",
        response_type: "code",
        scope: "identify",
        state: digest(state)
      });
      return redirect("https://discord.com/oauth2/authorize?" + params, cookie("state", state, 600));
    } catch (e) {
      return failure(e);
    }
  }
};

// server/callback.js
var callback_default = {
  async fetch(req) {
    const clear = cookie("state", "", 0);
    try {
      const q = new URL(req.url).searchParams;
      const state = readCookie(req, "state");
      if (req.method !== "GET" || new URL(req.url).origin !== site() || !state || !/^[a-f0-9]{64}$/.test(state) || digest(state) !== q.get("state") || !q.get("code"))
        return redirect("/?error=cancel", clear);
      const body = new URLSearchParams({
        client_id: setting("DISCORD_CLIENT_ID"),
        client_secret: setting("DISCORD_CLIENT_SECRET"),
        grant_type: "authorization_code",
        code: q.get("code"),
        redirect_uri: site() + "/api/callback"
      });
      const token = await fetch("https://discord.com/api/v10/oauth2/token", {
        method: "POST",
        body,
        signal: AbortSignal.timeout(8e3)
      });
      if (!token.ok) return redirect("/?error=oauth", clear);
      const { access_token } = await token.json();
      if (!access_token) return redirect("/?error=oauth", clear);
      const profile = await fetch("https://discord.com/api/v10/users/@me", {
        headers: { Authorization: "Bearer " + access_token },
        signal: AbortSignal.timeout(8e3)
      });
      if (!profile.ok) return redirect("/?error=oauth", clear);
      const { id } = await profile.json();
      if (typeof id !== "string" || !/^\d{17,20}$/.test(id)) return redirect("/?error=oauth", clear);
      const session = secret();
      await rpc(digest(session), "login", { id });
      return redirect("/", clear, cookie("session", session, 86400));
    } catch (e) {
      return redirect(
        "/?error=" + (e instanceof Fault && e.status === 403 ? "denied" : "config"),
        clear
      );
    }
  }
};

// server/work.js
import { Buffer as Buffer2 } from "node:buffer";

// lib/file.js
function fileType(buf) {
  if (buf.subarray(0, 3).toString("hex") === "ffd8ff") return ["image/jpeg", "jpg"];
  if (buf.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return ["image/png", "png"];
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP")
    return ["image/webp", "webp"];
  if (buf.toString("ascii", 0, 5) === "%PDF-") return ["application/pdf", "pdf"];
  throw new Fault("JPG, PNG, WebP \uB610\uB294 PDF \uD30C\uC77C\uC744 \uC120\uD0DD\uD558\uC138\uC694.");
}

// lib/notify.js
function embed({ action, created, detail: d }) {
  const time = (t) => new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(new Date(t));
  const title = action === "edit" ? "\uBC30\uCC28 \uBCC0\uACBD" : action === "cancel" ? "\uBC30\uCC28 \uCDE8\uC18C" : "\uBC30\uCC28 \uB4F1\uB85D";
  const direction = d.direction === "back" ? "\uC0BC\uC0B0\uD130\uBBF8\uB110" : d.route === "101" ? "\uC6D4\uC1A1\uD56D" : "\uC6D4\uC1A1\uD574\uC218\uC695\uC7A5";
  const fields = [
    ["\uAE30\uC0AC\uBA85", d.name],
    ["\uCC28\uB7C9\uBC88\uD638", d.vehicle],
    ["\uBC30\uC815 \uCD9C\uBC1C \uC2DC\uAC01", time(d.time)]
  ];
  if (d.oldtime) fields.push(["\uBCC0\uACBD \uC804", d.oldcar + " \xB7 " + time(d.oldtime)]);
  if (d.reason) fields.push(["\uC0AC\uC720", d.reason]);
  return {
    username: "\uC0BC\uC0B0\uC5EC\uAC1D SATOJ",
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: `${title}  \xB7  ${d.route}\uBC88 ${direction}\uD589`,
        color: action === "cancel" ? 12792887 : action === "edit" ? 15043599 : 2189742,
        fields: fields.map(([name, value2], i) => ({
          name,
          value: String(value2).replace(/[<>`*_~|]/g, " "),
          inline: i < 3
        })),
        timestamp: created,
        footer: { text: "\uC0BC\uC0B0\uC5EC\uAC1D \uADFC\uBB34\uAD00\uB9AC\uC2DC\uC2A4\uD15C  \xB7  SATOJ" }
      }
    ]
  };
}
async function notify(hook, call) {
  let sent = false;
  try {
    const url = new URL(setting("DISCORD_WEBHOOK_URL"));
    if (url.origin !== "https://discord.com" || !/^\/api\/(v\d+\/)?webhooks\/\d+\/[\w.-]+$/.test(url.pathname))
      throw new Error("Webhook URL");
    url.searchParams.set("wait", "true");
    const r = await fetch(url, {
      method: "POST",
      redirect: "error",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(embed(hook)),
      signal: AbortSignal.timeout(5500)
    });
    sent = r.ok;
  } catch {
  }
  try {
    await call("hook_ack", { id: hook.id, result: sent ? "sent" : "failed" });
  } catch {
    return "Discord \uC804\uC1A1 \uC0C1\uD0DC\uB97C \uC800\uC7A5\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uC7AC\uC804\uC1A1 \uC804\uC5D0 Discord\uC5D0\uC11C \uD655\uC778\uD558\uC138\uC694.";
  }
  return sent ? "" : "\uBC30\uCC28\uB294 \uC800\uC7A5\uB410\uC2B5\uB2C8\uB2E4. Discord \uC804\uC1A1\uC740 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uAD00\uB9AC\uC790 \uD3EC\uD138\uC758 \uC6B4\uD589\uC815\uBCF4\uC5D0\uC11C \uC7AC\uC804\uC1A1\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.";
}

// server/work.js
import { randomUUID } from "node:crypto";
var operations = new Set(
  "read profile logout_others logout clockin clockout outbound inbound finish edit cancel incident submit file_get file_remove admin_add admin_update admin_time admin_close admin_finish admin_rate admin_bonus admin_paid admin_retry".split(
    " "
  )
);
var bucket = () => supabase().storage.from("satoj-reports");
async function upload(req, call) {
  const form = await req.formData(), file = form.get("file"), id = form.get("id");
  if (!file?.size || file.size > 3145728 || !/^[-a-f0-9]{36}$/.test(id))
    throw new Fault("\uD30C\uC77C\uC740 1\uAC1C\uB2F9 3MB\uAE4C\uC9C0 \uC62C\uB9B4 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
  await call("file_check", { id });
  const buf = Buffer2.from(await file.arrayBuffer()), [contentType, ext] = fileType(buf);
  const path = id + "/" + randomUUID() + "." + ext;
  const { error } = await bucket().upload(path, buf, { contentType, upsert: false, cacheControl: "0" });
  if (error) throw new Fault("\uC5C5\uB85C\uB4DC\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uC800\uC7A5\uACF5\uAC04\uACFC \uBC84\uD0B7 \uC124\uC815\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.", 503);
  try {
    await call("file_add", { id, path, label: file.name, bytes: file.size });
  } catch (e) {
    if (e instanceof Fault && e.status < 500) await bucket().remove([path]);
    throw e;
  }
  return json({ ok: true });
}
var work_default = {
  async fetch(req) {
    try {
      if (req.method !== "POST") throw new Fault("POST\uB9CC \uD5C8\uC6A9\uD569\uB2C8\uB2E4.", 405);
      const token = readCookie(req, "session");
      if (!token || !/^[a-f0-9]{64}$/.test(token)) throw new Fault("\uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.", 401);
      if (new URL(req.url).origin !== site() || req.headers.get("origin") !== site() || req.headers.get("x-satoj") !== "1")
        throw new Fault("\uB4F1\uB85D\uB41C \uC0AC\uC774\uD2B8 \uC8FC\uC18C\uC5D0\uC11C \uB85C\uADF8\uC778\uD574 \uC8FC\uC138\uC694.", 403);
      const key = digest(token), call = (op2, p) => rpc(key, op2, p);
      const type = req.headers.get("content-type") || "";
      if (type.startsWith("multipart/form-data")) return await upload(req, call);
      if (!type.startsWith("application/json") || Number(req.headers.get("content-length")) > 32e3)
        throw new Fault("\uC694\uCCAD \uD615\uC2DD\uC744 \uD655\uC778\uD558\uC138\uC694.");
      const text = await req.text();
      if (Buffer2.byteLength(text) > 32e3) throw new Fault("\uC694\uCCAD\uC774 \uB108\uBB34 \uD07D\uB2C8\uB2E4.", 413);
      let obj;
      try {
        obj = JSON.parse(text);
      } catch {
        throw new Fault("\uC62C\uBC14\uB978 JSON\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.");
      }
      if (!obj || Array.isArray(obj) || typeof obj !== "object")
        throw new Fault("\uC694\uCCAD \uD615\uC2DD\uC744 \uD655\uC778\uD558\uC138\uC694.");
      const { op, ...input } = obj;
      if (op === "profile" && Object.keys(input).some(
        (k) => !["nickname", "message", "photo"].includes(k) || typeof input[k] !== "string"
      ))
        throw new Fault("\uAC1C\uC778 \uD504\uB85C\uD544 \uD56D\uBAA9\uB9CC \uBCC0\uACBD\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.", 403);
      if (op === "read" && ![
        "home",
        "clock",
        "dispatch",
        "reports",
        "pay",
        "status",
        "ranking",
        "adminStaff",
        "adminPay",
        "adminTrips",
        "adminTime",
        "adminReports"
      ].includes(input.page))
        throw new Fault("\uB4F1\uB85D\uB418\uC9C0 \uC54A\uC740 \uD654\uBA74\uC785\uB2C8\uB2E4.");
      if (!operations.has(op)) throw new Fault("\uD5C8\uC6A9\uB418\uC9C0 \uC54A\uC740 \uC694\uCCAD\uC785\uB2C8\uB2E4.", 403);
      const data = await call(op, input);
      if (op === "logout") {
        const res = json({ ok: true });
        res.headers.append("Set-Cookie", cookie("session", "", 0));
        return res;
      }
      if (op === "read") {
        data.realtime = realtimeConfig();
        return json(data);
      }
      if (op === "file_get") {
        const { data: signed, error } = await bucket().createSignedUrl(data.path, 60);
        if (error) throw new Fault("\uCCA8\uBD80\uD30C\uC77C\uC744 \uC5F4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
        return json({ url: signed.signedUrl });
      }
      let warning = "";
      if (op === "file_remove") {
        const { error } = await bucket().remove([data.path]);
        if (error) warning = "\uBAA9\uB85D\uC5D0\uC11C \uC81C\uC678\uD588\uC73C\uB098 \uC800\uC7A5\uC18C \uC815\uB9AC\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uAD00\uB9AC\uC790\uC5D0\uAC8C \uBB38\uC758\uD558\uC138\uC694.";
      }
      if (data.hook) warning = await notify(data.hook, call);
      return json({ ok: true, warning, time: data.hook?.detail.time });
    } catch (e) {
      return failure(e);
    }
  }
};

// server/edge.js
function hasLoginSettings() {
  try {
    return Boolean(
      site() && /^\d{17,20}$/.test(setting("DISCORD_CLIENT_ID") || "") && setting("DISCORD_CLIENT_SECRET")?.trim()
    );
  } catch {
    return false;
  }
}
async function handleEdge(request) {
  if (request.method === "GET") {
    return json({ status: "SATOJ DEPLOYED", loginSettings: hasLoginSettings() ? "SET" : "CHECK" });
  }
  if (request.method !== "POST" || !request.headers.get("content-type")?.startsWith("application/json"))
    return json({}, 405);
  try {
    if (+request.headers.get("content-length") > 43e5) return json({}, 413);
    const raw = await request.text();
    if (raw.length > 43e5) return json({}, 413);
    const p = JSON.parse(raw);
    if (p.origin !== site()) return json({}, 403);
    if (!["login", "callback", "work"].includes(p.route)) return json({}, 400);
    const url = new URL("/api/" + p.route, site());
    const headers = new Headers();
    let response;
    if (p.route === "work") {
      if (!/^[a-f0-9]{64}$/.test(p.session || "") || typeof p.body !== "string" || typeof p.type !== "string" || p.type.length > 255)
        return json({}, 403);
      headers.set("cookie", cookie("session", p.session, 86400).split(";")[0]);
      headers.set("origin", p.origin);
      headers.set("x-satoj", "1");
      headers.set("content-type", p.type);
      response = await work_default.fetch(
        new Request(url, { method: "POST", headers, body: Buffer3.from(p.body, "base64") })
      );
      return json({
        protocol: 1,
        status: response.status,
        clear: response.headers.has("set-cookie"),
        data: await response.json()
      });
    }
    if (p.route === "callback") {
      if (!/^[a-f0-9]{64}$/.test(p.state || "") || typeof p.code !== "string" || p.code.length > 1e3 || typeof p.oauthState !== "string")
        return json({}, 400);
      headers.set("cookie", cookie("state", p.state, 600).split(";")[0]);
      url.searchParams.set("state", p.oauthState);
      url.searchParams.set("code", p.code);
      response = await callback_default.fetch(new Request(url, { headers }));
    } else response = await login_default.fetch(new Request(url));
    const all = response.headers.getSetCookie?.().join(",") || response.headers.get("set-cookie") || "";
    const token = all.match(/__Host-satoj_(?:state|session)=([a-f0-9]{64});/)?.[1];
    return json({ protocol: 1, location: response.headers.get("location"), token });
  } catch {
    return json({}, 400);
  }
}
export {
  handleEdge
};
Deno.serve(handleEdge);
