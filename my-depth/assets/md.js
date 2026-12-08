/* MY DEPTH 상세 페이지 · 보일 때만 영상 재생, 영상 챕터, 전후 비교 */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // 화면에 들어온 data-auto 영상만 재생
  var autos = $$("video[data-auto]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { v.preload = "auto"; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.35 });
    autos.forEach(function (v) { io.observe(v); });
  }

  // 브레이크다운 영상 챕터
  var chap = $("[data-chap]");
  if (chap) {
    var film = chap.previousElementSibling.querySelector("video");
    chap.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      film.preload = "auto"; film.currentTime = +b.dataset.t; film.play();
      $$("button", chap).forEach(function (x) { x.classList.toggle("on", x === b); });
    });
  }

  // 전후 비교 슬라이더 + 깊이 탭
  var cmp = $("[data-compare]");
  if (cmp) {
    var range = $("input", cmp), oldI = $("[data-old]", cmp), newI = $("[data-new]", cmp);
    range.addEventListener("input", function () { cmp.style.setProperty("--x", range.value + "%"); });
    $$("[data-cmp]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.cmp;
        newI.src = "assets/img/ba_" + k + "_new.webp";
        oldI.src = "assets/img/ba_" + k + "_old.webp";
        $$("[data-cmp]").forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      });
    });
  }
})();
