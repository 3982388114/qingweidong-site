// 涛涛 AI 低价代充 — 后端核心逻辑（Cloudflare Pages Functions + KV）
// KV binding 名：SHOP_KV。后台密码：env.ADMIN_PASSWORD（默认 admin123，务必改）。

export const DEFAULT_PRODUCTS = [
  { id: "chatgpt-plus", brand: "ChatGPT", tier: "Plus", price: 129, mark: "C", detail: "GPT-4o · 月度订阅", active: true },
  { id: "chatgpt-pro", brand: "ChatGPT", tier: "Pro", price: 1399, mark: "C", detail: "Pro · 高阶额度", active: true },
  { id: "claude-pro", brand: "Claude", tier: "Pro", price: 159, mark: "A", detail: "Sonnet · 月度订阅", active: true },
  { id: "claude-max-5x", brand: "Claude", tier: "Max 5x", price: 799, mark: "A", detail: "Max · 5x 使用额度", active: true },
  { id: "claude-max-20x", brand: "Claude", tier: "Max 20x", price: 1549, mark: "A", detail: "Max · 20x 使用额度", active: true },
  { id: "gemini-pro", brand: "Gemini", tier: "Pro", price: 119, mark: "G", detail: "Pro · AI 生产力", active: true },
  { id: "gemini-ultra", brand: "Gemini", tier: "Ultra", price: 1599, mark: "G", detail: "Ultra · 顶级模型", active: true },
  { id: "supergrok", brand: "SuperGrok", tier: "SuperGrok", price: 129, mark: "X", detail: "SuperGrok · 月度订阅", active: true }
];

export const DEFAULT_SETTINGS = {
  announcement: "下单后人工处理，通常 10 分钟内完成开通；高峰期会顺延。",
  wechatQr: "",
  alipayQr: ""
};

export const STATUSES = ["待付款", "已付款待确认", "已确认待发货", "已发货", "已关闭"];

const ORDER_ALPHABET = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function makeOrderNo(now = new Date()) {
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((v) => String(v).padStart(2, "0")).join("");
  const values = new Uint32Array(12);
  crypto.getRandomValues(values);
  const random = Array.from(values, (v) => ORDER_ALPHABET[v % 32]).join("");
  return `${date}-${random}`;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function normalize(v) { return String(v || "").trim().toLowerCase(); }

async function getJSON(kv, key, fallback) {
  const raw = await kv.get(key);
  if (!raw) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

async function getProducts(kv) {
  const saved = await getJSON(kv, "products", null);
  if (!saved) return structuredClone(DEFAULT_PRODUCTS);
  return DEFAULT_PRODUCTS.map((p) => ({ ...p, ...(saved[p.id] || {}) }));
}

async function getSettings(kv) {
  return { ...DEFAULT_SETTINGS, ...(await getJSON(kv, "settings", {})) };
}

async function getOrder(kv, id) {
  return getJSON(kv, `order:${id}`, null);
}

async function saveOrder(kv, order) {
  await kv.put(`order:${order.id}`, JSON.stringify(order));
}

function publicOrder(order) {
  return {
    id: order.id, productId: order.productId, productName: order.productName,
    brand: order.brand, tier: order.tier, price: order.price,
    status: order.status, cardKey: order.cardKey || "",
    createdAt: order.createdAt, updatedAt: order.updatedAt
  };
}

async function requireAdmin(request, env) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return false;
  const record = await getJSON(env.SHOP_KV, `token:${token}`, null);
  return Boolean(record && record.expiresAt > Date.now());
}

export async function handleApi(request, env) {
  if (!env || !env.SHOP_KV) {
    return json({ ok: false, error: "后端未配置：请在 Cloudflare Pages 后台创建 KV namespace 并绑定为 SHOP_KV（见 DEPLOY-NOTES.md）" }, 503);
  }
  const kv = env.SHOP_KV;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/api";
  const method = request.method.toUpperCase();
  let body = {};
  if (method === "POST") {
    try { body = await request.json(); } catch { return json({ ok: false, error: "请求格式错误" }, 400); }
  }

  // 商品 + 设置（公开）
  if (path === "/api/products" && method === "GET") {
    return json({ ok: true, products: await getProducts(kv), settings: await getSettings(kv) });
  }

  // 下单
  if (path === "/api/orders" && method === "POST") {
    const email = String(body.email || "").trim();
    const contact = String(body.contact || "").trim();
    const remark = String(body.remark || "").trim().slice(0, 500);
    if (!email.includes("@") || !contact) return json({ ok: false, error: "请填写有效邮箱和联系方式" }, 400);
    const products = await getProducts(kv);
    const product = products.find((p) => p.id === body.productId && p.active);
    if (!product) return json({ ok: false, error: "该套餐已下架" }, 400);
    const now = new Date().toISOString();
    const order = {
      id: makeOrderNo(), createdAt: now, updatedAt: now,
      productId: product.id, productName: `${product.brand} · ${product.tier}`,
      brand: product.brand, tier: product.tier, price: Math.round((Number(product.price) + (1 + Math.floor(Math.random()*99))/100) * 100) / 100,
      email, contact, remark, status: "待付款", cardKey: ""
    };
    await saveOrder(kv, order);
    const index = await getJSON(kv, "orders:index", []);
    index.unshift(order.id);
    await kv.put("orders:index", JSON.stringify(index.slice(0, 2000)));
    return json({ ok: true, order: publicOrder(order) });
  }

  // 查单
  if (path === "/api/orders/query" && method === "POST") {
    const order = await getOrder(kv, String(body.orderId || "").trim().toUpperCase());
    if (!order || normalize(order.contact) !== normalize(body.contact)) {
      return json({ ok: false, error: "未找到匹配订单，请核对订单号和联系方式" }, 404);
    }
    return json({ ok: true, order: publicOrder(order) });
  }

  // 我已付款
  if (path === "/api/orders/paid" && method === "POST") {
    const order = await getOrder(kv, String(body.orderId || "").trim().toUpperCase());
    if (!order || normalize(order.contact) !== normalize(body.contact)) {
      return json({ ok: false, error: "未找到匹配订单" }, 404);
    }
    if (order.status === "待付款") {
      order.status = "已付款待确认";
      order.updatedAt = new Date().toISOString();
      await saveOrder(kv, order);
    }
    return json({ ok: true, order: publicOrder(order) });
  }


  // V免签监控回调：GET /api/vmq/appHeart 与 /api/vmq/appPush
  if ((path === "/api/vmq/appHeart" || path === "/api/vmq/appPush") && method === "GET") {
    const key = env.VMQ_KEY || "";
    if (!key) return json({ ok: false, error: "VMQ_KEY 未配置" }, 503);
    const t = url.searchParams.get("t") || "";
    const sign = (url.searchParams.get("sign") || "").toLowerCase();
    const md5 = async (str) => {
      const buf = await crypto.subtle.digest("MD5", new TextEncoder().encode(str)).catch(() => null);
      if (!buf) return "";
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
    };
    if (path.endsWith("appHeart")) {
      if (sign !== await md5(t + key)) return json({ ok: false }, 401);
      await kv.put("vmq:heart", new Date().toISOString());
      return json({ ok: true });
    }
    const type = url.searchParams.get("type") || "";
    const price = url.searchParams.get("price") || "";
    if (sign !== await md5(type + price + t + key)) return json({ ok: false }, 401);
    const amount = Math.round(Number(price) * 100) / 100;
    const index = await getJSON(kv, "orders:index", []);
    for (const id of index.slice(0, 100)) {
      const order = await getOrder(kv, id);
      if (order && (order.status === "待付款" || order.status === "已付款待确认") && Math.abs(order.price - amount) < 0.001) {
        order.status = "已确认待发货";
        order.paidVia = type === "1" ? "wechat" : "alipay";
        order.updatedAt = new Date().toISOString();
        await saveOrder(kv, order);
        return json({ ok: true, orderId: order.id });
      }
    }
    await kv.put(`vmq:unmatched:${Date.now()}`, JSON.stringify({ type, amount, at: new Date().toISOString() }));
    return json({ ok: true, matched: false });
  }

  // 后台登录
  if (path === "/api/admin/login" && method === "POST") {
    const expected = env.ADMIN_PASSWORD || "admin123";
    if (String(body.password || "") !== expected) return json({ ok: false, error: "密码不正确" }, 401);
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    const expiresAt = Date.now() + 7 * 24 * 3600 * 1000;
    await kv.put(`token:${token}`, JSON.stringify({ expiresAt }), { expirationTtl: 7 * 24 * 3600 });
    return json({ ok: true, token });
  }

  // 以下后台接口需 token
  if (path.startsWith("/api/admin/")) {
    if (!(await requireAdmin(request, env))) return json({ ok: false, error: "未登录或登录已过期" }, 401);

    if (path === "/api/admin/orders" && method === "GET") {
      const index = await getJSON(kv, "orders:index", []);
      const orders = [];
      for (const id of index.slice(0, 200)) {
        const order = await getOrder(kv, id);
        if (order) orders.push(order);
      }
      return json({ ok: true, orders });
    }

    if (path === "/api/admin/orders/update" && method === "POST") {
      const order = await getOrder(kv, String(body.id || "").trim().toUpperCase());
      if (!order) return json({ ok: false, error: "订单不存在" }, 404);
      if (STATUSES.includes(body.status)) order.status = body.status;
      if (typeof body.cardKey === "string") order.cardKey = body.cardKey.trim();
      if (order.cardKey && order.status === "已确认待发货") order.status = "已发货";
      order.updatedAt = new Date().toISOString();
      await saveOrder(kv, order);
      return json({ ok: true, order });
    }

    if (path === "/api/admin/products" && method === "POST") {
      const saved = {};
      for (const item of Array.isArray(body.products) ? body.products : []) {
        if (!DEFAULT_PRODUCTS.some((p) => p.id === item.id)) continue;
        const price = Number(item.price);
        saved[item.id] = {
          price: Number.isFinite(price) && price >= 0 ? price : undefined,
          active: Boolean(item.active)
        };
      }
      await kv.put("products", JSON.stringify(saved));
      return json({ ok: true, products: await getProducts(kv) });
    }

    if (path === "/api/admin/settings" && method === "POST") {
      const settings = await getSettings(kv);
      if (typeof body.announcement === "string") settings.announcement = body.announcement.trim().slice(0, 500);
      if (typeof body.wechatQr === "string") settings.wechatQr = body.wechatQr.trim();
      if (typeof body.alipayQr === "string") settings.alipayQr = body.alipayQr.trim();
      await kv.put("settings", JSON.stringify(settings));
      return json({ ok: true, settings });
    }
  }

  return json({ ok: false, error: "接口不存在" }, 404);
}
