// Taotao · 个人网站 — 交互脚本（原生 JS，无依赖）
(function () {
  "use strict";

  // 1) 移动端导航开关
  var toggle = document.querySelector(".nav-toggle");
  var navLinks = document.querySelector(".nav-links");
  if (toggle && navLinks) {
    toggle.addEventListener("click", function () {
      var open = navLinks.classList.toggle("open");
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    navLinks.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        navLinks.classList.remove("open");
        toggle.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // 2) 当前导航高亮
  var path = window.location.pathname;
  var page = path.substring(path.lastIndexOf("/") + 1) || "index.html";
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    var href = a.getAttribute("href") || "";
    var target = href.substring(href.lastIndexOf("/") + 1) || "index.html";
    var isPost = page !== "blog.html" && a.getAttribute("data-nav") === "blog" &&
      (path.indexOf("/posts/") !== -1);
    if (target === page || isPost) a.classList.add("active");
  });

  // 3) 文章分类筛选（blog.html）
  var filterBtns = document.querySelectorAll(".filter-btn");
  var postCards = document.querySelectorAll(".post-card");
  if (filterBtns.length && postCards.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterBtns.forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        var cat = btn.getAttribute("data-filter");
        postCards.forEach(function (card) {
          var show = cat === "all" || card.getAttribute("data-category") === cat;
          card.classList.toggle("hidden-card", !show);
        });
      });
    });
  }

  // 4) 滚动显现动画
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  // 5) 页脚年份
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
