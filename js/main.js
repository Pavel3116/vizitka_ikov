/* =========================================================
   Сайт-визитка Я. З. Хомякова — поведение страницы
   1. Мобильное меню
   2. Плавная прокрутка (запасной вариант для старых браузеров)
   3. Подсветка активного раздела в меню
   4. (появление блоков — в motion.js)
   5. Валидация и «отправка» формы (учебная, без бэкенда)
   ========================================================= */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var header = document.querySelector(".site-header");

  /* ---------- 1. Мобильное меню ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  var toggleLabel = toggle.querySelector(".visually-hidden");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    toggleLabel.textContent = open ? "Закрыть меню" : "Открыть меню";
  }

  toggle.addEventListener("click", function () {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ---------- 2. Плавная прокрутка ---------- */
  // CSS scroll-behavior: smooth делает всё сам. JS нужен как запасной вариант
  // для браузеров без его поддержки и чтобы закрывать меню и переносить фокус.
  var supportsSmooth = "scrollBehavior" in document.documentElement.style;

  function animateScrollTo(targetY, duration) {
    var startY = window.pageYOffset;
    var diff = targetY - startY;
    var start = null;
    function step(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / duration, 1);
      var eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      window.scrollTo(0, startY + diff * eased);
      if (t < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      var id = link.getAttribute("href").slice(1);
      var target = id && document.getElementById(id);
      if (!target) return;

      setMenu(false);

      if (!supportsSmooth && !reduceMotion.matches) {
        e.preventDefault();
        var offset = header ? header.offsetHeight + 16 : 0;
        var y = target.getBoundingClientRect().top + window.pageYOffset - offset;
        animateScrollTo(y, 600);
        history.pushState(null, "", "#" + id);
      }

      // Переносим фокус в раздел, чтобы клавиатура и скринридер «переехали» вместе со скроллом
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    });
  });

  /* ---------- 3. Активный пункт меню ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-link"));
  var sections = navLinks
    .map(function (a) { return document.querySelector(a.getAttribute("href")); })
    .filter(Boolean);

  if ("IntersectionObserver" in window) {
    var activeObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute("href") === "#" + entry.target.id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { activeObserver.observe(s); });
  }

  /* ---------- 4. Появление блоков ---------- */
  // Все анимации появления живут в js/motion.js (единая система движения).

  /* ---------- 5. Форма обратной связи ---------- */
  var form = document.getElementById("contact-form");
  var success = document.getElementById("form-success");
  var successName = document.getElementById("success-name");
  var resetBtn = document.getElementById("form-reset");

  var fields = {
    name: form.elements.name,
    email: form.elements.email,
    message: form.elements.message
  };

  // Человеческие тексты ошибок
  function validate(input) {
    var value = input.value.trim();

    if (input.name === "name") {
      if (!value) return "Как к вам обращаться? Напишите имя.";
      if (value.length < 2) return "Имя получилось слишком коротким, нужно хотя бы две буквы.";
    }

    if (input.name === "email") {
      if (!value) return "Укажите email, чтобы я смог ответить.";
      if (value.indexOf("@") === -1) return "В адресе не хватает знака «@». Пример: name@mail.ru";
      var parts = value.split("@");
      if (parts.length !== 2 || !parts[0]) return "Перед «@» должно быть имя ящика. Пример: name@mail.ru";
      if (!/^[^\s@]+\.[^\s@]{2,}$/.test(parts[1])) return "После «@» нужен домен с точкой, например mail.ru";
      if (/\s/.test(value)) return "В адресе не должно быть пробелов.";
    }

    if (input.name === "message") {
      if (!value) return "Напишите пару слов о том, что хотите обсудить.";
      if (value.length < 10) return "Сообщение слишком короткое, добавьте хотя бы одно предложение.";
    }

    return "";
  }

  function showError(input, text) {
    var field = input.closest(".field");
    var box = document.getElementById(input.name + "-error");
    box.textContent = text;
    field.classList.toggle("is-invalid", Boolean(text));
    input.setAttribute("aria-invalid", text ? "true" : "false");
  }

  Object.keys(fields).forEach(function (key) {
    var input = fields[key];
    // Проверяем при уходе с поля, а после первой ошибки — по мере ввода
    input.addEventListener("blur", function () {
      if (input.value.trim()) showError(input, validate(input));
    });
    input.addEventListener("input", function () {
      if (input.getAttribute("aria-invalid") === "true") showError(input, validate(input));
    });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var firstInvalid = null;
    Object.keys(fields).forEach(function (key) {
      var input = fields[key];
      var error = validate(input);
      showError(input, error);
      if (error && !firstInvalid) firstInvalid = input;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // Учебный уровень: реального бэкенда нет, показываем подтверждение на странице
    successName.textContent = fields.name.value.trim();
    form.hidden = true;
    success.hidden = false;
    success.focus();
  });

  resetBtn.addEventListener("click", function () {
    form.reset();
    Object.keys(fields).forEach(function (key) { showError(fields[key], ""); });
    success.hidden = true;
    form.hidden = false;
    fields.name.focus();
  });
})();
