/* LUDIBRIUM 360 뷰어: 등장방형 영상을 WebGL로 구 안쪽에 펼쳐 드래그 · 방향키로 둘러본다 */
(function () {
  "use strict";

  var box = document.querySelector("[data-walkthrough]");
  if (!box) return;
  var canvas = box.querySelector("canvas");
  var video = box.querySelector("video");
  var start = box.querySelector("[data-start]");
  var poster = box.querySelector("img");
  var section = box.parentNode;
  var ctrl = section.querySelector(".lb-ctrl");
  var play = ctrl.querySelector("[data-play]");
  var center = ctrl.querySelector("[data-center]");
  var range = ctrl.querySelector("input");
  var time = ctrl.querySelector(".t");
  var status = section.querySelector(".lb-status");
  var idle = box.querySelector(".lb-idle");
  var skipL = box.querySelector(".lb-skip.l"), skipR = box.querySelector(".lb-skip.r");
  var gl = canvas.getContext("webgl", { alpha: false, antialias: false });

  // 음악 볼륨 50%: 탐험 영상과 360 영상 모두
  video.volume = 0.5;
  document.querySelectorAll("video[data-vol]").forEach(function (v) { v.volume = 0.5; });

  function fail() {
    video.pause();
    canvas.hidden = true;
    ctrl.hidden = true;
    start.hidden = true;
    status.hidden = false;
    status.textContent = "이 브라우저에서는 360 화면을 열 수 없습니다.";
  }
  if (!gl) { fail(); return; }

  var vs = "attribute vec2 p; varying vec2 s; void main(){ s=p; gl_Position=vec4(p,0.,1.); }";
  var fs = [
    "precision highp float;",
    "varying vec2 s; uniform sampler2D tex; uniform float aspect; uniform vec2 ang;",
    "void main(){",
    "  vec3 r = normalize(vec3(s.x*aspect*0.65, s.y*0.65, 1.0));",
    "  float ps = sin(ang.y), pc = cos(ang.y);",
    "  r.yz = vec2(r.y*pc + r.z*ps, r.z*pc - r.y*ps);",
    "  float lon = atan(r.x, r.z) + ang.x;",
    "  float lat = asin(clamp(r.y, -1.0, 1.0));",
    "  gl_FragColor = texture2D(tex, vec2(fract(0.5 + lon/6.2831853), 0.5 - lat/3.1415927));",
    "}"
  ].join("\n");

  function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
  var prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { fail(); return; }
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  var uAspect = gl.getUniformLocation(prog, "aspect");
  var uAng = gl.getUniformLocation(prog, "ang");
  var yaw = 0, pitch = 0, drag = null, ready = false, last = -1, raf = 0;
  var LIMIT = Math.PI * 0.46;

  function draw() {
    if (!ready) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform1f(uAspect, w / h);
    gl.uniform2f(uAng, yaw, pitch);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function upload() {
    if (video.readyState < 2 || video.currentTime === last) return;
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); }
    catch (e) { fail(); return; }
    last = video.currentTime;
    if (!ready) { ready = true; canvas.hidden = false; poster.hidden = true; }
    draw();
  }

  function loop() {
    if (raf) return;
    var next = function () {
      raf = 0;
      upload();
      if (!video.paused && !video.ended) loop();
    };
    raf = video.requestVideoFrameCallback ? video.requestVideoFrameCallback(next) : requestAnimationFrame(next);
  }

  function look(dx, dy) {
    yaw = (yaw + dx) % (Math.PI * 2);
    pitch = Math.max(-LIMIT, Math.min(LIMIT, pitch + dy));
    draw();
  }

  function fmt(s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function tick() {
    range.value = video.currentTime;
    time.textContent = fmt(video.currentTime) + " / " + fmt(isFinite(video.duration) ? video.duration : 228);
  }

  function go() {
    if (!started) { started = true; idleWait(3500); }
    start.hidden = true;
    ctrl.hidden = false;
    if (video.preload === "none") video.preload = "auto";
    var p = video.play();
    if (p && p.catch) p.catch(function (e) {
      if (e.name === "NotAllowedError") { video.muted = true; video.play().catch(function () {}); }
      else if (e.name !== "AbortError") fail();
    });
  }

  start.addEventListener("click", go);
  play.addEventListener("click", function () { if (video.paused) go(); else video.pause(); });
  center.addEventListener("click", function () { yaw = 0; pitch = 0; draw(); });
  range.addEventListener("input", function () { video.currentTime = Number(range.value); tick(); });
  section.querySelectorAll("[data-seek]").forEach(function (b) {
    b.addEventListener("click", function () {
      video.currentTime = Number(b.getAttribute("data-seek"));
      yaw = 0; pitch = 0;
      if (video.paused) go();
      box.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  video.addEventListener("loadedmetadata", function () { range.max = video.duration; tick(); });
  video.addEventListener("play", function () { play.textContent = "일시정지"; });
  video.addEventListener("pause", function () { play.textContent = "재생"; });
  video.addEventListener("timeupdate", tick);
  video.addEventListener("loadeddata", upload);
  video.addEventListener("seeked", function () { last = -1; upload(); });
  video.addEventListener("playing", loop);
  video.addEventListener("error", fail);
  canvas.addEventListener("webglcontextlost", fail);

  canvas.addEventListener("pointerdown", function (e) {
    if (!e.isPrimary || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var k = 1.8 / canvas.clientHeight;
    look((drag.x - e.clientX) * k, (e.clientY - drag.y) * k);
    drag.x = e.clientX; drag.y = e.clientY;
  });
  canvas.addEventListener("lostpointercapture", function () { drag = null; });
  // 5초 이동: 컨트롤 버튼, 방향키 좌우(화면에 360이 보이고 재생을 시작했을 때)
  var started = false, skipTimer = 0;
  function skip(sec) {
    if (!started) return;
    var d = isFinite(video.duration) ? video.duration : 228;
    video.currentTime = Math.max(0, Math.min(d - 0.5, video.currentTime + sec));
    tick();
    var el = sec < 0 ? skipL : skipR, other = sec < 0 ? skipR : skipL;
    other.classList.remove("on");
    el.classList.add("on");
    clearTimeout(skipTimer);
    skipTimer = setTimeout(function () { el.classList.remove("on"); }, 500);
  }
  ctrl.querySelectorAll("[data-skip]").forEach(function (b) {
    b.addEventListener("click", function () { skip(Number(b.getAttribute("data-skip"))); });
  });
  var onScreen = false;
  new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; }, { threshold: 0.4 }).observe(box);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (!started || !onScreen || e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    e.preventDefault();
    skip(e.key === "ArrowLeft" ? -5 : 5);
  });

  // 가만히 보고만 있으면 좌우 화살표로 드래그 안내
  var idleTimer = 0, dragged = false;
  function idleWait(ms) {
    clearTimeout(idleTimer);
    idle.classList.remove("on");
    idleTimer = setTimeout(function () {
      if (ready && !drag) {
        idle.classList.add("on");
        setTimeout(function () { idle.classList.remove("on"); idleWait(dragged ? 15000 : 8000); }, 4200);
      }
    }, ms);
  }
  canvas.addEventListener("pointerdown", function () { dragged = true; idleWait(15000); });

  new ResizeObserver(draw).observe(canvas);
})();
