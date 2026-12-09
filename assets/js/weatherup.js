/* WEATHERUP 상세: 녹화 루프는 보일 때만 재생, 앱 미리보기 iframe은 화면 가까이 왔을 때 불러온다 */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var loops = document.querySelectorAll("video[data-loop]");
  if (loops.length && "IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting && !reduce) {
          if (v.preload === "none") v.preload = "auto";
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.25 });
    loops.forEach(function (v) { vio.observe(v); });
  }

  var phone = document.querySelector(".wu-phone[data-frame]");
  if (phone) {
    var mount = function () {
      if (phone.querySelector("iframe")) return;
      var f = document.createElement("iframe");
      f.src = phone.getAttribute("data-frame");
      f.title = "WEATHERUP 앱 미리보기";
      f.setAttribute("allow", "geolocation");
      f.setAttribute("loading", "lazy");
      phone.insertBefore(f, phone.firstChild);
    };
    if ("IntersectionObserver" in window) {
      var fio = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { mount(); fio.disconnect(); }
      }, { rootMargin: "400px 0px" });
      fio.observe(phone);
    } else {
      mount();
    }
  }
})();
