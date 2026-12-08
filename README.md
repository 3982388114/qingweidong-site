# Taotao · 个人网站

纯手写静态网站：HTML5 + CSS3 + 原生 JavaScript，无框架、无构建步骤、无外部依赖。
部署目标：Cloudflare Pages（免费计划）。当前暂定网址：`https://qingweidong.pages.dev`

> **重要：域名替换提醒**
> 本站所有 canonical、Open Graph、sitemap.xml 里用的都是暂定域名 `qingweidong.pages.dev`。
> 如果部署后 Cloudflare 分配的真实二级域名不同，正式交付前必须把全站文件中的
> `qingweidong.pages.dev` 统一查找替换成真实域名（包括 sitemap.xml 和 robots.txt），否则 SEO 配置会指向错误地址。

## 项目结构

```
personal-site/
├── index.html              首页
├── about.html              关于我
├── blog.html               文章中心（带分类筛选）
├── projects.html           项目展示
├── contact.html            联系页面
├── 404.html                404 页面（不进 sitemap）
├── robots.txt              爬虫规则（全部放行 + sitemap 地址）
├── sitemap.xml             站点地图
└── assets/
    ├── css/style.css       全站唯一样式表（暗色主题、响应式）
    ├── js/main.js          导航开关 / 文章筛选 / 滚动动画 / 页脚年份
    └── favicon.svg         网站图标
└── posts/
    ├── hello-world.html    示例文章 1（随笔）
    ├── why-static-site.html 示例文章 2（技术）
    └── learning-notes.html 示例文章 3（学习）
```

## 如何发布一篇新文章

1. 复制 `posts/` 里任意一篇文章文件，改个文件名（英文小写、用连字符，例如 `posts/my-new-post.html`）。
2. 修改新文件里的内容：
   - `<title>`、meta description、canonical、Open Graph、Twitter Card 里的标题和网址；
   - JSON-LD（BlogPosting）里的 headline、description、datePublished 和文章网址；
   - 正文标题 `<h1>`、发布日期、分类徽章、标签、正文内容；
   - 「相关文章」区块换成其他文章的链接。
3. 在 `blog.html` 的文章列表里加一张新卡片（复制现有卡片改文字即可），注意：
   - `data-category` 要和分类对应：`tech`（技术）/ `learning`（学习）/ `essay`（随笔）；
   - 如果新增了分类，记得在筛选栏加一个按钮，并在 `assets/js/main.js` 的逻辑外无需改代码（筛选按 data-category 自动工作）。
4. 在 `index.html` 的「最新文章」区更新为最近三篇（可选）。
5. 在 `sitemap.xml` 里新增一条 `<url>` 记录，`<lastmod>` 填发布日期。
6. 提交到 GitHub，Cloudflare Pages 会自动重新部署（见下）。

## 如何修改占位内容

全站搜「待编辑」和「待填写」即可定位所有占位：

- `index.html`：首页个人介绍段落；
- `about.html`：个人简介 / 技能与兴趣 / 个人经历 / 未来目标（目前全是占位框，替换成真实内容后可删除 `.placeholder` 的虚线框样式，改用普通段落）；
- `projects.html`：项目二、项目三的名称、介绍、技术标签和链接；
- `contact.html`：邮箱、GitHub、X 等联系方式（目前全部为「待填写」，**没有填任何真实账号**）；
- 站名「Taotao」出现在各页 `<title>`、导航 Logo、页脚和结构化数据里，换名时全站搜索替换即可。

## 部署到 Cloudflare Pages

> 以下步骤需要站长本人的 Cloudflare 和 GitHub 账号登录，无法代办。

1. 把本目录推送到一个 GitHub 仓库（仓库名建议 `personal-site`）。
2. 登录 Cloudflare 控制台 → Workers & Pages → Create → Pages → Connect to Git，选择该仓库。
3. 构建设置：框架预设选 **None**，构建命令留空，输出目录填 `/`（根目录），因为本站没有构建步骤。
4. 部署完成后得到 `xxx.pages.dev` 地址；**如果和暂定域名不同，记得按本文开头的提醒做全站域名替换并重新提交。**
5. 之后每次向 GitHub 推送，Pages 都会自动重新部署。
6. 也可以不用 Git：在 Pages 里选「Upload assets」，把整个 `personal-site` 文件夹打包上传，效果一样，但没有自动部署。

## 搜索引擎提交指南

> 以下每一步都需要站长本人在对应平台注册/登录账号并完成所有权验证，无法代办。
> 提交不等于立刻收录，收录与否和速度由各搜索引擎决定，不要轻信任何「保证收录」的说法。

通用准备（提交前先自查）：

- 确认 `https://你的域名/robots.txt` 能打开且没有屏蔽规则；
- 确认 `https://你的域名/sitemap.xml` 能打开；
- 确认每个页面能正常打开、HTTPS 正常。

### 1. Google Search Console

1. 打开 https://search.google.com/search-console ，用 Google 账号登录，添加资源，类型选「网址前缀」，填 `https://qingweidong.pages.dev/`。
2. 验证所有权（三选一）：
   - **HTML 文件**：下载平台给的验证文件，放到网站根目录，重新部署后点验证；
   - **HTML 标记**：把给的 meta 标签加到 `index.html` 的 `<head>` 里，重新部署后点验证；
   - **DNS**：仅适用于自有域名，pages.dev 二级域名用不了此法。
3. 验证通过后，左侧「站点地图」里提交 `sitemap.xml`。
4. 可用「网址检查」对首页请求编入索引。

### 2. Bing Webmaster Tools

1. 打开 https://www.bing.com/webmasters ，登录后添加网站（可从 Google Search Console 一键导入）。
2. 验证方法同上：HTML 文件 / meta 标签 / DNS 三选一。
3. 在「站点地图」里提交 `https://qingweidong.pages.dev/sitemap.xml`。

### 3. 百度搜索资源平台

1. 打开 https://ziyuan.baidu.com ，用百度账号登录，添加网站，协议头选 https。
2. 验证方式：文件验证（下载文件放根目录）/ HTML 标签验证 / CNAME 验证（pages.dev 二级域名用前两种）。
3. 验证后在「普通收录」里提交 sitemap 地址，或手动提交首页链接。
4. 注意：百度对新站收录较慢，且对境外托管站点的抓取可能不稳定，属正常现象。

### 4. Yandex Webmaster

1. 打开 https://webmaster.yandex.com ，登录后添加网站。
2. 验证方式：HTML 文件 / meta 标签 / DNS 三选一（二级域名用前两种）。
3. 在 Indexing → Sitemap files 里提交 `sitemap.xml`。

## 维护提示

- 改样式只动 `assets/css/style.css` 一个文件；改交互动 `assets/js/main.js`。
- 每次新增/删除页面，同步更新 `sitemap.xml`。
- 不要往页面里加来历不明的统计/广告脚本，会拖慢速度也可能引入隐私问题。
