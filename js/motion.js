/* =========================================================
   Слой движения сайта «Гранит». Без библиотек.
   Отключение: MOTION = false в inline-скрипте <head> или ?motion=off.
   Структура:
   1. утилиты
   2. заставка-печать и вход первого экрана
   3. появление при прокрутке (fade / words / clip)
   4. счётчики
   5. прогресс страницы и параллакс (один rAF, только когда нужно)
   6. магнитные кнопки и курсор (только мышь, без reduced-motion)
   ========================================================= */
(function () {
  "use strict";

  var root = document.documentElement;
  window.__motionReady = true;
  if (!root.classList.contains("motion")) return;   // движение выключено флагом

  /* ---------- 1. Утилиты ---------- */
  var reduce = root.classList.contains("motion-reduce");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var isMobile = window.matchMedia("(max-width: 767px)").matches;
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var setI = function (el, i) { el.style.setProperty("--i", i); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- 2. Заставка и вход первого экрана ---------- */
  $$(".hero .line-inner").forEach(setI);

  // Первая строка имени — по буквам (фамилия курсивом остаётся строкой с бликом)
  if (!reduce) {
    var c = 0;
    $$(".hero-title .line-inner:not(em)").forEach(function (line) {
      var txt = line.textContent;
      line.textContent = "";
      Array.prototype.forEach.call(txt, function (ch) {
        var sp = document.createElement("span");
        sp.className = "ch"; sp.setAttribute("aria-hidden", "true");
        sp.textContent = ch; sp.style.setProperty("--c", c++);
        line.appendChild(sp);
      });
      line.classList.add("is-split");
    });
    var em = document.querySelector(".hero-title em.line-inner");
    if (em) em.setAttribute("aria-hidden", "true");
  }

  // Проценты заставки
  var pc = document.querySelector(".intro-pc");

  function heroIn() {
    root.classList.add("intro-done");
    var heroEyebrow = document.querySelector(".hero .eyebrow");
    if (heroEyebrow) heroEyebrow.classList.add("is-in");
    $$(".hero [data-count]").forEach(function (el) { countUp(el, 400); });
  }

  var skipIntro = reduce || root.classList.contains("motion-no-intro");
  if (skipIntro) {
    // без заставки: просто входим, чуть позже первого кадра, чтобы сработали переходы
    requestAnimationFrame(function () { requestAnimationFrame(heroIn); });
  } else {
    try { sessionStorage.setItem("intro-seen", "1"); } catch (e) {}
    if (pc) {
      var t0 = performance.now();
      requestAnimationFrame(function tick(t) {
        var p = Math.min((t - t0) / 1450, 1);
        pc.textContent = Math.round(p * 100) + "%";
        if (p < 1) requestAnimationFrame(tick);
      });
    }
    // печать рисуется ~1.2 с, «прижимается», затем поднимается занавес
    setTimeout(function () { root.classList.add("intro-out"); }, 1500);
    setTimeout(heroIn, 1750);
    setTimeout(function () { root.classList.add("intro-gone"); }, 2500);
  }

  /* ---------- 3. Появление при прокрутке ---------- */
  // Слова заголовков: оборачиваем, сохраняя <em> и пробелы
  function splitWords(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement("span"); w.className = "w";
            var wi = document.createElement("span"); wi.className = "wi";
            wi.textContent = p; wi.style.setProperty("--i", i++);
            w.appendChild(wi); frag.appendChild(w);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    })(el);
  }

  $$(".section .section-title").forEach(function (h) {
    h.setAttribute("aria-label", h.textContent.replace(/\s+/g, " ").trim());
    splitWords(h);
    $$(".w", h).forEach(function (w) { w.setAttribute("aria-hidden", "true"); });
    h.setAttribute("data-m", "words");
  });

  var fadeGroups = [
    [".section .section-intro"],
    [".about-text > p"],
    [".timeline li"],
    [".contact-form .field, .contact-form .button, .form-note"],
    [".footer-brand, .footer-contacts li, .social li, .copyright"]
  ];
  fadeGroups.forEach(function (g) {
    $$(g[0]).forEach(function (el, i) { el.setAttribute("data-m", "fade"); setI(el, i); });
  });
  $$(".portrait-media").forEach(function (el) { el.setAttribute("data-m", "clip"); });
  $$(".gallery-item figure").forEach(function (el, i) {
    el.setAttribute("data-m", "clip");
    setI(el, isMobile ? 0 : i % 3);
  });

  var revealTargets = $$("[data-m], .section .eyebrow, .section [data-count]");

  if ("IntersectionObserver" in window) {
    // Элемент со шторкой clip-path: inset(100%) браузер считает невидимым,
    // поэтому следим за его родителем, а класс ставим самому элементу.
    var watchOf = function (el) { return el.getAttribute("data-m") === "clip" ? el.parentNode : el; };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target.__revealEl || e.target;
        el.classList.add("is-in");
        if (el.hasAttribute("data-count")) countUp(el, 0);
        io.unobserve(e.target);      // одноразово: после показа наблюдение снимается
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    revealTargets.forEach(function (el) { var w = watchOf(el); w.__revealEl = el; io.observe(w); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add("is-in"); });
  }

  // Клавиатура: если фокус попал в ещё не показанный блок, показываем сразу
  document.addEventListener("focusin", function (e) {
    var t = e.target.closest && e.target.closest("[data-m]");
    if (t) t.classList.add("is-in");
  });

  /* ---------- 4. Счётчики ---------- */
  function countUp(el, delay) {
    if (el.dataset.counted) return;
    el.dataset.counted = "1";
    var to = parseInt(el.dataset.count, 10);
    if (reduce || isNaN(to)) { el.textContent = el.dataset.count; return; }
    var from = parseInt(el.dataset.from || "0", 10);
    var dur = 1400, start = null;
    el.setAttribute("aria-label", String(to));
    setTimeout(function () {
      requestAnimationFrame(function step(ts) {
        if (start === null) start = ts;
        var t = clamp((ts - start) / dur, 0, 1);
        var eased = 1 - Math.pow(1 - t, 4);
        el.textContent = Math.round(from + (to - from) * eased);
        if (t < 1) requestAnimationFrame(step);
        else el.removeAttribute("aria-label");
      });
    }, delay);
    el.textContent = from;
  }

  /* ---------- 5. Прогресс и параллакс ---------- */
  var bar = document.querySelector(".scroll-progress");
  var watermark = document.querySelector(".hero-watermark");
  var portraitImg = document.querySelector(".portrait-media img");
  var parallax = [];
  if (!reduce) {
    if (watermark) parallax.push({ el: watermark, host: document.querySelector(".hero"), k: 0.18, on: true });
    if (portraitImg && !isMobile) parallax.push({ el: portraitImg, host: portraitImg.parentNode, k: -0.06, max: 18, on: false });
  }

  // параллакс считаем только для блоков на экране
  if ("IntersectionObserver" in window && parallax.length) {
    var pio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        parallax.forEach(function (p) { if (p.host === e.target) p.on = e.isIntersecting; });
      });
      requestTick();
    });
    parallax.forEach(function (p) { pio.observe(p.host); });
  }

  var ticking = false;
  function requestTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  function update() {
    ticking = false;
    var y = window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
    // в самом низу страницы показываем всё, что не успело пересечь порог
    if (max > 0 && y >= max - 2) $$("[data-m]:not(.is-in)").forEach(function (el) { el.classList.add("is-in"); });
    var vh = window.innerHeight;
    parallax.forEach(function (p) {
      if (!p.on) return;
      var r = p.host.getBoundingClientRect();
      var center = r.top + r.height / 2 - vh / 2;   // 0, когда блок по центру экрана
      var v = center * -p.k;
      if (p.max) v = clamp(v, -p.max, p.max);   // не выходим за запас масштаба
      p.el.style.setProperty("--py", v.toFixed(1) + "px");
    });
  }
  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick, { passive: true });
  update();

  /* ---------- 5b. Шапка прячется при прокрутке вниз ---------- */
  var header = document.querySelector(".site-header");
  var navEl = document.getElementById("site-nav");
  var lastY = window.pageYOffset;
  window.addEventListener("scroll", function () {
    var y = window.pageYOffset;
    var menuOpen = navEl && navEl.classList.contains("is-open");
    var focusInside = header && header.contains(document.activeElement);
    if (header) header.classList.toggle("is-hidden", y > lastY && y > 400 && !menuOpen && !focusInside);
    lastY = y;
  }, { passive: true });
  if (header) header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });

  /* ---------- 5c. Абзац проявляется по словам по мере прокрутки ---------- */
  var lead = document.querySelector(".about-text .lead");
  if (lead && !reduce) {
    // оборачиваем слова в inline-span, чтобы буквица ::first-letter продолжала работать
    var words = [];
    Array.prototype.slice.call(lead.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var sp = document.createElement("span"); sp.className = "sw"; sp.textContent = part;
        words.push(sp); frag.appendChild(sp);
      });
      n.parentNode.replaceChild(frag, n);
    });
    lead.removeAttribute("data-m");
    var leadOn = false;
    var updWords = function () {
      if (!leadOn) return;
      var r = lead.getBoundingClientRect(), vh = window.innerHeight;
      var p = clamp((vh * 0.85 - r.top) / (vh * 0.5), 0, 1);
      var k = Math.ceil(p * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle("on", i < k);
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { leadOn = es[0].isIntersecting; updWords(); }).observe(lead);
    } else { leadOn = true; }
    window.addEventListener("scroll", updWords, { passive: true });
    lead.addEventListener("focusin", function () { words.forEach(function (w) { w.classList.add("on"); }); });
  }

  /* ---------- 5d. Частицы-созвездие на первом экране ---------- */
  var cv = document.querySelector(".hero-fx");
  var hero = document.querySelector(".hero");
  if (cv && hero && !reduce && !isMobile && cv.getContext) {
    var ctx = cv.getContext("2d"), W = 0, H = 0, P = [], M = { x: -999, y: -999 }, fxOn = true, fxRun = false;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var resize = function () {
      W = cv.offsetWidth; H = cv.offsetHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      P = [];
      for (var i = 0, n = Math.min(70, (W / 16) | 0); i < n; i++) {
        P.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.4 + .4, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25 });
      }
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      M.x = e.clientX - r.left; M.y = e.clientY - r.top;
      hero.style.setProperty("--hx", M.x + "px"); hero.style.setProperty("--hy", M.y + "px");
    });
    hero.addEventListener("pointerleave", function () { M.x = M.y = -999; });
    var draw = function () {
      if (!fxOn || document.hidden) { fxRun = false; return; }   // вне экрана цикл останавливается
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i], dx = p.x - M.x, dy = p.y - M.y, ds = Math.sqrt(dx * dx + dy * dy);
        if (ds < 140 && ds > 0) { p.x += dx / ds * 1.4; p.y += dy / ds * 1.4; }
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = "rgba(184,146,90,.65)"; ctx.fill();
      }
      for (var a = 0; a < P.length; a++) for (var b = a + 1; b < P.length; b++) {
        var q = P[a], w = P[b], d = Math.hypot(q.x - w.x, q.y - w.y);
        if (d < 110) { ctx.strokeStyle = "rgba(184,146,90," + (.2 * (1 - d / 110)).toFixed(3) + ")"; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(w.x, w.y); ctx.stroke(); }
      }
      requestAnimationFrame(draw);
    };
    var startFx = function () { if (!fxRun && fxOn && !document.hidden) { fxRun = true; requestAnimationFrame(draw); } };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { fxOn = es[0].isIntersecting; startFx(); }).observe(hero);
    }
    document.addEventListener("visibilitychange", startFx);
    startFx();
  }

  // сферы: лёгкий параллакс
  var orbs = $$(".orb");
  if (orbs.length && !reduce) {
    window.addEventListener("scroll", function () {
      var y = window.pageYOffset;
      if (y > window.innerHeight * 1.5) return;
      orbs[0].style.setProperty("--oy", (y * .18).toFixed(0) + "px");
      if (orbs[1]) orbs[1].style.setProperty("--oy", (-y * .1).toFixed(0) + "px");
    }, { passive: true });
  }

  /* ---------- 6. Магнит и курсор ---------- */
  if (reduce || !finePointer) return;

  // «Скремблинг» пунктов меню: буквы перебираются и собираются в слово
  var ABC = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ";
  $$(".nav-link").forEach(function (a) {
    var node = null;
    Array.prototype.forEach.call(a.childNodes, function (n) { if (n.nodeType === 3 && n.textContent.trim()) node = n; });
    if (!node) return;
    var orig = node.textContent, iv = null;
    a.setAttribute("aria-label", orig.trim());
    a.addEventListener("mouseenter", function () {
      var k = 0; clearInterval(iv);
      iv = setInterval(function () {
        node.textContent = Array.prototype.map.call(orig, function (ch, i) {
          return i < k || ch === " " ? ch : ABC[(Math.random() * ABC.length) | 0];
        }).join("");
        if (k++ >= orig.length) { clearInterval(iv); node.textContent = orig; }
      }, 30);
    });
    a.addEventListener("mouseleave", function () { clearInterval(iv); node.textContent = orig; });
  });

  // 3D-наклон портрета
  var portrait = document.querySelector(".portrait");
  if (portrait) {
    portrait.addEventListener("pointermove", function (e) {
      var r = portrait.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      portrait.style.transform = "perspective(900px) rotateY(" + (x * 10).toFixed(2) + "deg) rotateX(" + (-y * 10).toFixed(2) + "deg)";
    });
    portrait.addEventListener("pointerleave", function () { portrait.style.transform = ""; });
  }

  // Галерея: наклон и подсветка под курсором
  $$(".gallery-item").forEach(function (li) {
    var fig = li.querySelector("figure");
    li.addEventListener("pointermove", function (e) {
      var r = li.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      fig.style.setProperty("--gx", x + "px"); fig.style.setProperty("--gy", y + "px");
      li.style.transform = "perspective(900px) rotateY(" + ((x / r.width - .5) * 6).toFixed(2) + "deg) rotateX(" + (-(y / r.height - .5) * 6).toFixed(2) + "deg) translateY(-4px)";
    });
    li.addEventListener("pointerleave", function () { li.style.transform = ""; });
  });

  // Волна от клика
  document.addEventListener("click", function (e) {
    if (e.detail === 0) return;   // клавиатурные «клики» без волны
    var r = document.createElement("span");
    r.className = "ripple"; r.setAttribute("aria-hidden", "true");
    r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
    document.body.appendChild(r);
    setTimeout(function () { r.remove(); }, 900);
  });

  // Магнитные кнопки: тянутся к курсору максимум на 8 px
  $$(".button, .social-link").forEach(function (btn) {
    var strength = btn.classList.contains("social-link") ? 0.25 : 0.18;
    btn.addEventListener("pointermove", function (e) {
      var r = btn.getBoundingClientRect();
      var dx = clamp((e.clientX - (r.left + r.width / 2)) * strength, -8, 8);
      var dy = clamp((e.clientY - (r.top + r.height / 2)) * strength, -8, 8);
      btn.style.setProperty("--mx", dx.toFixed(1) + "px");
      btn.style.setProperty("--my", dy.toFixed(1) + "px");
    });
    btn.addEventListener("pointerleave", function () {
      btn.style.setProperty("--mx", "0px");
      btn.style.setProperty("--my", "0px");
    });
  });

  // Курсор-кольцо: догоняет указатель с инерцией; системный курсор не скрываем
  var cursor = document.querySelector(".cursor");
  if (!cursor) return;
  var dot = document.querySelector(".cursor-dot");
  var tx = -100, ty = -100, cx = -100, cy = -100, running = false;
  function loop() {
    cx += (tx - cx) * 0.2;
    cy += (ty - cy) * 0.2;
    cursor.style.setProperty("--cx", cx.toFixed(1) + "px");
    cursor.style.setProperty("--cy", cy.toFixed(1) + "px");
    if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) requestAnimationFrame(loop);
    else running = false;   // догнали — цикл останавливается до следующего движения
  }
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    tx = e.clientX; ty = e.clientY;
    if (dot) { dot.style.setProperty("--dx", tx + "px"); dot.style.setProperty("--dy", ty + "px"); }
    cursor.classList.remove("is-hidden");
    cursor.classList.toggle("is-view", Boolean(e.target.closest && e.target.closest(".gallery-item")));
    var link = e.target.closest && e.target.closest("a, button, input, textarea, label");
    cursor.classList.toggle("is-link", Boolean(link));
    if (!running) { running = true; requestAnimationFrame(loop); }
  }, { passive: true });
  document.addEventListener("pointerleave", function () { cursor.classList.add("is-hidden"); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) cursor.classList.add("is-hidden"); });
})();
