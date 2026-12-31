// The rules of the demo: movement on the village map, the swordsman's moves and five kinds of monsters.
// No drawing here: what happened in a step is left in `events` for src/view.js. Lengths are the map's units, times seconds.
var DemoSim = (function () {
  var BODY = 8, CELL = 8, MAX_HP = 12;
  var SPARE = 2;            // ways are planned this far clear of corners, so that nobody rubs along one for ever
  // secs: length; hitAt: when the blow lands; reach and arc (degrees to each side) of the area it hits.
  var MOVES = {
    slash: { secs: 0.4, hitAt: 0.17, reach: 31, arc: 80, damage: 1, step: 50, next: "cut2" },
    cut2: { secs: 0.32, hitAt: 0.09, reach: 33, arc: 80, damage: 1, step: 50, next: "cut3" },
    cut3: { secs: 0.5, hitAt: 0.2, reach: 36, arc: 180, damage: 2, step: 60, push: 220 },
    shoot: { secs: 0.4, hitAt: 0.2, step: 0 },
    tumble: { secs: 0.4, step: 230 },
    hurt: { secs: 0.3, step: -90 },
    die: { secs: 2.2, step: 0 }
  };
  // near: how close it comes before it attacks; windup, strike, rest: lengths of its attack.
  var KINDS = {
    slime: { name: "史莱姆", hp: 3, speed: 38, near: 75, windup: 0.5, strike: 0.42, rest: 0.9, reach: 17, damage: 1, radius: 11, tall: 24 },
    beetle: { name: "角甲虫", hp: 5, speed: 34, near: 48, windup: 0.55, strike: 0.25, rest: 1.0, reach: 19, damage: 2, radius: 13, tall: 26, heavy: true },
    beast: { name: "刺背野猪", hp: 7, speed: 46, near: 150, windup: 0.75, strike: 0.75, rest: 1.2, reach: 20, damage: 2, radius: 15, tall: 34, heavy: true },
    bat: { name: "蝙蝠", hp: 2, speed: 62, near: 95, windup: 0.4, strike: 0.6, rest: 1.1, reach: 16, damage: 1, radius: 12, tall: 40, flies: true },
    shooter: { name: "魔眼", hp: 3, speed: 34, near: 170, windup: 0.8, strike: 0.2, rest: 1.5, reach: 0, damage: 1, radius: 11, tall: 44, flies: true }
  };
  var WAVES = [["slime", "slime", "slime"], ["slime", "beetle", "bat", "bat"], ["beast", "shooter", "slime", "slime"], ["beetle", "beast", "bat", "shooter", "slime"]];

  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function angleBetween(a, b) { return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); }

  function create(map, random) {
    random = random || Math.random;
    var cols = Math.ceil(map.width / CELL), rows = Math.ceil(map.height / CELL), free = [];
    function blocked(x, y, spare) {
      var b = BODY + (spare || 0);
      if (x < b || y < b || x > map.width - b || y > map.height - b) return true;
      return map.obstacles.some(function (o) { return x + b > o.x && x - b < o.x + o.w && y + b > o.y && y - b < o.y + o.h; });
    }
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) free.push(!blocked((c + 0.5) * CELL, (r + 0.5) * CELL, SPARE));

    var S = { time: 0, wave: 0, kills: 0, pause: 0, auto: true, hero: null, foes: [], shots: [], events: [], blocked: blocked, map: map };
    var field = null, fieldAge = 0, dodge = 0;

    function cellOf(p) { return Math.min(rows - 1, Math.max(0, Math.floor(p.y / CELL))) * cols + Math.min(cols - 1, Math.max(0, Math.floor(p.x / CELL))); }
    function nearestFree(p) {
      var best = -1, near = 1e9;
      for (var i = 0; i < free.length; i++) if (free[i]) { var d = Math.hypot((i % cols + 0.5) * CELL - p.x, (Math.floor(i / cols) + 0.5) * CELL - p.y); if (d < near) { near = d; best = i; } }
      return best;
    }
    function around(i) {
      var out = [], x = i % cols;
      if (x > 0) out.push(i - 1);
      if (x < cols - 1) out.push(i + 1);
      if (i >= cols) out.push(i - cols);
      if (i < cols * (rows - 1)) out.push(i + cols);
      return out;
    }
    // steps from every free cell to p
    function distances(p) {
      var out = new Int32Array(cols * rows).fill(-1), start = cellOf(p);
      if (!free[start]) start = nearestFree(p);
      var queue = [start];
      out[start] = 0;
      for (var h = 0; h < queue.length; h++) around(queue[h]).forEach(function (n) { if (free[n] && out[n] < 0) { out[n] = out[queue[h]] + 1; queue.push(n); } });
      return out;
    }
    function clear(a, b) {
      var n = Math.ceil(dist(a, b) / 4);
      for (var i = 1; i < n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, SPARE)) return false;
      return true;
    }
    // the way for a walker: straight when nothing is between, otherwise down the steps
    function heading(from, to, steps) {
      if (clear(from, to)) return Math.atan2(to.y - from.y, to.x - from.x);
      var at = cellOf(from), goal = at;
      if (!free[at]) goal = nearestFree(from);
      else around(at).forEach(function (n) { if (steps[n] >= 0 && steps[n] < steps[goal]) goal = n; });
      return Math.atan2((Math.floor(goal / cols) + 0.5) * CELL - from.y, (goal % cols + 0.5) * CELL - from.x);
    }
    // returns whether something was in the way
    function walk(who, dx, dy, flies) {
      var hit = false, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
      for (var i = 0; i < n; i++) {
        var x = who.x + dx / n, y = who.y + dy / n;
        if (flies) { who.x = Math.min(map.width - 20, Math.max(20, x)); who.y = Math.min(map.height - 12, Math.max(30, y)); continue; }
        if (!blocked(x, who.y)) who.x = x; else if (dx) hit = true;
        if (!blocked(who.x, y)) who.y = y; else if (dy) hit = true;
      }
      return hit;
    }
    function tell(type, more) { more.type = type; S.events.push(more); }

    function startWave() {
      var steps = distances(S.hero), places = [];
      for (var i = 0; i < steps.length; i++) {
        var p = { x: (i % cols + 0.5) * CELL, y: (Math.floor(i / cols) + 0.5) * CELL };
        if (steps[i] > 14 && steps[i] < 55 && p.x > 40 && p.x < map.width - 40 && p.y > 60 && p.y < map.height - 30) places.push(p);
      }
      WAVES[S.wave % WAVES.length].forEach(function (kind) {
        var p = places[Math.floor(random() * places.length)], K = KINDS[kind];
        S.foes.push({ kind: kind, x: p.x, y: p.y, hp: K.hp, maxHp: K.hp, mode: "appear", t: 0, dir: random() * 6.28, cool: 0.4 + random() * 1.4, flash: 0, push: null, z: 0, seed: random() * 10, struck: false });
        tell("appear", { x: p.x, y: p.y });
      });
      S.wave += 1;
      tell("wave", { n: S.wave });
    }
    function restart() {
      S.hero = { x: 440, y: 335, dir: 0, hp: MAX_HP, maxHp: MAX_HP, act: null, t: 0, hits: null, moving: false, guard: false, safe: 0, rollWait: 0, shotWait: 0, chain: 0, queued: false };
      S.foes = []; S.shots = []; S.wave = 0; S.kills = 0; S.pause = 1; S.time = 0; field = null;
      S.events = [];
    }

    function begin(act) { var h = S.hero; h.act = act; h.t = 0; h.hits = null; h.queued = false; tell("act", { act: act }); }

    function hurtHero(from, damage) {
      var h = S.hero;
      if (h.act === "die" || h.act === "tumble" || h.safe > 0) return false;
      var toward = Math.atan2(from.y - h.y, from.x - h.x);
      if (h.guard && angleBetween(toward, h.dir) < 1.4) { h.safe = 0.25; tell("block", { x: h.x + Math.cos(toward) * 12, y: h.y - 16 + Math.sin(toward) * 6 }); return "blocked"; }
      h.hp = Math.max(0, h.hp - damage);
      h.dir = toward;
      h.guard = false;
      h.safe = 0.9;
      tell("hurt", { x: h.x, y: h.y - 24, damage: damage });
      begin(h.hp ? "hurt" : "die");
      return true;
    }
    function hurtFoe(foe, damage, dir, push) {
      var K = KINDS[foe.kind];
      foe.hp -= damage;
      foe.flash = 0.12;
      foe.push = { dir: dir, speed: (push || 130) * (K.heavy ? 0.5 : 1), t: 0.16 };
      tell("hit", { x: foe.x, y: foe.y - K.tall * 0.5, damage: damage, dir: dir });
      if (foe.hp <= 0) { foe.mode = "dead"; foe.t = 0; S.kills += 1; tell("die", { foe: foe }); }
      else if (foe.mode === "windup" && !K.heavy) { foe.mode = "rest"; foe.t = 0; }     // a light one loses its attack
    }

    // what the stand-in player would press
    function think(dt) {
      var h = S.hero, input = { x: 0, y: 0 }, foe = null, near = 1e9;
      dodge -= dt;
      S.foes.forEach(function (f) { var d = dist(f, h); if (f.mode !== "dead" && f.mode !== "appear" && d < near) { near = d; foe = f; } });
      var danger = S.foes.filter(function (f) {
        var K = KINDS[f.kind];
        return f.kind !== "shooter" && dist(f, h) < K.near + 20 && ((f.mode === "windup" && f.t > K.windup - 0.12) || (f.mode === "strike" && f.kind === "beast" && dist(f, h) < 60));
      })[0];
      var shot = S.shots.filter(function (s) { return !s.mine && dist(s, h) < 45; })[0];
      if (dodge <= 0 && danger) {
        dodge = 0.7;
        if (random() < 0.7) {
          var away = danger.aim + (random() < 0.5 ? 1.57 : -1.57);
          if (blocked(h.x + Math.cos(away) * 50, h.y + Math.sin(away) * 50)) away += Math.PI;
          input.x = Math.cos(away); input.y = Math.sin(away); input.roll = true;
          return input;
        }
      }
      if (shot || (danger && dodge > 0.4)) { input.guard = true; input.face = shot ? Math.atan2(shot.y - h.y, shot.x - h.x) : Math.atan2(danger.y - h.y, danger.x - h.x); return input; }
      if (!foe) return input;
      input.face = Math.atan2(foe.y - h.y, foe.x - h.x);
      if (near < 29) { input.attack = true; return input; }
      if (near > 80 && near < 210 && h.shotWait <= 0 && clear(h, foe) && KINDS[foe.kind].flies) { input.shoot = true; return input; }
      var way = heading(h, foe, distances(foe));
      if (KINDS[foe.kind].flies && !free[cellOf(foe)] && h.shotWait <= 0 && near < 210) { input.shoot = true; return input; }
      input.x = Math.cos(way); input.y = Math.sin(way);
      delete input.face;
      return input;
    }

    function stepHero(dt, input) {
      var h = S.hero, M = MOVES[h.act], len = Math.hypot(input.x, input.y);
      h.safe -= dt; h.rollWait -= dt; h.shotWait -= dt;
      h.moving = false;
      if (M) {
        h.t += dt;
        if (h.act === "die") { if (h.t >= M.secs) { h.hp = MAX_HP; h.act = null; h.safe = 2; tell("revive", { x: h.x, y: h.y }); } return; }
        if (input.attack && h.t > 0.08) h.queued = true;
        if (input.roll && h.rollWait <= 0 && h.act !== "hurt" && h.act !== "tumble") { roll(); return; }
        var part = h.t / M.secs;
        if (M.step) { var v = M.step * (h.act === "tumble" ? 1 : Math.max(0, 1 - part * 1.6)); walk(h, Math.cos(h.dir) * v * dt, Math.sin(h.dir) * v * dt); }
        if (M.hitAt && !h.hits && h.t >= M.hitAt) {
          h.hits = true;
          if (h.act === "shoot") {
            S.shots.push({ x: h.x + Math.cos(h.dir) * 14, y: h.y + Math.sin(h.dir) * 14, dir: h.dir, speed: 290, mine: true, damage: 2, t: 0 });
            tell("shoot", { x: h.x, y: h.y });
          } else {
            tell("swing", { x: h.x, y: h.y, dir: h.dir, act: h.act });
            S.foes.slice().forEach(function (f) {
              if (f.mode === "dead" || f.mode === "appear") return;
              var d = dist(f, h), to = Math.atan2(f.y - h.y, f.x - h.x);
              if (d < M.reach + KINDS[f.kind].radius * 0.5 && (d < 14 || angleBetween(to, h.dir) <= M.arc * Math.PI / 180)) hurtFoe(f, M.damage, to, M.push);
            });
          }
        }
        if (h.t < M.secs) return;
        var next = h.queued && M.next;
        h.act = null;
        if (next) { aim(); begin(next); }
        return;
      }
      function aim() { if (input.face !== undefined) h.dir = input.face; else if (len > 0.1) h.dir = Math.atan2(input.y, input.x); }
      function roll() { h.rollWait = 0.7; if (len > 0.1) h.dir = Math.atan2(input.y, input.x); begin("tumble"); }
      if (input.roll && h.rollWait <= 0) return roll();
      if (input.attack) { aim(); return begin("slash"); }
      if (input.shoot && h.shotWait <= 0) { aim(); h.shotWait = 0.9; return begin("shoot"); }
      h.guard = !!input.guard;
      if (h.guard) return aim();
      if (len > 0.1) {
        h.moving = true;
        h.dir = Math.atan2(input.y, input.x);
        var k = 92 * Math.min(1, len) / len;
        walk(h, input.x * k * dt, input.y * k * dt);
      }
    }

    function stepFoe(f, dt) {
      var K = KINDS[f.kind], h = S.hero, d = dist(f, h), alive = h.act !== "die";
      f.t += dt; f.flash -= dt; f.cool -= dt;
      if (f.push) { walk(f, Math.cos(f.push.dir) * f.push.speed * dt, Math.sin(f.push.dir) * f.push.speed * dt, K.flies); f.push.t -= dt; if (f.push.t <= 0) f.push = null; }
      if (f.mode === "appear") { if (f.t > 0.6) { f.mode = "walk"; f.t = 0; } return; }
      f.moving = false;
      if (f.mode === "walk") {
        if (alive && f.cool <= 0 && d < K.near && (K.flies || clear(f, h))) {
          f.mode = "windup"; f.t = 0; f.struck = false; f.aim = f.dir = Math.atan2(h.y - f.y, h.x - f.x);
          f.from = { x: f.x, y: f.y }; f.to = { x: h.x, y: h.y };
          return;
        }
        var keep = f.kind === "shooter" ? 125 : f.kind === "bat" ? 70 : 30, way;
        if (d > keep) way = K.flies ? Math.atan2(h.y - f.y, h.x - f.x) : heading(f, h, field);
        else if (K.flies && d < keep - 20) way = Math.atan2(f.y - h.y, f.x - h.x);
        if (way === undefined || !alive) { f.dir = Math.atan2(h.y - f.y, h.x - f.x); return; }
        S.foes.forEach(function (o) { if (o !== f && o.mode !== "dead" && dist(o, f) < 22) walk(f, (f.x - o.x) * dt * 2, (f.y - o.y) * dt * 2, K.flies); });
        var hop = f.kind === "slime" ? Math.max(0, Math.sin((S.time + f.seed) * 7)) * 1.8 : 1;
        f.dir = way; f.moving = true;
        walk(f, Math.cos(way) * K.speed * hop * dt, Math.sin(way) * K.speed * hop * dt, K.flies);
      } else if (f.mode === "windup") {
        if (f.t < K.windup) return;
        f.mode = "strike"; f.t = 0;
        tell("strike", { x: f.x, y: f.y, kind: f.kind });
        if (f.kind === "shooter") S.shots.push({ x: f.x, y: f.y, dir: Math.atan2(h.y - f.y, h.x - f.x), speed: 125, mine: false, damage: 1, t: 0 });
      } else if (f.mode === "strike") {
        var part = Math.min(1, f.t / K.strike), stop = false;
        if (f.kind === "slime") {                       // leaps at the marked place
          f.z = Math.sin(part * Math.PI) * 26;
          walk(f, (f.to.x - f.from.x) / K.strike * dt, (f.to.y - f.from.y) / K.strike * dt);
        } else if (f.kind === "beetle") walk(f, Math.cos(f.aim) * 170 * dt, Math.sin(f.aim) * 170 * dt);
        else if (f.kind === "beast") stop = walk(f, Math.cos(f.aim) * 250 * dt, Math.sin(f.aim) * 250 * dt);
        else if (f.kind === "bat") walk(f, Math.cos(f.aim) * 210 * dt, Math.sin(f.aim) * 210 * dt, true);
        var lands = f.kind === "slime" ? part > 0.8 : true;
        if (!f.struck && K.reach && lands && d < K.reach) {
          var was = hurtHero(f, K.damage);
          if (was) f.struck = true;
          if (was === "blocked") { f.push = { dir: f.aim + Math.PI, speed: 170, t: 0.2 }; stop = true; }
        }
        if (part >= 1 || stop) { if (stop && f.kind === "beast") tell("crash", { x: f.x, y: f.y }); if (f.kind === "slime") tell("land", { x: f.x, y: f.y }); f.mode = "rest"; f.t = 0; f.z = 0; }
      } else if (f.mode === "rest" && f.t > K.rest) { f.mode = "walk"; f.t = 0; f.cool = 0.5 + random() * 1.2; }
    }

    function stepShot(s, dt) {
      s.t += dt;
      s.x += Math.cos(s.dir) * s.speed * dt; s.y += Math.sin(s.dir) * s.speed * dt;
      if (s.t > 2.2 || s.x < 0 || s.y < 0 || s.x > map.width || s.y > map.height) { s.gone = true; return; }
      if (s.mine) {
        var foe = S.foes.filter(function (f) { return f.mode !== "dead" && f.mode !== "appear" && dist(f, s) < KINDS[f.kind].radius + 6; })[0];
        if (foe) { s.gone = true; tell("burst", { x: s.x, y: s.y - 14, mine: true }); hurtFoe(foe, s.damage, s.dir); }
      } else if (dist(s, S.hero) < 12) {
        var was = hurtHero({ x: s.x - Math.cos(s.dir) * 20, y: s.y - Math.sin(s.dir) * 20 }, s.damage);
        if (was === "blocked") { s.mine = true; s.dir += Math.PI; s.speed = 260; s.t = 0; s.damage = 3; }        // guarded: sent back
        else if (was) { s.gone = true; tell("burst", { x: s.x, y: s.y - 14 }); }
      }
    }

    /** One step. input: { x, y, attack, roll, shoot, guard }; ignored while S.auto is on. */
    S.step = function (dt, input) {
      S.time += dt;
      fieldAge -= dt;
      if (!field || fieldAge <= 0) { field = distances(S.hero); fieldAge = 0.2; }
      stepHero(dt, S.auto ? think(dt) : input);
      S.foes.forEach(function (f) { if (f.mode !== "dead") stepFoe(f, dt); });
      S.shots.forEach(function (s) { stepShot(s, dt); });
      S.shots = S.shots.filter(function (s) { return !s.gone; });
      S.foes = S.foes.filter(function (f) { return f.mode !== "dead"; });
      if (!S.foes.length) { S.pause -= dt; if (S.pause <= 0 && S.hero.act !== "die") { startWave(); S.pause = 2.2; S.hero.hp = Math.min(MAX_HP, S.hero.hp + 4); } }
    };
    S.restart = restart;
    restart();
    return S;
  }
  return { create: create, KINDS: KINDS, MOVES: MOVES, BODY: BODY };
})();
