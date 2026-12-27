# 涛涛 AI 低价代充 — 部署说明（Cloudflare Pages）

网站前端 `index.html` + 后端 `functions/api/`（Pages Functions），数据存 Cloudflare KV。
代码 push 到 main 后 Pages 自动部署，但**第一次上线前必须在 Cloudflare 后台做下面两件事**，否则下单会报「后端未配置」。

## 1. 创建 KV 并绑定 SHOP_KV

1. 打开 https://dash.cloudflare.com ，登录账号（didingng305@gmail.com）。
2. 左侧菜单 **Workers & Pages** → 上方切到 **KV** 标签（或 Storage & Databases → KV）。
3. 点 **Create namespace**，名字填 `taotao-shop`，创建。
4. 回到 **Workers & Pages**，点开 Pages 项目（taotao / qingweidong-site 对应的那个）。
5. 进 **Settings → Bindings**（旧版叫 Functions → KV namespace bindings）。
6. 点 **Add binding**，类型选 **KV namespace**：
   - Variable name（变量名）：`SHOP_KV`（必须一字不差）
   - KV namespace：选刚建的 `taotao-shop`
7. 保存。Production 和 Preview 如果分开选，两个都绑上。

## 2. 设置后台密码 ADMIN_PASSWORD

1. 同一个 Pages 项目 → **Settings → Environment variables**。
2. 点 **Add variable**：
   - Name：`ADMIN_PASSWORD`
   - Value：填一个只有自己知道的强密码（不要用默认的 admin123）
   - 类型选 **Secret / Encrypt**（如果有这个选项）
3. 保存。Production 环境要加。

## 3. 重新部署

绑定和环境变量改完后，要重新部署才生效：
- Pages 项目 → **Deployments** → 最新一条 → 右边 `...` → **Retry deployment**；
- 或者随便 push 一次代码触发新部署。

## 4. 上线验证

1. 打开 https://taotao.pvf.cc ，首页商品价格正常显示。
2. 随便下一单测试：填邮箱+联系方式 → 生成订单号 → 点「我已付款」。
3. 底部「后台」→ 用 ADMIN_PASSWORD 登录 → 订单管理里能看到这单 → 填个测试卡密保存。
4. 底部「查订单」→ 输订单号+联系方式 → 能看到状态「已发货」和卡密。
5. 验证完在后台把测试订单状态改成「已关闭」。

## 日常运营

- **收款码**：后台 → 公告设置 → 微信/支付宝收款码填图片链接（先把收款码图片传到任意图床/仓库，填直链），付款页自动展示。没填时显示「待上传收款码」。
- **改价/上下架**：后台 → 商品价格 / 上下架，保存后买家刷新即生效。
- **发货**：后台订单填卡密，状态选「已确认待发货」保存会自动变「已发货」，买家查单可见。
- **客服邮箱**：wang37@muse.ai（已写在站内）。

## 接口一览（functions/api/[[path]].js → functions/_lib/shop.js）

| 接口 | 说明 |
|---|---|
| GET /api/products | 商品列表 + 公告/收款码设置 |
| POST /api/orders | 下单 {productId,email,contact,remark} |
| POST /api/orders/query | 查单 {orderId,contact} |
| POST /api/orders/paid | 我已付款 {orderId,contact} |
| POST /api/admin/login | 后台登录 {password} → token（7 天） |
| GET /api/admin/orders | 订单列表（需 Bearer token） |
| POST /api/admin/orders/update | 改状态/填卡密 {id,status,cardKey} |
| POST /api/admin/products | 改价上下架 {products:[{id,price,active}]} |
| POST /api/admin/settings | 公告/收款码 {announcement,wechatQr,alipayQr} |

KV 里存的 key：`products`、`settings`、`orders:index`、`order:<订单号>`、`token:<token>`。
