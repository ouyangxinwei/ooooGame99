// The page: bakes the pictures, reads the keys, runs src/sim.js and draws it on the village picture.
// ?outfit=white shows the white robe with red hakama instead of the red one; ?shot=1 leaves the loop to window.demo.tick.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $("stage"), g = canvas.getContext("2d"), query = new URLSearchParams(location.search);
  var outfit = query.get("outfit") === "white" ? "white" : "red";
  // Actions of the figure, and whether they repeat (by their own speed) or are spread over the move.
  var LOOPS = ["idle", "run", "block"], ONCE = ["slash", "cut2", "cut3", "tumble", "shoot", "hurt", "die"];
  var MAN = 0.7, BEAST = 0.78;                    // map units to one pixel of the figure
  var FOE_FRAMES = { slime: 14, beetle: 12, beast: 13, bat: 16, shooter: 8 };
  var sprites = {}, sim = DemoSim.create(DemoMap), keys = {}, pressed = {};
  var parts = [], words = [], banner = null, shake = 0, freeze = 0, clock = 0, near = true, slow = false, paused = false;
  var cam = { x: 440, y: 320, zoom: 1.7 };
  var village = new Image();

  // ---- pictures ----
  function bake(done) {
    var jobs = [];
    LOOPS.concat(ONCE).forEach(function (name) {
      sprites[name] = [];
      for (var f = 0; f < DemoFigures.actions[name].frames; f++) jobs.push([name, f]);
    });
    // The monsters too: made during a fight each new picture would cost a moment.
    Object.keys(DemoSim.KINDS).forEach(function (kind) {
      var variants = ["", { beast: "warn", shooter: "charged" }[kind]].filter(function (v) { return v !== undefined; });
      for (var f = 0; f < DemoMonsters.kinds[kind].frames; f++) variants.forEach(function (v) { jobs.push([kind, f, v]); });
    });
    var total = jobs.length;
    (function next() {
      var until = performance.now() + 40;
      while (jobs.length && performance.now() < until) {
        var j = jobs.shift();
        if (j.length === 2) sprites[j[0]][j[1]] = DemoFigures.bakeFrame(j[0], j[1], outfit);
        else for (var turn = 0; turn < 8; turn++) { DemoMonsters.sprite(j[0], j[1], j[2], turn * 45, false); DemoMonsters.sprite(j[0], j[1], j[2], turn * 45, true); }
      }
      $("progress").value = 1 - jobs.length / total;
      if (jobs.length) setTimeout(next, 0); else done();
    })();
  }
  function side(dir) { return ((Math.round(dir / (Math.PI / 4)) % 8) + 8) % 8; }

  // ---- keys ----
  var KEYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", KeyJ: "attack", KeyK: "roll", KeyL: "shoot", KeyI: "guard" };
  addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyZ" && !e.repeat) return setNear(!near);
    if (e.code === "KeyP" && !e.repeat) { paused = !paused; return; }
    var k = KEYS[e.code];
    if (!k) return;
    e.preventDefault();
    if (sim.auto) setAuto(false);
    keys[k] = true;
    if (!e.repeat) pressed[k] = true;
  });
  addEventListener("keyup", function (e) { if (KEYS[e.code]) keys[KEYS[e.code]] = false; });
  addEventListener("blur", function () { keys = {}; });
  function input() {
    var i = { x: (keys.right ? 1 : 0) - (keys.left ? 1 : 0), y: (keys.down ? 1 : 0) - (keys.up ? 1 : 0), attack: pressed.attack, roll: pressed.roll, shoot: pressed.shoot, guard: keys.guard };
    pressed = {};
    return i;
  }
  function setAuto(on) { sim.auto = on; $("auto").textContent = on ? "自己操作" : "自动演示"; }
  function setNear(on) { near = on; $("zoom").textContent = on ? "看全图" : "拉近看"; }
  $("auto").onclick = function () { setAuto(!sim.auto); this.blur(); };
  $("zoom").onclick = function () { setNear(!near); this.blur(); };
  $("slow").onclick = function () { slow = !slow; this.textContent = slow ? "正常速度" : "慢放"; this.blur(); };
  $("again").onclick = function () { sim.restart(); parts = []; words = []; paused = false; this.blur(); };

  // ---- what happened in a step ----
  function spray(x, y, n, colours, speed, dir) {
    for (var i = 0; i < n; i++) {
      var a = dir === undefined ? Math.random() * 6.28 : dir + (Math.random() - 0.5) * 1.8, v = speed * (0.4 + Math.random() * 0.8);
      parts.push({ x: x, y: y, z: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: 20 + Math.random() * 60, life: 0.35 + Math.random() * 0.35, size: 1 + Math.random() * 1.4, c: colours[i % colours.length] });
    }
  }
  // the monster falls apart into its own colours
  function crumble(foe) {
    var pic = foePicture(foe), x = pic.getContext("2d").getImageData(0, 0, pic.width, pic.height), size = DemoMonsters.kinds[foe.kind].size;
    for (var py = 0; py < pic.height; py += 3) for (var px = 0; px < pic.width; px += 3) {
      var i = (py * pic.width + px) * 4;
      if (x.data[i + 3] < 200) continue;
      parts.push({ x: foe.x + (px - size[2]) * BEAST, y: foe.y, z: (size[3] - py) * BEAST, vx: (px - size[2]) * 1.6 + (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
        vz: 20 + Math.random() * 60, life: 0.5 + Math.random() * 0.5, size: 2.2, c: "rgb(" + x.data[i] + "," + x.data[i + 1] + "," + x.data[i + 2] + ")" });
    }
  }
  function say(x, y, text, colour) { words.push({ x: x, y: y, text: text, c: colour, life: 0.8 }); }
  var HAPPENED = {
    hit: function (e) { spray(e.x, e.y, 9, ["#fff6d0", "#ffd070", "#ffffff"], 130, e.dir); say(e.x, e.y - 14, String(e.damage), "#ffe9a0"); freeze = 0.05; shake = Math.max(shake, e.damage > 1 ? 3 : 1.5); },
    hurt: function (e) { spray(e.x, e.y, 10, ["#ff8a80", "#ffffff"], 90); say(e.x, e.y - 20, "-" + e.damage, "#ff8a80"); shake = 4; freeze = 0.06; },
    block: function (e) { spray(e.x, e.y, 12, ["#bfe9ff", "#ffffff"], 120); say(e.x, e.y - 14, "挡住", "#bfe9ff"); shake = 2; },
    die: function (e) { crumble(e.foe); },
    burst: function (e) { spray(e.x, e.y, 12, e.mine ? ["#ffd66e", "#fff3c4"] : ["#ff8ad0", "#ffffff"], 90); },
    appear: function (e) { spray(e.x, e.y, 14, ["#cbbf9f", "#a89a78"], 50); },
    land: function (e) { spray(e.x, e.y, 10, ["#cbbf9f", "#a89a78"], 60); },
    crash: function (e) { spray(e.x, e.y - 8, 16, ["#cbbf9f", "#fff3c4"], 90); shake = 4; },
    wave: function (e) { banner = { text: "第 " + e.n + " 波", life: 1.6 }; },
    revive: function () { banner = { text: "再来一次", life: 1.4 }; }
  };

  // ---- drawing ----
  function shadow(x, y, r, a) { g.fillStyle = "rgba(18,24,12," + (a || 0.38) + ")"; g.beginPath(); g.ellipse(x, y, r, r * 0.36, 0, 0, 7); g.fill(); }
  function drawHero() {
    var h = sim.hero, name = h.act || (h.guard ? "block" : h.moving ? "run" : "idle"), A = DemoFigures.actions[name], crop = DemoFigures.crop, f;
    if (h.act) f = Math.min(A.frames - 1, Math.floor(h.t / (name === "die" ? 0.7 : DemoSim.MOVES[name].secs) * A.frames));
    else f = Math.floor(clock * A.fps) % A.frames;
    shadow(h.x, h.y, 10);
    g.save();
    if (h.safe > 0 && !h.act && Math.floor(clock * 16) % 2) g.globalAlpha = 0.55;
    g.drawImage(sprites[name][f][side(h.dir)], h.x - crop.feetX * MAN, h.y - crop.feetY * MAN, crop.w * MAN, crop.h * MAN);
    g.restore();
  }
  function foePicture(f, white) {
    var K = DemoMonsters.kinds[f.kind], fast = f.mode === "strike" ? 1.8 : f.moving || f.kind === "bat" || f.kind === "shooter" ? 1 : 0.35;
    var frame = Math.floor((clock + f.seed) * FOE_FRAMES[f.kind] * fast) % K.frames, variant = "";
    if (f.kind === "beast" && (f.mode === "windup" || f.mode === "strike")) variant = Math.floor(clock * 12) % 2 ? "warn" : "";
    if (f.kind === "shooter" && f.mode === "windup") variant = "charged";
    return DemoMonsters.sprite(f.kind, frame, variant, side(f.dir) * 45, !!white);
  }
  function drawFoe(f) {
    var K = DemoSim.KINDS[f.kind], size = DemoMonsters.kinds[f.kind].size, w = DemoSim.KINDS[f.kind].windup;
    var sx = 1, sy = 1, dx = 0, dy = 0, lift = f.z + (K.flies ? 14 + Math.sin((clock + f.seed) * 4) * 2 : 0);
    if (f.mode === "windup") {                      // draws back, trembling at the end
      var p = f.t / w;
      dx = -Math.cos(f.aim) * 6 * p + (p > 0.6 ? Math.sin(clock * 70) * 0.8 : 0); dy = -Math.sin(f.aim) * 4 * p;
      sx = 1 + 0.12 * p; sy = 1 - 0.16 * p;
      if (f.kind === "bat") lift += 10 * p;
    } else if (f.mode === "strike") {
      if (f.kind === "slime") { sx = 0.9; sy = 1.15; }
      if (f.kind === "bat") lift -= 10 * Math.sin(Math.min(1, f.t / K.strike) * Math.PI);
    } else if (f.mode === "rest" && f.t < 0.25) { sx = 1 + 0.2 * (1 - f.t * 4); sy = 1 - 0.2 * (1 - f.t * 4); }
    else if (f.mode === "appear") { sx = sy = Math.min(1, f.t / 0.35); }
    shadow(f.x, f.y, K.radius * (f.z ? 0.7 : 0.95), K.flies ? 0.25 : 0.38);
    g.save();
    g.translate(f.x + dx, f.y + dy - lift);
    g.scale(sx * BEAST, sy * BEAST);
    // floating ones are drawn about their middle; the others stand on their feet
    g.drawImage(foePicture(f, f.flash > 0), -size[2], K.flies ? -size[3] - 12 : -size[3] - 1);
    g.restore();
    if (f.hp < f.maxHp) {
      var y = f.y - K.tall - lift - 8;
      g.fillStyle = "rgba(10,12,8,.75)"; g.fillRect(f.x - 13, y, 26, 4);
      g.fillStyle = "#e8604c"; g.fillRect(f.x - 12, y + 1, 24 * Math.max(0, f.hp / f.maxHp), 2);
    }
  }
  // where a blow is coming, on the ground
  function drawWarning(f) {
    if (f.mode !== "windup") return;
    var p = Math.min(1, f.t / DemoSim.KINDS[f.kind].windup);
    g.save();
    g.fillStyle = "rgba(235,70,50," + (0.1 + 0.25 * p) + ")"; g.strokeStyle = "rgba(255,120,90," + (0.4 + 0.5 * p) + ")"; g.lineWidth = 1;
    g.beginPath();
    if (f.kind === "slime") g.ellipse(f.to.x, f.to.y, 17, 11, 0, 0, 7);
    else {
      var length = { beetle: 45, beast: 185, bat: 125, shooter: 200 }[f.kind] * (0.3 + 0.7 * p), half = f.kind === "shooter" ? 2 : 10;
      g.translate(f.x, f.y); g.rotate(f.aim); g.rect(0, -half, length, half * 2);
    }
    g.fill(); g.stroke();
    g.restore();
  }
  function drawShot(s) {
    var c = s.mine ? ["#ffb83c", "#ffe48a", "#ffffff"] : ["#d83a90", "#ff8ad0", "#ffffff"], y = s.y - 16;
    shadow(s.x, s.y, 5, 0.25);
    for (var i = 4; i >= 0; i--) { g.globalAlpha = 0.5 - i * 0.09; g.fillStyle = c[0]; g.beginPath(); g.arc(s.x - Math.cos(s.dir) * i * 5, y - Math.sin(s.dir) * i * 5, 6 - i * 0.8, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    g.fillStyle = c[1]; g.beginPath(); g.arc(s.x, y, 4.2, 0, 7); g.fill();
    g.fillStyle = c[2]; g.beginPath(); g.arc(s.x, y, 2, 0, 7); g.fill();
  }
  // a tree crown or roof once more, see-through, over someone behind it
  function drawOver(o) {
    var x = o.points.map(function (p) { return p[0]; }), y = o.points.map(function (p) { return p[1]; });
    var left = Math.min.apply(0, x), right = Math.max.apply(0, x), top = Math.min.apply(0, y), bottom = Math.max.apply(0, y);
    var behind = [sim.hero].concat(sim.foes).some(function (b) { return b.y < o.baseY && b.x > left - 12 && b.x < right + 12 && b.y > top && b.y - 45 < bottom; });
    if (!behind) return;
    g.save();
    g.beginPath(); o.points.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.clip();
    g.globalAlpha = 0.45;
    g.drawImage(village, 0, 0, DemoMap.width, DemoMap.height);
    g.restore();
  }
  function label(text, x, y, size, colour, align) {
    g.font = "bold " + size + "px system-ui, 'Microsoft YaHei', sans-serif"; g.textAlign = align || "center"; g.lineJoin = "round";
    g.lineWidth = size / 4; g.strokeStyle = "rgba(12,14,8,.9)"; g.strokeText(text, x, y); g.fillStyle = colour; g.fillText(text, x, y);
  }
  function draw() {
    var s = 2 * cam.zoom, jx = shake ? (Math.random() - 0.5) * shake : 0, jy = shake ? (Math.random() - 0.5) * shake : 0;
    g.setTransform(s, 0, 0, s, 960 - (cam.x + jx) * s, 540 - (cam.y + jy) * s);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(village, 0, 0, DemoMap.width, DemoMap.height);
    sim.foes.forEach(drawWarning);
    var things = sim.foes.map(function (f) { return { y: f.y, draw: function () { drawFoe(f); } }; });
    things.push({ y: sim.hero.y, draw: drawHero });
    sim.shots.forEach(function (o) { things.push({ y: o.y, draw: function () { drawShot(o); } }); });
    DemoMap.occluders.forEach(function (o) { things.push({ y: o.baseY, draw: function () { drawOver(o); } }); });
    things.sort(function (a, b) { return a.y - b.y; }).forEach(function (t) { t.draw(); });
    parts.forEach(function (p) { g.globalAlpha = Math.min(1, p.life * 3); g.fillStyle = p.c; g.fillRect(p.x - p.size / 2, p.y - p.z - p.size / 2, p.size, p.size); });
    g.globalAlpha = 1;
    words.forEach(function (w) { g.globalAlpha = Math.min(1, w.life * 3); label(w.text, w.x, w.y, 12, w.c); });
    g.globalAlpha = 1;

    g.setTransform(2, 0, 0, 2, 0, 0);
    var h = sim.hero;
    g.fillStyle = "rgba(14,18,10,.72)"; g.fillRect(12, 12, 190, 44);
    g.fillStyle = "#3a2220"; g.fillRect(20, 20, 174, 9);
    g.fillStyle = "#e0454f"; g.fillRect(20, 20, 174 * h.hp / h.maxHp, 9);
    label("第 " + sim.wave + " 波　　打倒 " + sim.kills, 20, 47, 12, "#eef0e6", "left");
    if (sim.auto) label("自动演示中，按任意操作键接手", 948, 28, 12, "#ffe9a0", "right");
    if (banner) { g.globalAlpha = Math.min(1, banner.life * 2); label(banner.text, 480, 130, 30, "#fff3c4"); g.globalAlpha = 1; }
    if (paused) label("暂停", 480, 270, 30, "#ffffff");
  }

  // ---- the loop ----
  function tick(dt) {
    if (paused) return draw();
    if (slow) dt *= 0.3;
    if (freeze > 0) freeze -= dt;
    else {
      clock += dt;
      sim.step(dt, input());
      sim.events.forEach(function (e) { if (HAPPENED[e.type]) HAPPENED[e.type](e); });
      sim.events.length = 0;
    }
    parts.forEach(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= 260 * dt; p.z = Math.max(0, p.z + p.vz * dt); });
    parts = parts.filter(function (p) { return p.life > 0; });
    words.forEach(function (w) { w.life -= dt; w.y -= 22 * dt; });
    words = words.filter(function (w) { return w.life > 0; });
    if (banner && (banner.life -= dt) <= 0) banner = null;
    shake = Math.max(0, shake - dt * 14);
    var zoom = near ? 1.7 : 1, k = Math.min(1, dt * 5);
    cam.zoom += (zoom - cam.zoom) * k;
    var halfW = 480 / cam.zoom, halfH = 270 / cam.zoom;
    cam.x += (Math.min(960 - halfW, Math.max(halfW, sim.hero.x)) - cam.x) * k;
    cam.y += (Math.min(540 - halfH, Math.max(halfH, sim.hero.y - 15)) - cam.y) * k;
    cam.x = Math.min(960 - halfW, Math.max(halfW, cam.x)); cam.y = Math.min(540 - halfH, Math.max(halfH, cam.y));
    draw();
  }
  function start() {
    $("loading").remove();
    var last = performance.now();
    window.demo = { sim: sim, tick: tick, near: setNear };
    if (query.get("shot")) return;
    requestAnimationFrame(function loop(now) {
      tick(Math.max(0, Math.min(0.05, (now - last) / 1000)));      // the first frame may be stamped before `last`
      last = now;
      requestAnimationFrame(loop);
    });
  }
  village.onload = function () { bake(start); };
  village.onerror = function () { $("loadingText").textContent = "地图图片没有读到：assets/village.png"; };
  village.src = "assets/village.png";
})();
