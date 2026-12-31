// The people: small 3D figures built from shapes and posed frame by frame, then cut into slices and drawn from any side.
// Taken from the producer's own miko.html, which is based on art/characters.html of
// Baylel-Games/susuki (commit d68c1d9), MIT License, Copyright (c) 2026 Baylel Games. See LICENSE-susuki.txt.
var DemoFigures = (function () {
//CORE-START
var W = 12, H = 12, COUNT = 9, VIEW = 64;
var HEIGHT = null;   // optional per-pixel height buffer (slice index + 1), filled by drawSlice for lightStack
var ZBASE = 0;       // added to the height drawSlice writes: the slice a moving part starts at

function makeSheet(w, h, count) {
  var data = new Uint8ClampedArray(w * count * h * 4);
  function set(z, x, y, c) {
    if (x < 0 || y < 0 || x >= w || y >= h || z < 0 || z >= count) return;
    var i = (y * w * count + z * w + x) * 4;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  function rect(z, x0, y0, x1, y1, c) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(z, x, y, c);
  }
  // rectangle with chamfered corners of size r
  function rr(z, x0, y0, x1, y1, r, c) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var cx = Math.min(x - x0, x1 - x), cy = Math.min(y - y0, y1 - y);
      if (cx + cy < r) continue;
      set(z, x, y, c);
    }
  }
  return { data: data, width: w * count, height: h, set: set, rect: rect, rr: rr };
}

// ---- The game's two characters as animated sprite stacks. Everything is drawn in code. ----
// A character is not placed pixel by pixel. As in tools/make-sprites.js (the flat sprites these replace), each one is a
// small 3D figure of ellipsoids, capsules and a cone, with a pose per frame. Here the figure is cut into slices: every
// pixel of every slice asks which shape its centre lies in. One animation is one object; one frame is one whole sheet.
//
// Figure space is [r, f, z]: r to the figure's right, f the way it faces, z up, in pixels and slices. The figure
// stands on the slice pivot and faces the bottom edge of the slice (+y), so its right hand is on the left of a slice.
//   z0-1    feet            z1-10   legs              z9-11   belt or sash
//   z10-20  torso, arms held out from it, the sword at hand height
//   z19-21  scarf or neck   z19-25  head              z23-28  straw hat (a disc shrinking to a point) or topknot
var CW = 24, CH = 24, CN = 30;        // every character sheet: slice size and count
var DEG = Math.PI / 180, TAU = Math.PI * 2, HIPZ = 10;

function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vMul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function vLen(a) { return Math.sqrt(vDot(a, a)); }
function vNorm(a) { var l = vLen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function lerp(a, b, t) { return a + (b - a) * t; }
function clampN(x, a, b) { return Math.max(a, Math.min(b, x)); }
function vYaw(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[1] * s, -p[0] * s + p[1] * c, p[2]]; }      // + turns towards the right hand
function vPitch(p, a) { var c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c + p[2] * s, -p[1] * s + p[2] * c]; }    // + tips forward
// Blend two key poses: numbers and lists of numbers are mixed, anything else is taken from the nearer key.
function lerpKey(a, b, t) {
  var o = {}, k;
  function one(k) {
    var x = a[k] === undefined ? b[k] : a[k], y = b[k] === undefined ? a[k] : b[k];
    o[k] = typeof x === "number" ? lerp(x, y, t) : Array.isArray(x) && Array.isArray(y) ? x.map(function (v, i) { return lerp(v, y[i], t); }) : t < 0.5 ? x : y;
  }
  for (k in a) one(k);
  for (k in b) if (!(k in o)) one(k);
  return o;
}
function keyAt(keys, t) { t = clampN(t, 0, keys.length - 1); var i = Math.min(Math.floor(t), keys.length - 2); return lerpKey(keys[i], keys[i + 1], t - i); }
// The middle joint of a two-bone limb from a to b, bent towards pole.
function limbJoint(a, b, l1, l2, pole) {
  var ab = vSub(b, a), d = clampN(vLen(ab), 0.01, l1 + l2 - 0.01), n = vNorm(ab);
  var along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  var pp = vNorm(vSub(pole, vMul(n, vDot(pole, n))));
  return vAdd(vAdd(a, vMul(n, along)), vMul(pp, h));
}

var REST = {
  root: [0, 0, 0],            // moves the hips (and everything above); the feet stay where the pose puts them
  lean: 0, twist: 0,          // upper body: tip forward, turn the shoulders (radians)
  pitch: 0, shift: [0, 0, 0], // whole body about the ground point, then moved (falling over)
  handR: [5, 1.5, 3], handL: [-5, 1.5, 3],     // from the hips, leaning with the body but not twisting
  footR: [2.4, 0, 0], footL: [-2.4, 0, 0],     // on the ground, from the ground point
  sword: [0.4, 0.7, -0.5],    // the way the blade points from the right hand (same space as the hands)
  twoHands: 0,                // 1: the left hand holds the hilt below the right
  head: 0,                    // nod (radians, + down)
  kneeOut: 0,                 // 1: the knees fall outward instead of forward (lying down)
  hatAt: null,                // [r, f, z, tilt]: the hat has come off and is here; with hatUnder the body lies on it
  dropped: null,              // [r, f, z, dr, df, dz]: the sword has been let go and lies here
  scarfTail: 0, tails: 0,     // length of the scarf's loose end and of the robe's trailing hem (the swordsman, moving fast)
  spin: 0,                    // whole body turned about the vertical axis (radians)
  flip: 0, pivot: 11,         // somersault (radians, + forward) about a point this high
  maxZ: 0                     // only slices below this are kept (the body on the ground)
};

// Turns a pose into shapes in figure space: prims (solid, the first that holds a pixel colours it) and lines (sword, scabbard).
function buildFigure(S, pose) {
  var P = {}, k;
  for (k in REST) P[k] = REST[k];
  for (k in pose) P[k] = pose[k];
  var prims = [], lines = [], dots = [];
  function whole(p) { var c = [0, 0, P.pivot]; return vAdd(vYaw(vPitch(vAdd(vPitch(vSub(p, c), P.flip), c), P.pitch), P.spin), P.shift); }
  function wdir(v) { return vYaw(vPitch(vPitch(v, P.flip), P.pitch), P.spin); }
  var hip = [P.root[0], P.root[1], HIPZ + P.root[2]];
  function up(p) { return whole(vAdd(vPitch(vYaw(p, P.twist), P.lean), hip)); }      // rides the twisted, leaning upper body
  function udir(v) { return wdir(vPitch(vYaw(v, P.twist), P.lean)); }
  function ln(p) { return whole(vAdd(vPitch(p, P.lean), hip)); }                      // leans but does not twist (hands)
  function ldir(v) { return wdir(vPitch(v, P.lean)); }
  function axes(f) { return [f([1, 0, 0]), f([0, 1, 0]), f([0, 0, 1])]; }
  function ell(c, ax, r, col) { prims.push({ t: 0, c: c, ax: ax, r: r, col: col, br: Math.max(r[0], r[1], r[2]) }); }
  function cap(a, b, ra, rb, col) { prims.push({ t: 1, a: a, b: b, ra: ra, rb: rb, col: col, c: vMul(vAdd(a, b), 0.5), br: vLen(vSub(a, b)) / 2 + Math.max(ra, rb) }); }
  function cone(base, ax, r, h) { prims.push({ t: 2, base: base, ax: ax, r: r, h: h, c: vAdd(base, vMul(ax[2], h / 2)), br: Math.sqrt(r * r + h * h / 4) + 1 }); }

  function hdir(v) { return udir(vPitch(v, P.head)); }
  var headC = up([0, 0.7, 12.3]);
  function hp(v) { return vAdd(headC, hdir(v)); }
  var sd = vNorm(P.sword);
  var handR = ln(P.handR), handL = P.twoHands > 0.5 ? ln(vAdd(P.handR, vMul(sd, -1.6))) : ln(P.handL);
  var side, n;

  // arms and hands first: they are held out from the torso and must not be swallowed by it
  for (n = 0; n < 2; n++) {
    side = n ? -1 : 1;
    var sh = up([side * (S.torsoW - 0.4), 0, 8.3]), hand = side > 0 ? handR : handL;
    var reach = vSub(hand, sh), d = vLen(reach), h2 = d > 8.6 ? vAdd(sh, vMul(reach, 8.6 / d)) : hand;      // a hand never leaves its arm
    var elbow = limbJoint(sh, h2, 4.4, 4.4, ldir([side * 0.6, -0.7, -1]));
    ell(h2, axes(ldir), [1.35, 1.35, 1.35], "skin");
    cap(sh, elbow, S.arm, S.arm, S.sleeve ? "sleeve" : "skin");
    cap(elbow, h2, S.arm, S.cuff, S.sleeve ? "sleeve" : "skin");
  }
  // the straw hat: a wide cone, worn tipped a little forward, or lying where it fell
  function hat() {
    if (P.hatAt) { var a = P.hatAt[3]; cone([P.hatAt[0], P.hatAt[1], P.hatAt[2]], axes(function (v) { return vPitch(v, a); }), 7.2, P.hatUnder ? 3 : 5.5); }
    else { var tdir = function (v) { return hdir(vPitch(v, 0.12)); }; cone(hp(tdir([0, 0, 0.8])), axes(tdir), 7.2, 5.5); }
  }
  if (S.hat && !P.hatUnder) hat();
  if (S.scarf) {
    ell(up([0, 0.3, 9.6]), axes(udir), [2.9, 2.6, 1.3], "scarf");
    ell(up([-1.2, 2.5, 8.0]), axes(udir), [1.5, 1.2, 1.7], "scarf");                // the knot, on his chest below the brim
    if (P.scarfTail) cap(up([0.6, -2.2, 9.6]), up([1.2, -2.2 - P.scarfTail, 9.9 + (P.scarfWave || 0)]), 1.0, 0.9, "scarf");   // the loose end streams behind
    else cap(up([0.6, -2.4, 9.4]), up([1.0, -3.3, 5.6]), 1.0, 0.9, "scarf");                                               // or hangs down his back
  }
  // head
  if (!S.hat && !S.longHair && !S.shortHair) {
    ell(hp([0, -0.2, 1.7]), axes(hdir), [3.4, 3.5, 0.8], "band");
    ell(hp([0, -1.2, 4.3]), axes(hdir), [1.3, 1.5, 1.6], "hair");                 // topknot
    for (n = 0; n < 2; n++) { side = n ? -0.7 : 0.7; cap(hp([side * 2, -3.4, 0.8]), hp([side * 3.2, -5.6, -1.6]), 0.9, 0.8, "band"); }   // headband tails
  }
  if (S.longHair) {
    ell(hp([0, -4.0, -0.2]), axes(hdir), [1.6, 1.0, 0.8], "ribbon");
    cap(hp([0, -3.0, 0.4]), hp([0, -4.4, -5.0]), 1.6, 0.9, "hair");
  }
  ell(hp([0, -1.5, 1.2]), axes(hdir), [3.3, 2.9, 3.0], "hair");
  ell(headC, axes(hdir), [3.2, 3.2, 3.3], "skin");
  dots.push({ p: hp([1.5, 3.1, 0.2]), back: hdir([0, -1, 0]) }, { p: hp([-1.5, 3.1, 0.2]), back: hdir([0, -1, 0]) });
  // body
  ell(up([0, 0, 0.9]), axes(udir), [S.torsoW * 0.93, S.torsoD * 1.08, 1.4], "belt");
  ell(up([0, 0, 4.9]), axes(udir), [S.torsoW, S.torsoD, 5.7], "body");
  if (P.tails) for (n = 0; n < 2; n++) { side = n ? -1 : 1; cap(up([side * 1.8, -1.5, 0.4]), up([side * 2.6, -1.5 - P.tails, 1.2 + side * (P.scarfWave || 0)]), 1.5, 1.1, "body"); }
  // legs
  for (n = 0; n < 2; n++) {
    side = n ? -1 : 1;
    var h = whole([hip[0] + side * S.hipW, hip[1], hip[2] - 0.5]);
    var foot = side > 0 ? P.footR : P.footL, ankle = whole(vAdd(foot, [0, 0, 1.3]));
    var knee = limbJoint(h, ankle, 5.2, 5.2, wdir([side * (0.25 + 2 * P.kneeOut), 1 - P.kneeOut, 0.15]));
    ell(whole(vAdd(foot, [0, 0.9, 0.9])), axes(wdir), [1.3, 1.9, 1.0], "foot");
    cap(h, knee, S.thigh, S.knee, "legs");
    cap(knee, ankle, S.knee, S.shin, "legs");
  }
  if (S.hat && P.hatUnder) hat();

  if (S.saya) lines.push({ a: up([-S.torsoW + 0.4, 2.0, 1.8]), b: up([-S.torsoW - 0.8, -6.0, -0.8]), segs: [[1, "saya"]], rad: 0.8 });
  var L = S.blade + 1.2, segs = [[2.2 / L, "hilt"], [3.4 / L, "guard"], [1, "blade"]];
  if (P.dropped) {
    var a0 = P.dropped.slice(0, 3), dd = vNorm(P.dropped.slice(3));
    lines.push({ a: a0, b: vAdd(a0, vMul(dd, L)), segs: segs, rad: S.thick, sword: true });
  } else {
    lines.push({ a: vAdd(handR, vMul(ldir(sd), -1.2)), b: vAdd(handR, vMul(ldir(sd), S.blade)), segs: segs, rad: S.thick, sword: true });
  }
  return { prims: prims, lines: lines, dots: dots, maxZ: P.maxZ || CN, coat: !!S.coat,
    head: { c: headC, ax: axes(hdir) }, torso: { c: up([0, 0, 4.9]), ax: axes(udir) }, up: up, udir: udir,
    skirt: { a: whole([hip[0], hip[1], hip[2] + 0.6]), b: whole([hip[0], hip[1], hip[2] - 5.6]), ax: axes(wdir) }, hands: [handR, handL] };
}

// Which colour a shape gives the point p, or null when p is outside it.
function primAt(q, p) {
  var v, x, y, z, h;
  if (q.t === 0) {
    v = vSub(p, q.c); x = vDot(v, q.ax[0]) / q.r[0]; y = vDot(v, q.ax[1]) / q.r[1]; z = vDot(v, q.ax[2]) / q.r[2];
    return x * x + y * y + z * z <= 1 ? q.col : null;
  }
  if (q.t === 1) {
    var pa = vSub(p, q.a), ba = vSub(q.b, q.a);
    h = clampN(vDot(pa, ba) / (vDot(ba, ba) || 1), 0, 1);
    return vLen(vSub(pa, vMul(ba, h))) <= lerp(q.ra, q.rb, h) ? q.col : null;
  }
  v = vSub(p, q.base); h = vDot(v, q.ax[2]);                 // the hat: dark rim, woven bands, a darker tip
  if (h < 0 || h > q.h) return null;
  x = vDot(v, q.ax[0]); y = vDot(v, q.ax[1]);
  if (Math.sqrt(x * x + y * y) > (q.r - 0.8) * (1 - h / q.h) + 0.8) return null;
  return h < 1 ? "hatRim" : h > q.h - 1.6 ? "hatTop" : Math.floor(h) % 2 ? "hat" : "hatMid";
}

// Cuts a figure into a sheet of CN slices. trail: earlier positions of the blade, drawn pale where nothing else is.
function figureSheet(fig, pal, trail) {
  var S = makeSheet(CW, CH, CN), N = CW * CH * CN, vox = new Array(N), x, y, z, n, i, p;
  function at(x, y, z) { return (x < 0 || y < 0 || z < 0 || x >= CW || y >= CH || z >= fig.maxZ) ? null : vox[(z * CH + y) * CW + x]; }
  for (z = 0; z < fig.maxZ; z++) for (y = 0; y < CH; y++) for (x = 0; x < CW; x++) {
    p = [11.5 - x, y - 11.5, z + 0.5];
    for (n = 0; n < fig.prims.length; n++) {
      var q = fig.prims[n], dx = p[0] - q.c[0], dy = p[1] - q.c[1], dz = p[2] - q.c[2];
      if (dx * dx + dy * dy + dz * dz > q.br * q.br) continue;
      var c = primAt(q, p);
      if (c) { vox[(z * CH + y) * CW + x] = c; break; }
    }
  }
  // lone pixels flicker when the stack turns: drop any with nothing beside, above or below it
  var drop = [];
  for (z = 0; z < fig.maxZ; z++) for (y = 0; y < CH; y++) for (x = 0; x < CW; x++) {
    if (at(x, y, z) && !at(x - 1, y, z) && !at(x + 1, y, z) && !at(x, y - 1, z) && !at(x, y + 1, z) && !at(x, y, z - 1) && !at(x, y, z + 1)) drop.push((z * CH + y) * CW + x);
  }
  drop.forEach(function (i) { vox[i] = null; });
  // eyes: the skin pixel nearest each eye
  fig.dots.forEach(function (d) {
    for (var s = 0; s <= 2; s += 0.5) {
      var e = vAdd(d.p, vMul(d.back, s)), ex = Math.floor(12 - e[0]), ey = Math.floor(e[1] + 12), ez = Math.floor(e[2]);
      if (at(ex, ey, ez) !== "skin") continue;
      vox[(ez * CH + ey) * CW + ex] = "eye";
      break;
    }
  });
  // thin things: every pixel near the line. Height counts for less than width, so a 1 px blade is still 2 slices thick.
  function line(l, only) {
    var a = l.a, b = l.b, r = l.rad + 0.7, ZS = 0.5;
    var x0 = Math.floor(12 - Math.max(a[0], b[0]) - r), x1 = Math.ceil(12 - Math.min(a[0], b[0]) + r);
    var y0 = Math.floor(Math.min(a[1], b[1]) + 12 - r), y1 = Math.ceil(Math.max(a[1], b[1]) + 12 + r);
    var z0 = Math.floor(Math.min(a[2], b[2]) - 2 * r), z1 = Math.ceil(Math.max(a[2], b[2]) + 2 * r);
    var ba = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * ZS], bb = vDot(ba, ba) || 1;
    for (var z = Math.max(0, z0); z <= Math.min(fig.maxZ - 1, z1); z++) for (var y = Math.max(0, y0); y <= Math.min(CH - 1, y1); y++) for (var x = Math.max(0, x0); x <= Math.min(CW - 1, x1); x++) {
      var pa = [11.5 - x - a[0], y - 11.5 - a[1], (z + 0.5 - a[2]) * ZS], u = clampN(vDot(pa, ba) / bb, 0, 1);
      var seg = null;
      for (var s = 0; s < l.segs.length; s++) if (u <= l.segs[s][0] + 1e-6) { seg = l.segs[s][1]; break; }
      if (vLen(vSub(pa, vMul(ba, u))) > l.rad + (seg === "guard" ? 0.55 : 0)) continue;
      var i = (z * CH + y) * CW + x;
      if (only && vox[i]) continue;
      vox[i] = seg;
    }
  }
  (trail || []).forEach(function (l) { line(l, true); });
  fig.lines.forEach(function (l) { line(l, false); });
  // shade by height: a little darker near the ground
  for (z = 0; z < fig.maxZ; z++) for (y = 0; y < CH; y++) for (x = 0; x < CW; x++) {
    var name = vox[(z * CH + y) * CW + x];
    if (!name) continue;
    var col = pal[name], f = name === "blade" || name === "trail" || name === "eye" ? 1 : 0.88 + 0.12 * z / (CN - 1);
    S.set(z, x, y, [Math.round(col[0] * f), Math.round(col[1] * f), Math.round(col[2] * f)]);
  }
  return S;
}

// ---- the two people: sizes as in tools/make-sprites.js, the blade shorter so a swing stays inside a 24 px slice ----
var SWORDSMAN = {
  hat: true, scarf: true, saya: true, sleeve: true, blade: 8, thick: 0.62,
  torsoW: 4.1, torsoD: 2.9, hipW: 2.0, thigh: 2.4, knee: 2.3, shin: 2.5, arm: 1.5, cuff: 1.9,
  pal: {
    hat: [232, 202, 124], hatRim: [150, 112, 60], hatMid: [204, 168, 96], hatTop: [176, 138, 74],
    body: [62, 92, 162], sleeve: [74, 108, 184], belt: [224, 222, 208], scarf: [206, 54, 54],
    legs: [52, 52, 74], foot: [150, 110, 76], skin: [238, 194, 154], hair: [40, 34, 40], eye: [30, 22, 30],
    blade: [238, 242, 250], hilt: [52, 40, 52], guard: [214, 170, 70], saya: [130, 36, 44], trail: [176, 206, 240]
  }
};
var BANDIT = {
  hat: false, scarf: false, saya: false, sleeve: false, blade: 8, thick: 0.95,
  torsoW: 5.2, torsoD: 3.5, hipW: 2.6, thigh: 2.5, knee: 2.1, shin: 1.8, arm: 1.75, cuff: 1.6,
  pal: {
    body: [132, 86, 52], belt: [196, 48, 44], legs: [98, 96, 78], foot: [60, 44, 40], skin: [214, 160, 116],
    hair: [44, 38, 44], band: [206, 52, 46], eye: [30, 22, 30],
    blade: [206, 208, 200], hilt: [70, 50, 40], guard: [150, 130, 90], trail: [226, 208, 176]
  }
};

// One foot of a run cycle: on the ground going back, lifted coming forward.
function stride(ph, side, reach, lift, wide) { return [side * wide, reach * Math.cos(ph), Math.max(0, -lift * Math.sin(ph))]; }
// Sword direction from a swing angle (0 forward, + to the right) and how far the tip is raised.
function swing(th, el) { return [Math.sin(th * DEG) * Math.cos(el * DEG), Math.cos(th * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)]; }
// Sword direction for an overhead cut: angle up from straight ahead, leaning to one side.
function chop(ph, side) { return [side, Math.cos(ph * DEG), Math.sin(ph * DEG)]; }
function withKeys(k, more) { var o = {}, n; for (n in k) o[n] = k[n]; for (n in more) o[n] = more[n]; return o; }

// Knocked back and bent: `back` scales how far (the swordsman's hat leaves less room behind him).
function hurtKeys(hr, sw, back) {
  return [
    { root: [0, -2.5 * back, -0.6], lean: -0.5 * back, twist: 0.35, head: -0.35, handR: [7.5, 0, 8], handL: [-7.5, -1, 7], sword: sw, footR: [2.6, -3.5, 0], footL: [-2.6, 1.5, 1.2] },
    { root: [0, -2.2 * back, -1.6], lean: 0.25, twist: 0.2, head: 0.3, handR: [6.5, 1.5, 4.5], handL: [-6, 1, 4], sword: sw, footR: [2.6, -3.5, 0], footL: [-2.6, -0.5, 0] },
    { root: [0, -0.8 * back, -0.8], lean: 0.08, twist: 0.05, head: 0.1, handR: hr, handL: [-5, 1.5, 3], sword: sw, footR: [2.6, -2, 0], footL: [-2.6, 0.5, 0] }
  ];
}
// Falls on his back. The feet slide forward as he goes over, so the body ends lying across the pivot, head towards -y;
// the legs fold a little, which is what lets a 28 px figure lie inside a 24 px slice. The sword is let go on frame 2.
// fold: how far the hips sink towards the feet at the end.
function dieKeys(fold, hat) {
  var fall = -Math.PI / 2, K = [
    { pitch: -0.15, shift: [0, 2, 0], lean: -0.2, head: -0.3, root: [0, -0.5, -0.6], handR: [7.5, 0, 8], handL: [-7.5, -1, 7.5], footR: [3, -2.5, 0], footL: [-3, 1.5, 1.5], sword: [0.5, 0.2, 0.8] },
    { pitch: -0.5, shift: [0, 4.5, 0], lean: -0.15, head: -0.3, root: [0, -0.5, -1.6], handR: [8, 0.5, 9], handL: [-8, 0, 9], footR: [3, -1.5, 0], footL: [-3, 2.5, 2], sword: [0.6, 0.1, 0.8] },
    { pitch: -0.95, shift: [0, 7.5, 0.3], lean: -0.05, head: -0.1, root: [0, 0, -0.6 * fold], handR: [8.2, 1, 9], handL: [-8.2, 1, 9.5], footR: [3, 0, 0.5], footL: [-3, 2, 2], kneeOut: 0.3, dropped: [5.5, 2, 6, 0.5, 0.4, 0.75] },
    { pitch: -1.32, shift: [0, 9.5, 1.2], lean: 0, head: 0.1, root: [0, 0, -0.85 * fold], handR: [8.4, 1.5, 8.5], handL: [-8.4, 1.5, 9], footR: [3.2, 0.6, 0.6], footL: [-3.2, 1.6, 1.4], kneeOut: 0.6, dropped: [6, 2.5, 2.4, 0.4, 0.82, 0.33] },
    { pitch: fall, shift: [0, 10.6, 3.6], lean: 0.1, head: 0.25, root: [0, 0, -fold], handR: [8.3, 0, 6.5], handL: [-8.3, 0, 8], footR: [3.4, 0.6, 0], footL: [-3.4, 1.2, 0], kneeOut: 1, dropped: [6.2, 1.8, 0.6, 0.3, 0.95, 0] },
    { pitch: fall, shift: [0, 10.6, 2.6], lean: 0, head: 0.1, root: [0, 0, -fold], handR: [8.5, -0.6, 5.5], handL: [-8.5, -0.6, 9], footR: [3.8, 0, 0], footL: [-3.4, 0.4, 0], kneeOut: 1, dropped: [6.2, 1.8, 0.6, 0.3, 0.95, 0], maxZ: 6 }
  ];
  if (hat) {      // the hat is knocked off behind him and he lands on it
    K[1].hatAt = [0.5, -3.5, 19, -0.5]; K[2].hatAt = [1, -3.9, 9, -0.25]; K[3].hatAt = [1, -3.9, 2, 0];
    K[4].hatAt = [1, -3.9, 0, 0]; K[5].hatAt = [1, -3.9, 0, 0]; K[4].hatUnder = K[5].hatUnder = true;
  }
  return K;
}

// Each animation is { frames, fps, pose(t) } with t in frames, and optionally trail: the frames whose blade leaves a streak.
var ANIMS = {
  swordsman: (function () {
    var slashKeys = [   // th: swing angle, el: tip raised (degrees); both hands on the hilt. Winds up to his right, cuts across the front on frame 3.
      { th: 55, el: 15, twist: 0.3, lean: 0.0, root: [0, -0.5, -0.5], footL: [-2.4, 1.5, 0], footR: [2.6, -1.5, 0], hz: 6.0, rad: 3.6 },
      { th: 112, el: 26, twist: 0.75, lean: -0.06, root: [0.2, -1.0, -1.0], footL: [-2.4, 1.5, 0], footR: [2.8, -2.2, 0], hz: 7.2, rad: 3.4 },
      { th: 136, el: 34, twist: 0.95, lean: -0.08, root: [0.2, -1.2, -1.4], footL: [-2.4, 1.5, 0], footR: [2.8, -2.2, 0], hz: 7.8, rad: 3.2 },
      { th: 12, el: 2, twist: 0.0, lean: 0.12, root: [0, -0.8, -2.0], footL: [-2.2, 5.0, 0], footR: [2.8, -2.6, 0], hz: 6.5, rad: 3.6 },
      { th: -98, el: -12, twist: -0.8, lean: 0.16, root: [0.5, 0.2, -2.4], footL: [-2.2, 5.5, 0], footR: [2.8, -2.6, 0], hz: 5.0, rad: 3.6 },
      { th: -128, el: -18, twist: -0.95, lean: 0.14, root: [0.4, 0.2, -2.2], footL: [-2.2, 5.5, 0], footR: [2.8, -2.6, 0], hz: 4.5, rad: 3.4 },
      { th: -75, el: -22, twist: -0.5, lean: 0.1, root: [0.3, 0, -1.2], footL: [-2.3, 4.0, 0], footR: [2.7, -2.0, 0], hz: 4.0, rad: 3.4 },
      { th: 10, el: -24, twist: -0.1, lean: 0.04, root: [0, -0.2, -0.4], footL: [-2.4, 2.2, 0], footR: [2.6, -1.4, 0], hz: 3.4, rad: 3.6 }
    ];
    return {
      idle: { frames: 4, fps: 6, pose: function (t) { var b = -0.75 + 0.75 * Math.cos(t / 4 * TAU);      // breathes: sinks and rises a slice
        return { root: [0, 0, b], twist: 0.18, handR: [5.3, 1.2, 2.6 - b * 0.4], handL: [-4.6, 2.2, 2.4], sword: [0.5, 0.62, -0.6], footR: [2.6, -1.3, 0], footL: [-2.4, 1.4, 0] }; } },
      run: { frames: 8, fps: 12, pose: function (t) { var ph = t / 8 * TAU;
        return { root: [0, -0.5, -1.6 + 1.6 * Math.abs(Math.sin(ph))], lean: 0.22, twist: 0.2 * Math.cos(ph), head: -0.1,
          footR: stride(ph, 1, 5.2, 3.6, 2.2), footL: stride(ph + Math.PI, -1, 5.2, 3.6, 2.2), scarfTail: 3, scarfWave: 0.8 * Math.sin(ph * 2),
          handR: [5.6, -2.2 + 0.8 * Math.cos(ph), 2.6], sword: [0.32, -0.9, -0.16 + 0.08 * Math.sin(ph)], handL: [-5.2, 3.6 * Math.cos(ph), 3.2] }; } },
      slash: { frames: 8, fps: 18, trail: [3, 4], pose: function (t) { var k = keyAt(slashKeys, t), d = swing(k.th, k.el);
        return withKeys(k, { handR: [k.rad * Math.sin(k.th * 0.8 * DEG), k.rad * Math.cos(k.th * 0.8 * DEG), k.hz], sword: d, twoHands: 1, head: 0.05 }); } },
      dash: { frames: 4, fps: 14, pose: function (t) { var ph = t / 4 * TAU;                               // low and far forward, robe and scarf streaming
        return { root: [0, 0, -3.4 + 0.6 * Math.abs(Math.sin(ph))], lean: 0.5, head: -0.5, twist: 0.12 * Math.cos(ph), shift: [0, -2.5, 0],
          footR: stride(ph, 1, 5.0, 2.6, 2.2), footL: stride(ph + Math.PI, -1, 5.0, 2.6, 2.2), scarfTail: 5, tails: 5, scarfWave: 0.9 * Math.sin(ph),
          handR: [5.4, -2.0, 2.4], sword: [0.45, -0.8, -0.62], handL: [-5.0, -3.0 + 0.6 * Math.sin(ph), 4.6] }; } },
      hurt: { frames: 3, fps: 10, pose: function (t) { return keyAt(hurtKeys([5.3, 1.2, 2.8], [0.6, 0.3, 0.6], 0.5), t); } },
      die: { frames: 6, fps: 10, pose: function (t) { return keyAt(dieKeys(4.5, true), t); } }
    };
  })(),
  bandit: (function () {
    var slashKeys = [   // an overhead cut from his right shoulder down to his left: raised and held for frames 1-3, down on frame 4
      { ph: 75, side: 0.3, hand: [2.0, 3.0, 8.0], lean: 0.0, root: [0, 0, 0], footL: [-3.2, 1.0, 0], footR: [3.2, -1.0, 0] },
      { ph: 108, side: 0.45, hand: [2.2, 2.2, 10.6], lean: -0.1, root: [0, -0.6, 0], footL: [-3.2, 1.0, 0], footR: [3.2, -1.6, 0] },
      { ph: 120, side: 0.5, hand: [2.3, 1.4, 11.2], lean: -0.16, root: [0, -1.0, 0.3], footL: [-3.2, 1.0, 0], footR: [3.2, -2.0, 0] },
      { ph: 126, side: 0.5, hand: [2.3, 1.0, 11.4], lean: -0.2, root: [0, -1.2, 0.4], footL: [-3.2, 1.6, 0.8], footR: [3.2, -2.0, 0] },
      { ph: 6, side: 0.0, hand: [0.6, 2.4, 6.6], lean: 0.2, root: [0, -1.0, -1.4], footL: [-3.0, 4.5, 0], footR: [3.2, -2.4, 0] },
      { ph: -42, side: -0.4, hand: [-0.6, 3.6, 3.6], lean: 0.36, root: [0, -0.6, -2.2], footL: [-3.0, 5.0, 0], footR: [3.2, -2.4, 0] },
      { ph: -34, side: -0.4, hand: [-0.4, 3.6, 3.6], lean: 0.28, root: [0, -0.4, -1.6], footL: [-3.0, 4.4, 0], footR: [3.2, -2.0, 0] },
      { ph: 30, side: 0.1, hand: [1.8, 3.2, 6.0], lean: 0.1, root: [0, 0, -0.4], footL: [-3.1, 2.6, 0], footR: [3.2, -1.2, 0] }
    ];
    return {
      idle: { frames: 4, fps: 5, pose: function (t) { var b = -0.75 + 0.75 * Math.cos(t / 4 * TAU);      // the blade rests on his shoulder
        return { root: [0, 0, b - 0.4], lean: 0.08, twist: -0.12, handR: [4.6, 2.8, 6.4], sword: [0.1, -0.62, 0.78], handL: [-6.2, 0.6, 1.6 - b * 0.5], footR: [3.4, -0.8, 0], footL: [-3.4, 0.8, 0] }; } },
      run: { frames: 8, fps: 11, pose: function (t) { var ph = t / 8 * TAU;                                 // charges with the blade up
        return { root: [0, 0.4, -1.9 + 1.6 * Math.abs(Math.sin(ph))], lean: 0.22, twist: 0.22 * Math.cos(ph),
          footR: stride(ph, 1, 5.0, 3.8, 3.0), footL: stride(ph + Math.PI, -1, 5.0, 3.8, 3.0),
          handR: [5.0, 2.6, 6.6 + 0.7 * Math.sin(ph * 2)], sword: [0.12, 0.2 + 0.12 * Math.cos(ph), 0.95], handL: [-6.0, 3.8 * Math.cos(ph), 3.0] }; } },
      slash: { frames: 8, fps: 16, trail: [4, 5], pose: function (t) { var k = keyAt(slashKeys, t);
        return withKeys(k, { handR: k.hand, sword: chop(k.ph, k.side), twoHands: 1, head: k.lean > 0.15 ? 0.15 : -0.1 }); } },
      hurt: { frames: 3, fps: 10, pose: function (t) { return keyAt(hurtKeys([4.6, 2.8, 6.4], [0.5, -0.2, 0.85], 0.7), t); } },
      die: { frames: 6, fps: 10, pose: function (t) { return keyAt(dieKeys(6, false), t); } }
    };
  })()
};

// ---- the new character: shape numbers and colours are all that differ from the swordsman ----
var MIKO = {
  hat: false, scarf: false, saya: false, sleeve: true, longHair: true, blade: 5, thick: 0.62,
  torsoW: 3.6, torsoD: 2.7, hipW: 1.7, thigh: 2.1, knee: 2.0, shin: 2.2, arm: 1.5, cuff: 2.4,
  pal: {
    hat: [232, 202, 124], hatRim: [150, 112, 60], hatMid: [204, 168, 96], hatTop: [176, 138, 74],
    body: [198, 44, 52], sleeve: [222, 60, 64], belt: [244, 240, 226], legs: [150, 30, 44], foot: [236, 232, 222],
    skin: [246, 206, 170], hair: [36, 28, 40], ribbon: [250, 246, 236], eye: [30, 22, 30],
    blade: [238, 242, 250], hilt: [52, 40, 52], guard: [214, 170, 70], trail: [255, 190, 190]
  }
};
var MIKO_PAINTS = [
  { name: "红衣", robe: [198, 44, 52], scarf: [222, 60, 64] },
  { name: "白衣红袴", robe: [240, 236, 228], scarf: [198, 44, 52] }
];
ANIMS.miko = withKeys(ANIMS.swordsman, {
  dance: { frames: 8, fps: 8, pose: function (t) { var ph = t / 8 * TAU, w = Math.sin(ph);   // sways, one arm up and then the other
    return { root: [0.8 * w, 0, -1.2 + 1.2 * Math.abs(w)], twist: 0.55 * w, head: -0.15,
      handR: [6.2, 1.5, 6.5 + 4 * w], handL: [-6.2, 1.5, 6.5 - 4 * w], sword: [0.25, 0.1, 0.96],
      footR: [2.4, 0.8 * w, Math.max(0, 1.4 * w)], footL: [-2.4, -0.8 * w, Math.max(0, -1.4 * w)] }; } }
});

// The palette of a character with a paint's colours put in.
function charPalette(S, paint) {
  var pal = {}, k;
  for (k in S.pal) pal[k] = S.pal[k];
  if (paint.robe) { pal.body = paint.robe; pal.sleeve = [Math.min(255, paint.robe[0] * 1.18), Math.min(255, paint.robe[1] * 1.18), Math.min(255, paint.robe[2] * 1.14)]; }
  if (paint.scarf) pal.scarf = paint.scarf;
  if (paint.robe && S === MIKO) pal.sleeve = paint.robe;
  if (paint.vest) pal.body = paint.vest;
  if (paint.sash) { pal.belt = paint.sash; pal.band = [Math.min(255, paint.sash[0] * 1.05), paint.sash[1], paint.sash[2]]; }
  return pal;
}

// A build function for one animation of one character: every frame is a whole sheet of the same size.
// loop is the animation's length; one that plays once (slash, hurt, die) is held on its last frame by the game.
function charAnim(who, name) {
  return function (paint) {
    var S = who === "swordsman" ? SWORDSMAN : who === "miko" ? MIKO : BANDIT, A = ANIMS[who][name], pal = charPalette(S, paint), frames = [];
    for (var f = 0; f < A.frames; f++) {
      var trail = [];
      if ((A.trail || []).indexOf(f) >= 0) for (var s = 3; s < 12; s++) {       // the blade's path since a quarter of the way from the frame before
        var sw = buildFigure(S, A.pose(f - 1 + s / 12)).lines.filter(function (l) { return l.sword; })[0];
        trail.push({ a: vAdd(sw.a, vMul(vSub(sw.b, sw.a), 0.5)), b: sw.b, segs: [[1, "trail"]], rad: 0.6 });
      }
      frames.push(figureSheet(buildFigure(S, A.pose(f)), pal, trail));
    }
    var sheet = frames[0];
    sheet.frames = frames; sheet.fps = A.fps; sheet.loop = A.frames / A.fps;
    return sheet;
  };
}

// One entry of OBJECTS. Paint 0 is the look the game uses.
var SWORDSMAN_PAINTS = [
  { name: "Blue robe, red scarf", robe: [62, 92, 162], scarf: [206, 54, 54] },
  { name: "Pine robe, gold scarf", robe: [50, 108, 92], scarf: [224, 172, 62] }
];
var BANDIT_PAINTS = [
  { name: "Brown vest, red sash", vest: [132, 86, 52], sash: [196, 48, 44] },
  { name: "Slate vest, ochre sash", vest: [92, 96, 110], sash: [208, 152, 56] }
];
function character(who, anim, name, note) {
  return {
    id: who + "-" + anim, name: name, w: 24, h: 24, count: 30, view: 96, pos: [48, 74],
    maxSpacing: 1.5, shadowSlice: 1, sheetScale: 3, lightScale: 1, build: charAnim(who, anim),
    paintLabel: "配色",
    note: note + "",
    paints: who === "swordsman" ? SWORDSMAN_PAINTS : who === "miko" ? MIKO_PAINTS : BANDIT_PAINTS
  };
}

// Records how far each slice's pixels reach from the slice centre, so drawSlice can skip the empty space around them.
function measureSheet(sheet, w, h, count) {
  var hw = Math.floor(w / 2), hh = Math.floor(h / 2), rad = new Uint16Array(count);
  for (var z = 0; z < count; z++) {
    var m = 0;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (!sheet.data[(y * sheet.width + z * w + x) * 4 + 3]) continue;
      var dx = Math.max(Math.abs(x - hw), Math.abs(x + 1 - hw)), dy = Math.max(Math.abs(y - hh), Math.abs(y + 1 - hh));
      if (dx * dx + dy * dy > m) m = dx * dx + dy * dy;
    }
    rad[z] = m ? Math.ceil(Math.sqrt(m)) + 1 : 0;
  }
  sheet.rad = rad;
  return sheet;
}

// Draws one slice into buf (VIEW x VIEW RGBA) with nearest neighbor sampling.
// transform = translate(pos) * translate(0, -lift) * scale(1, squash) * rotate(turn)
function drawSlice(buf, sheet, z, px, py, turn, squash, lift, flat) {
  var cos = Math.cos(turn), sin = Math.sin(turn);
  var hw = Math.floor(W / 2), hh = Math.floor(H / 2);
  var R = sheet.rad ? sheet.rad[z] : Math.ceil(Math.sqrt(W * W + H * H) / 2) + 1;
  var cy = py - lift, data = sheet.data, sw = sheet.width;   // locals: the loop must not look these up per pixel
  var y0 = Math.max(0, Math.floor(cy - R * squash)), y1 = Math.min(VIEW - 1, Math.ceil(cy + R * squash));
  var x0 = Math.max(0, Math.floor(px - R)), x1 = Math.min(VIEW - 1, Math.ceil(px + R));
  for (var y = y0; y <= y1; y++) {
    var ey = (y + 0.5 - cy) / squash;
    for (var x = x0; x <= x1; x++) {
      var ex = x + 0.5 - px;
      var sx = Math.floor(ex * cos + ey * sin + hw);
      var sy = Math.floor(-ex * sin + ey * cos + hh);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      var si = (sy * sw + z * W + sx) * 4;
      if (data[si + 3] === 0) continue;
      var di = (y * VIEW + x) * 4;
      if (flat) {
        if (buf[di + 3] === 0) { buf[di] = flat[0]; buf[di + 1] = flat[1]; buf[di + 2] = flat[2]; buf[di + 3] = flat[3]; }
      } else {
        buf[di] = data[si]; buf[di + 1] = data[si + 1]; buf[di + 2] = data[si + 2]; buf[di + 3] = 255;
        if (HEIGHT) HEIGHT[y * VIEW + x] = z + 1 + ZBASE;
      }
    }
  }
}

// Animation. The sheet a build function returns may carry any of these:
//   frames, fps   [sheet, sheet1, ...] with the sheet itself first: whole redrawn sheets shown in turn (legs, wings)
//   parts         [{ sheet, w, h, count, at: [x, y], z, turn(t), move(t), lift(t) }]: smaller stacks that ride on this one.
//                 at is where the part's centre sits in this sheet's slice coordinates, z the slice it starts at.
//                 turn is radians relative to the body, move is [dx, dy] in slice px, lift is whole slices.
//   blink         [{ c, off, period, on, phase }]: lamp colour c shows as colour off outside its on-time
//   bob(t)        px the whole object rises; the ground shadow stays put
//   loop          seconds after which everything repeats
// t is seconds. With none of these set, drawStack draws exactly what it drew before.
function frameOf(s, t) { return s.frames ? s.frames[Math.floor(t * (s.fps || 8) + 1e-6) % s.frames.length] : s; }
function isAnimated(s) { return !!(s.frames || s.parts || s.blink || s.bob); }

// Call once per built sheet: measures every frame and part, and gathers the parts' lamp colours.
function prepareSheet(sheet, w, h, count) {
  var em = (sheet.emissive || []).slice();
  (sheet.frames || [sheet]).forEach(function (f) { measureSheet(f, w, h, count); });
  (sheet.parts || []).forEach(function (p) {
    (p.sheet.frames || [p.sheet]).forEach(function (f) { measureSheet(f, p.w, p.h, p.count); });
    em = em.concat(p.sheet.emissive || []);
  });
  sheet.emissive = em; sheet.emSet = null;
  return sheet;
}

// Slices are drawn bottom to top across the body and its parts together, so a part is covered by whatever is above it.
function drawStack(buf, sheet, px, py, turn, squash, spacing, t) {
  t = t || 0;
  var body = frameOf(sheet, t), parts = sheet.parts || [], live = [], top = COUNT, n, z;
  var cos = Math.cos(turn), sin = Math.sin(turn), bw = W, bh = H, hw = Math.floor(W / 2), hh = Math.floor(H / 2);
  if (sheet.bob) py -= Math.round(sheet.bob(t));
  for (n = 0; n < parts.length; n++) {
    var p = parts[n], m = p.move ? p.move(t) : [0, 0];
    var dx = p.at[0] + m[0] + 0.5 - hw, dy = p.at[1] + m[1] + 0.5 - hh;
    var L = { p: p, sheet: frameOf(p.sheet, t), x: px + dx * cos - dy * sin, y: py + (dx * sin + dy * cos) * squash,
              turn: turn + (p.turn ? p.turn(t) : 0), z: p.z + (p.lift ? Math.round(p.lift(t)) : 0) };
    live.push(L);
    top = Math.max(top, L.z + p.count);
  }
  for (z = 0; z < top; z++) {
    var lift = Math.round(z * spacing);
    if (z < COUNT) drawSlice(buf, body, z, px, py, turn, squash, lift, null);
    for (n = 0; n < live.length; n++) {
      var q = live[n], zi = z - q.z;
      if (zi < 0 || zi >= q.p.count) continue;
      W = q.p.w; H = q.p.h; ZBASE = q.z;
      drawSlice(buf, q.sheet, zi, q.x, q.y, q.turn, squash, lift, null);
      W = bw; H = bh; ZBASE = 0;
    }
  }
}

// Switches blinking lamps off for this frame. Run it after drawStack and before lightStack, so an unlit lamp casts no halo.
function blinkStack(buf, sheet, t) {
  var list = sheet.blink || [], map = null, n;
  for (n = 0; n < list.length; n++) {
    var b = list[n], ph = ((t / b.period + (b.phase || 0)) % 1 + 1) % 1;
    if (ph < (b.on === undefined ? 0.5 : b.on)) continue;
    var c = new Uint8ClampedArray(3); c[0] = b.c[0]; c[1] = b.c[1]; c[2] = b.c[2];   // round the way the sheet does
    (map = map || {})[c[0] << 16 | c[1] << 8 | c[2]] = b.off;
  }
  if (!map) return;
  for (var i = 0; i < buf.length; i += 4) {
    if (buf[i + 3] !== 255) continue;
    var o = map[buf[i] << 16 | buf[i + 1] << 8 | buf[i + 2]];
    if (o) { buf[i] = o[0]; buf[i + 1] = o[1]; buf[i + 2] = o[2]; }
  }
}

function bounds(buf) {
  var minX = VIEW, minY = VIEW, maxX = -1, maxY = -1;
  for (var y = 0; y < VIEW; y++) for (var x = 0; x < VIEW; x++) {
    if (buf[(y * VIEW + x) * 4 + 3] === 255) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  return maxX < 0 ? { w: 0, h: 0 } : { w: maxX - minX + 1, h: maxY - minY + 1 };
}

function outlineStack(buf, c) {
  var mark = [];
  for (var y = 0; y < VIEW; y++) for (var x = 0; x < VIEW; x++) {
    var i = (y * VIEW + x) * 4;
    if (buf[i + 3] === 255) continue;
    if ((x > 0 && buf[i - 4 + 3] === 255) || (x < VIEW - 1 && buf[i + 4 + 3] === 255) ||
        (y > 0 && buf[i - VIEW * 4 + 3] === 255) || (y < VIEW - 1 && buf[i + VIEW * 4 + 3] === 255)) mark.push(i);
  }
  for (var k = 0; k < mark.length; k++) {
    var j = mark[k];
    buf[j] = c[0]; buf[j + 1] = c[1]; buf[j + 2] = c[2]; buf[j + 3] = 254;
  }
}
// Lighting pass, run on the finished frame. height holds slice index + 1 for every drawn pixel, 0 where empty.
// The light comes from compass angle lightDeg in screen space (0 = top of the screen, 90 = right).
// Tops stay at full brightness. Walls get brighter when the light is in front and darker when it is behind.
// A pixel with something taller between it and the light is shaded; an edge that drops off toward the light is lit.
// Colours listed in sheet.emissive stay full bright and spill a soft halo onto the hull and the ground.
// k scales the sampling distances and the halo for higher resolution sheets (1 for small objects, 2 for the gunship).
function lightStack(buf, height, sheet, lightDeg, k) {
  k = k || 1;
  var a = lightDeg * Math.PI / 180, lx = Math.sin(a), ly = -Math.cos(a);
  var sx = lx > 0.2 ? 1 : lx < -0.2 ? -1 : 0, wx = Math.abs(lx);
  var em = sheet.emSet;
  if (!em) {
    em = sheet.emSet = {};
    (sheet.emissive || []).forEach(function (c) {
      var t = new Uint8ClampedArray(3); t[0] = c[0]; t[1] = c[1]; t[2] = c[2];
      em[t[0] << 16 | t[1] << 8 | t[2]] = 1;
    });
  }
  function hAt(x, y) { return (x < 0 || y < 0 || x >= VIEW || y >= VIEW) ? 0 : height[y * VIEW + x]; }
  var acc = new Float32Array(VIEW * VIEW * 3), lamps = [];
  var x, y, p, i;
  for (y = 0; y < VIEW; y++) for (x = 0; x < VIEW; x++) {
    p = y * VIEW + x; i = p * 4;
    if (buf[i + 3] !== 255) continue;
    if (em[buf[i] << 16 | buf[i + 1] << 8 | buf[i + 2]]) { lamps.push(p); continue; }
    if (sheet.unlit && sheet.unlit[buf[i] << 16 | buf[i + 1] << 8 | buf[i + 2]]) continue;
    var h = height[p], f = 1;
    if (hAt(x, y - 1) > h) f = 0.82 + 0.3 * ly;                        // wall: lit from the front, dim from behind
    if (sx !== 0) {
      var toward = hAt(x + sx * 2 * k, y), away = hAt(x - sx * 2 * k, y);
      if (toward >= h + 2 * k) f *= 1 - 0.38 * wx;                     // in the shade of something taller
      else if (toward < h - k) f *= 1 + 0.28 * wx;                     // edge facing the light
      if (away < h - k && toward >= h - k) f *= 1 - 0.16 * wx;         // edge facing away
    }
    if (ly < -0.2 && hAt(x, y - 3 * k) > h + 4 * k) f *= 1 + 0.3 * ly; // cast shadow from a taller part behind
    if (ly > 0.2 && hAt(x, y + 3 * k) > h + k) f *= 1 - 0.3 * ly;      // or from one in front
    f *= 0.92;
    buf[i] = buf[i] * f * 0.95; buf[i + 1] = buf[i + 1] * f; buf[i + 2] = Math.min(255, buf[i + 2] * f * 1.06);
  }
  // halo: each lamp pixel adds a little of its colour to everything within about 4 px
  var R = 4 * k, RR = R + 0.3, gain = 0.085 / (k * k);
  for (var n = 0; n < lamps.length; n++) {
    p = lamps[n]; i = p * 4;
    var px = p % VIEW, py = (p - px) / VIEW, r = buf[i], g = buf[i + 1], b = buf[i + 2];
    for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > RR || d === 0) continue;
      var qx = px + dx, qy = py + dy;
      if (qx < 0 || qy < 0 || qx >= VIEW || qy >= VIEW) continue;
      var w = (1 - d / RR); w = w * w * gain;
      var q = (qy * VIEW + qx) * 3;
      acc[q] += r * w; acc[q + 1] += g * w; acc[q + 2] += b * w;
    }
  }
  for (p = 0; p < VIEW * VIEW; p++) {
    var m = Math.max(acc[p * 3], acc[p * 3 + 1], acc[p * 3 + 2]);
    if (m < 3) continue;
    i = p * 4;
    if (buf[i + 3] >= 254) {                                           // hull or outline: add the light
      if (buf[i + 3] === 255 && em[buf[i] << 16 | buf[i + 1] << 8 | buf[i + 2]]) continue;
      buf[i] = Math.min(255, buf[i] + acc[p * 3]); buf[i + 1] = Math.min(255, buf[i + 1] + acc[p * 3 + 1]);
      buf[i + 2] = Math.min(255, buf[i + 2] + acc[p * 3 + 2]);
    } else if (buf[i + 3] === 0) {                                     // empty: a translucent glow over the ground
      buf[i] = acc[p * 3] / m * 255; buf[i + 1] = acc[p * 3 + 1] / m * 255; buf[i + 2] = acc[p * 3 + 2] / m * 255;
      buf[i + 3] = Math.min(170, m * 1.5);
    }
  }
}
//CORE-END

// The game's two characters. Each object is ONE animation of one character, drawn as a stack with redrawn frames:
// every object is 30 slices of 24 x 24 px, so the game can swap one for another. fps and the number of frames are the
// game's timing; loop is frames / fps. slash, hurt and die play once in the game, which holds their last frame.
// Paint 0 is the look the game uses.
// ---- 48 x 48 x 60: the same figure and the same poses, sampled twice as finely, with a layer of detail on top ----
function hdSheet(fig, pal, trail, N2) {
  var W2 = 48, H2 = 48, S2 = makeSheet(W2, H2, N2), vox = new Array(W2 * H2 * N2), x, y, z, n;
  var top = fig.maxZ < CN ? fig.maxZ * 2 : N2;
  function local(p, f) { var v = vSub(p, f.c); return [vDot(v, f.ax[0]), vDot(v, f.ax[1]), vDot(v, f.ax[2])]; }
  function ball(p, c, r) { return vLen(vSub(p, c)) <= r; }
  var bow = [fig.up([1.5, -3.3, 1.2]), fig.up([-1.5, -3.3, 1.2])], tail = [fig.up([0.7, -3.4, -2.0]), fig.up([-0.7, -3.4, -2.0])];
  function colourAt(p) {
    var col = null, i;
    for (i = 0; i < fig.prims.length; i++) {
      var q = fig.prims[i];
      if (vLen(vSub(p, q.c)) > q.br) continue;
      col = primAt(q, p);
      if (col) break;
    }
    if (fig.coat && (!col || col === "legs")) {          // a long coat, open at the front
      var cs = fig.skirt, cb = vSub(cs.b, cs.a), ct = vDot(vSub(p, cs.a), cb) / vDot(cb, cb) / 1.4;
      if (ct >= 0 && ct <= 1) {
        var cd = vSub(p, vAdd(cs.a, vMul(cb, ct * 1.4))), cr = vDot(cd, cs.ax[0]), cf = vDot(cd, cs.ax[1]);
        var wr = lerp(3.3, 4.8, ct), wf = lerp(2.7, 3.6, ct), gap = 0.5 + ct * 1.9;
        if (cr * cr / (wr * wr) + cf * cf / (wf * wf) <= 1 && !(cf > 0.3 && Math.abs(cr) < gap))
          col = ct > 0.92 || (cf > 0.3 && Math.abs(cr) < gap + 0.45) ? "trim" : cf < 0 && Math.abs(cr) < 0.5 ? "coatShade" : "coat";
      }
    }
    // hakama: a pleated skirt from the waist to below the knees
    if (!fig.coat && (!col || col === "legs")) {
      var sk = fig.skirt, ba = vSub(sk.b, sk.a), t = vDot(vSub(p, sk.a), ba) / vDot(ba, ba);
      if (t >= 0 && t <= 1) {
        var d = vSub(p, vAdd(sk.a, vMul(ba, t))), r = vDot(d, sk.ax[0]), f = vDot(d, sk.ax[1]);
        var rr = lerp(3.1, 4.6, t), ff = lerp(2.5, 3.5, t);
        if (r * r / (rr * rr) + f * f / (ff * ff) <= 1) {
          col = t > 0.9 ? "hem" : Math.floor((Math.atan2(r, f) + Math.PI) / (Math.PI / 9)) % 2 ? "hakama" : "hakamaDark";
        }
      }
    }
    if (!col && !fig.coat) for (i = 0; i < 2; i++) {
      if (ball(p, bow[i], 1.25)) col = "belt";
      else if (ball(p, tail[i], 0.9)) col = "belt";
    }
    // collar, a white V on the chest, and white cords at the sleeve ends
    if (col === "body") {
      var b = local(p, fig.torso);
      if (b[1] > 1.0 && b[2] > -0.2 && Math.abs(Math.abs(b[0]) - b[2] * 0.42) < 0.5) col = "collar";
    }
    if (col === "sleeve") for (i = 0; i < 2; i++) { var hd = vLen(vSub(p, fig.hands[i])); if (hd > 1.8 && hd < 2.15) col = "collar"; }
    return col;
  }
  // the face and hair, in the head's own space: r to her right, f forward, u up
  function headDetail(p, col) {
    var h = local(p, fig.head), r = h[0], f = h[1], u = h[2], a = Math.abs(r);
    var dist = Math.sqrt(r * r + f * f + u * u);
    var fringe = 2.05 + 0.4 * Math.abs(((r * 1.15 + 10) % 2) - 1) - (a > 2.4 ? 2.6 : 0);
    if (dist < 3.75 && f > 0.6 && u > fringe && (!col || col === "skin" || col === "hair")) return u > 2.7 && u < 3.2 && a < 2.4 ? "hairHi" : "hair";
    if (col === "hair") return u > 2.4 && u < 3.1 ? "hairHi" : col;
    if (col !== "skin" || dist > 3.4 || f < 1.6) return col;
    if (a > 0.8 && a < 1.8 && u > -0.4 && u < 0.75) {              // eyes: lash on top, a highlight, a warm iris below
      if (u > 0.3) return "eye";
      if (u > -0.1 && a < 1.3) return "eyeHi";
      return "iris";
    }
    if (a > 1.6 && a < 2.6 && u > -1.35 && u < -0.6) return "blush";
    if (a < 0.55 && u > -1.85 && u < -1.3) return "mouth";
    return col;
  }
  for (z = 0; z < top; z++) for (y = 0; y < H2; y++) for (x = 0; x < W2; x++) {
    var p = [(23.5 - x) / 2, (y - 23.5) / 2, (z + 0.5) / 2];
    var c = headDetail(p, colourAt(p));
    for (n = 0; n < fig.lines.length; n++) {                        // the short sword, drawn over everything
      var l = fig.lines[n], ab = vSub(l.b, l.a), u = clampN(vDot(vSub(p, l.a), ab) / vDot(ab, ab), 0, 1), seg = null;
      for (var k = 0; k < l.segs.length; k++) if (u <= l.segs[k][0] + 1e-6) { seg = l.segs[k][1]; break; }
      if (vLen(vSub(p, vAdd(l.a, vMul(ab, u)))) <= (seg === "guard" ? 1.0 : seg === "blade" ? 0.5 * (1 - 0.5 * u * u) + 0.2 : 0.55)) c = seg;
    }
    if (!c) for (n = 0; n < trail.length; n++) {
      var tb = vSub(trail[n].b, trail[n].a), tu = clampN(vDot(vSub(p, trail[n].a), tb) / (vDot(tb, tb) || 1), 0, 1);
      if (vLen(vSub(p, vAdd(trail[n].a, vMul(tb, tu)))) <= (trail[n].rad || 0.7)) { c = trail[n].col || (tu > 0.7 ? "trailHi" : "trail"); break; }
    }
    if (c) vox[(z * H2 + y) * W2 + x] = c;
  }
  var flat = { fx: 1, trail: 1, trailHi: 1, skin: 1, blush: 1, eye: 1, eyeHi: 1, iris: 1, brow: 1, mouth: 1, blade: 1 };
  for (z = 0; z < top; z++) for (y = 0; y < H2; y++) for (x = 0; x < W2; x++) {
    var name = vox[(z * H2 + y) * W2 + x];
    if (!name) continue;
    var rgb = pal[name], g = flat[name] ? 1 : 0.86 + 0.14 * z / (N2 - 1);
    S2.set(z, x, y, [Math.round(rgb[0] * g), Math.round(rgb[1] * g), Math.round(rgb[2] * g)]);
  }
  return S2;
}
function hdPalette(paint) {
  var white = paint.robe[1] > 200, pal = charPalette(MIKO, paint);
  return withKeys(pal, { hakama: [188, 36, 50], hakamaDark: [142, 24, 46], hem: [112, 18, 38], collar: white ? [200, 44, 56] : [250, 246, 236],
    belt: white ? [200, 44, 56] : [244, 240, 226], hairHi: [92, 74, 108], eye: [40, 22, 34], eyeHi: [255, 255, 255], iris: [176, 58, 70],
    brow: [86, 58, 66], blush: [242, 148, 140], mouth: [182, 74, 76], ribbon: [232, 56, 70], trail: [255, 176, 186], trailHi: [255, 240, 244], fx: [130, 236, 255] });
}
var MIKO_HD = withKeys(MIKO, { blade: 7 });
// an original swordsman of this project: copper short hair, long teal coat, orange scarf, long sword
var HERO = { hat: false, scarf: true, saya: true, sleeve: true, shortHair: true, coat: true, blade: 8.5, thick: 0.62,
  torsoW: 4.3, torsoD: 2.9, hipW: 2.0, thigh: 2.2, knee: 2.0, shin: 2.2, arm: 1.6, cuff: 1.8,
  pal: { body: [34, 92, 104], sleeve: [42, 108, 120], belt: [86, 54, 40], legs: [52, 48, 60], foot: [66, 42, 34], skin: [240, 198, 164],
    hair: [176, 82, 44], scarf: [232, 140, 42], blade: [226, 236, 246], hilt: [60, 42, 36], guard: [190, 196, 208], saya: [70, 50, 44] } };
function heroPalette() {
  return withKeys(HERO.pal, { coat: [34, 92, 104], coatShade: [24, 68, 82], trim: [206, 214, 222], collar: [206, 214, 222], hairHi: [232, 140, 78],
    eye: [40, 26, 30], eyeHi: [255, 255, 255], iris: [196, 140, 40], brow: [120, 60, 40], blush: [228, 156, 134], mouth: [160, 84, 76],
    ribbon: [176, 82, 44], trail: [150, 200, 255], trailHi: [236, 246, 255], fx: [255, 214, 110] });
}

// ---- the four-hit combo: one key pose a frame. th: swing angle (+ to her right), el: blade raised (degrees) ----
var COMBO = (function () {
  function K(th, el, twist, lean, z, up, spin, hz, rad, two, fl, fr) {
    return { th: th, el: el, twist: twist, lean: lean, root: [0, 0, z], shift: [0, 0, up], spin: spin, hz: hz, rad: rad, two: two,
      footL: [-2.4, fl, up > 3 ? 1.8 : 0], footR: [2.6, fr, up > 3 ? 2.6 : 0] };
  }
  var T = 2 * Math.PI;
  var keys = [
    // 1  level cut, right to left
    K(45, 5, 0.3, 0.02, -0.6, 0, 0, 5.0, 3.8, 0, 1.4, -1.3),
    K(115, 12, 0.75, -0.05, -1.2, 0, 0, 6.0, 3.6, 0, 1.4, -2.0),
    K(140, 15, 0.95, -0.08, -1.4, 0, 0, 6.3, 3.4, 0, 1.4, -2.2),
    K(10, 0, 0.0, 0.14, -2.0, 0, 0, 5.8, 4.2, 0, 4.5, -2.6),
    K(-105, -5, -0.8, 0.16, -2.2, 0, 0, 5.4, 4.0, 0, 5.0, -2.6),
    K(-128, -10, -0.95, 0.12, -2.0, 0, 0, 5.0, 3.6, 0, 5.0, -2.6),
    // 2  backhand, left to right and rising
    K(-140, -18, -1.0, 0.12, -2.2, 0, 0, 4.2, 3.4, 0, 4.0, -2.0),
    K(-15, 5, -0.1, 0.1, -1.6, 0, 0, 5.6, 4.4, 0, 1.0, 3.6),
    K(95, 24, 0.75, 0.04, -1.0, 0, 0, 7.4, 4.0, 0, -1.6, 4.6),
    K(122, 30, 0.95, -0.02, -0.9, 0, 0, 7.8, 3.6, 0, -1.6, 4.6),
    // 3  spinning cut, one full turn with the blade held out
    K(130, 0, 0.8, 0.1, -2.6, 0, -0.5, 6.0, 4.4, 0, 2.2, -2.2),
    K(95, 0, 0.2, 0.12, -2.4, 0, 0.7, 6.0, 4.8, 0, 2.6, -2.6),
    K(90, 0, 0.0, 0.12, -2.0, 0.8, 2.3, 6.0, 4.8, 0, 1.8, -1.8),
    K(90, 0, 0.0, 0.12, -2.0, 0.8, 3.9, 6.0, 4.8, 0, 1.8, -1.8),
    K(85, 0, -0.2, 0.12, -2.2, 0, 5.4, 6.0, 4.8, 0, 2.6, -2.6),
    K(60, -5, -0.3, 0.1, -2.4, 0, T, 5.6, 4.4, 0, 2.6, -2.6),
    K(30, 0, -0.1, 0.08, -2.0, 0, T, 5.4, 4.0, 0, 2.4, -2.2),
    // 4  leap and cut down with both hands
    K(5, 30, 0.0, 0.35, -4.2, 0, T, 4.6, 3.6, 1, 2.4, -2.2),
    K(0, 75, 0.0, 0.05, -1.0, 3.5, T, 9.0, 3.0, 1, 1.0, -1.0),
    K(0, 112, 0.0, -0.18, 0.0, 7.5, T, 11.0, 2.2, 1, 0.6, -2.0),
    K(0, 122, 0.0, -0.24, 0.0, 8.5, T, 11.2, 2.0, 1, 0.6, -2.4),
    K(0, 55, 0.0, 0.1, -1.0, 5.5, T, 9.4, 4.0, 1, 2.0, -1.6),
    K(0, -34, 0.0, 0.48, -4.4, 0, T, 4.0, 4.6, 1, 5.0, -3.0),
    K(0, -40, 0.0, 0.52, -4.6, 0, T, 3.4, 4.6, 1, 5.0, -3.0),
    K(0, -40, 0.0, 0.50, -4.4, 0, T, 3.4, 4.6, 1, 5.0, -3.0),
    K(5, -35, 0.05, 0.40, -3.6, 0, T, 3.6, 4.4, 1, 4.4, -2.6),
    // recover
    K(30, -15, 0.2, 0.18, -1.8, 0, T, 4.2, 4.0, 0, 3.0, -2.0),
    K(45, 0, 0.3, 0.04, -0.8, 0, T, 4.8, 3.8, 0, 1.8, -1.4),
    K(45, 5, 0.3, 0.02, -0.6, 0, T, 5.0, 3.8, 0, 1.4, -1.3),
    K(45, 5, 0.3, 0.02, -0.6, 0, T, 5.0, 3.8, 0, 1.4, -1.3)
  ];
  return {
    frames: keys.length, fps: 16, tall: 84,
    trail: [3, 4, 7, 8, 11, 12, 13, 14, 15, 21, 22],
    names: [[0, "第一段：横斩"], [6, "第二段：反手斩"], [10, "第三段：回旋斩"], [17, "第四段：跃起下劈"], [26, "收招"]],
    pose: function (t) {
      var k = keyAt(keys, t), two = k.two > 0.5 ? 1 : 0, a = k.th * (two ? 0.3 : 0.8) * DEG;
      return withKeys(k, { handR: [k.rad * Math.sin(a), k.rad * Math.cos(a), k.hz], sword: swing(k.th, k.el), twoHands: two,
        handL: [-5.2, 1.0, 4.0], head: 0.05 });
    }
  };
})();

// ---- the rest of a usual RPG action list: walk, stance, chant, cast, select, badly hurt ----
function motes(n, radius, z, turn) {      // small lights in a ring round her
  var out = [];
  for (var i = 0; i < n; i++) { var a = turn + i / n * TAU, p = [radius * Math.sin(a), radius * Math.cos(a), z + 1.6 * Math.sin(a * 2 + turn)]; out.push({ a: p, b: [p[0], p[1], p[2] + 0.4] }); }
  return out;
}
ANIMS.miko.walk = { frames: 4, fps: 6, pose: function (t) { var ph = t / 4 * TAU;
  return { root: [0, 0, -0.9 + 0.9 * Math.abs(Math.sin(ph))], lean: 0.06, twist: 0.1 * Math.cos(ph),
    footR: stride(ph, 1, 3.2, 2.0, 2.0), footL: stride(ph + Math.PI, -1, 3.2, 2.0, 2.0),
    handR: [5.3, -1.6 * Math.cos(ph), 2.6], handL: [-5.0, 2.4 * Math.cos(ph), 2.8], sword: [0.3, 0.3, -0.9] }; } };
ANIMS.miko.stance = { frames: 2, fps: 3, pose: function (t) { var b = t < 1 ? 0 : -0.7;
  return { root: [0, -0.3, -2.6 + b], lean: 0.2, twist: 0.35, head: -0.1, handR: [3.0, 4.2, 3.6 + b * 0.4], sword: [-0.15, 0.85, 0.5], twoHands: 1,
    footR: [3.0, -2.6, 0], footL: [-2.8, 3.0, 0] }; } };
ANIMS.miko.chant = { frames: 8, fps: 8, pose: function (t) { var w = Math.sin(t / 8 * TAU);
  return { root: [0, 0, -0.8 + 0.4 * w], head: 0.3, lean: 0.06, handR: [1.2, 4.2, 6.2 + 0.3 * w], handL: [-1.2, 4.2, 6.2 + 0.3 * w], sword: [0, 0.1, 1],
    footR: [1.8, 0, 0], footL: [-1.8, 0, 0] }; },
  fx: function (f) { return motes(6, 9, 3 + f * 1.6, f / 8 * TAU / 3); } };
ANIMS.miko.cast = { frames: 7, fps: 10, tall: 72, pose: function (t) {
    function K(z, lean, head, hr, hl, sw) { return { root: [0, 0, z], lean: lean, head: head, handR: hr, handL: hl, sword: sw, footR: [2.8, -2.0, 0], footL: [-2.6, 2.4, 0] }; }
    return keyAt([K(-1.4, 0.1, 0.2, [3, 2, 5], [-3, 3, 5], [0, 0.2, 1]), K(-0.4, -0.12, -0.3, [3.5, 0, 11], [-5, 1, 6], [0.1, -0.2, 1]),
      K(0, -0.2, -0.4, [3.2, -0.5, 12], [-6, 1, 8], [0, -0.3, 1]), K(-2.4, 0.35, 0, [2.4, 7, 6], [-6, -1, 4], [0, 1, 0.15]),
      K(-2.4, 0.35, 0, [2.4, 7, 6], [-6, -1, 4], [0, 1, 0.15]), K(-2.0, 0.28, 0, [3, 6, 5.5], [-5.5, 0, 4], [0, 1, 0.1]),
      K(-1.0, 0.1, 0, [4.5, 2.5, 4], [-5, 1, 3.5], [0.2, 0.8, -0.4])], t); },
  fx: function (f) { return f < 3 ? motes(4 + f * 2, 8 - f * 2, 12 + f * 4, f) : f < 6 ? motes(10, 4 + (f - 3) * 3.5, 14, f * 0.5) : []; } };
ANIMS.miko.select = { frames: 6, fps: 8, tall: 72, pose: function (t) {
    var up = [0, 0.5, 2.6, 3.2, 1.4, 0][Math.round(t) % 6], z = [-2.4, -0.4, 0, 0, -0.4, -1.8][Math.round(t) % 6], air = up > 1 ? 1.6 : 0;
    return { root: [0, 0, z], shift: [0, 0, up], head: -0.2, twist: 0.2, handR: [4.6, 1.5, 10.5], handL: [-6.4, 1.0, 5.5], sword: [0.35, 0.15, 0.92],
      footR: [2.4, -0.4, air], footL: [-2.4, 1.0, air * 1.4] }; } };
ANIMS.miko.weak = { frames: 4, fps: 4, pose: function (t) { var b = 0.5 * Math.sin(t / 4 * TAU);
  return { root: [0, -0.4, -5.0 + b], lean: 0.5, head: 0.35, twist: -0.1, handR: [3.6, 5.0, 0.6], sword: [0.05, 0.12, -1], handL: [-3.2, 2.6, -0.6 - b],
    footR: [2.8, -4.2, 0], footL: [-2.8, 2.6, 0] }; } };

// ---- action-game moves: each is a list of key poses, one a frame ----
var TURN = 2 * Math.PI;
function P_(o) {                                  // a key pose: what is not given is the ready stance
  var d = { root: [0, 0, -0.8], shift: [0, 0, 0], lean: 0.05, twist: 0.2, head: 0, handR: [5.3, 1.6, 3], handL: [-5, 1.6, 3],
    footR: [2.4, -1.2, 0], footL: [-2.4, 1.4, 0], sword: [0.45, 0.65, -0.55], twoHands: 0, flip: 0, pivot: 11, spin: 0 };
  for (var k in o) d[k] = o[k];
  return d;
}
function move(fps, keys, more) {
  var A = { frames: keys.length, fps: fps, tall: 100, pose: function (t) { return keyAt(keys, t); } };
  for (var k in more) A[k] = more[k];
  return A;
}
function dust(f, n, spread) { var out = []; for (var i = 0; i < n; i++) { var p = [(i % 2 ? 1 : -1) * (1.5 + i * 0.5), -4 - i * spread - (f % 2), 0.8 + (i % 3)]; out.push({ a: p, b: [p[0], p[1] - 0.6, p[2]] }); } return out; }
function ring(z, radius) { var out = []; for (var i = 0; i < 14; i++) { var a = i / 14 * TURN, p = [radius * Math.sin(a), radius * Math.cos(a), z]; out.push({ a: p, b: p }); } return out; }
function orb(c, r) { var out = []; for (var i = 0; i < 9; i++) { var a = i * 2.4, p = [c[0] + r * Math.sin(a), c[1] + r * Math.cos(a) * 0.6, c[2] + r * Math.cos(a * 1.7)]; out.push({ a: p, b: p }); } out.push({ a: c, b: c }); return out; }

var up1 = { handR: [6.5, 0.5, 9], handL: [-6.5, 0.5, 9], sword: [0.4, -0.3, 0.85] };           // arms up as she rises
var tuck = { root: [0, 0, -3.6], lean: 0.55, head: 0.4, footR: [2.2, 2.0, 6], footL: [-2.2, 2.0, 6], handR: [3.6, 4.5, 2.5], handL: [-3.6, 4.5, 2.5], sword: [0.1, -1, -0.2] };
var crouch = { root: [0, -0.5, -5.2], lean: 0.35, head: -0.2, footR: [2.8, -2.4, 0], footL: [-2.6, 2.6, 0], handR: [5, 2.6, 1], handL: [-4.6, 3, 1], sword: [0.3, 0.9, -0.1] };
var air = { footR: [2.4, -1.5, 3.5], footL: [-2.4, 1.5, 6] };
function at(o, more) { var r = {}, k; for (k in o) r[k] = o[k]; for (k in more) r[k] = more[k]; return P_(r); }
function cut(th, el, o) { var r = { sword: swing(th, el), handR: [3.8 * Math.sin(th * 0.8 * DEG), 3.8 * Math.cos(th * 0.8 * DEG), o.hz || 5], twist: th / 150 }; for (var k in o) r[k] = o[k]; return P_(r); }

var MOVES = {
  jump: move(12, [P_({}), at(crouch, {}), at(up1, { shift: [0, 0, 4], root: [0, 0, 0] }), at(up1, { shift: [0, 0, 9], footR: air.footR, footL: air.footL }),
    at(up1, { shift: [0, 0, 11], footR: air.footR, footL: air.footL }), P_({ shift: [0, 0, 8], footR: air.footR, footL: air.footL }),
    P_({ shift: [0, 0, 3], footR: [2.4, -1, 1.5], footL: [-2.4, 1, 2] }), at(crouch, {}), P_({})]),
  double: move(14, [P_({}), at(crouch, {}), at(up1, { shift: [0, 0, 5] }), at(up1, { shift: [0, 0, 9], footR: air.footR, footL: air.footL }),
    at(tuck, { shift: [0, 0, 9] }), at(tuck, { shift: [0, 0, 11], flip: TURN * 0.25 }), at(tuck, { shift: [0, 0, 13], flip: TURN * 0.5 }),
    at(tuck, { shift: [0, 0, 14], flip: TURN * 0.75 }), at(tuck, { shift: [0, 0, 13], flip: TURN }), at(up1, { shift: [0, 0, 11], flip: TURN, footR: air.footR, footL: air.footL }),
    P_({ shift: [0, 0, 6], flip: TURN, footR: air.footR, footL: air.footL }), at(crouch, { flip: TURN }), P_({ flip: TURN })],
    { fx: function (f) { return f === 4 ? ring(6, 5) : f === 5 ? ring(5, 8) : []; } }),
  high: move(12, [P_({}), at(crouch, {}), at(crouch, { root: [0, -0.5, -6] }), P_({ shift: [0, 0, 8], root: [0, 0, 0.5], handR: [1.5, 1, 11], handL: [-5, -1, 2], sword: [0, 0, 1] }),
    P_({ shift: [0, 0, 14], root: [0, 0, 0.5], handR: [1.5, 1, 11], handL: [-5, -1, 2], sword: [0, 0, 1] }),
    P_({ shift: [0, 0, 16], handR: [1.5, 1, 11], handL: [-5, -1, 2], sword: [0, 0, 1] }), P_({ shift: [0, 0, 11], footR: air.footR, footL: air.footL }),
    P_({ shift: [0, 0, 5], footR: air.footR, footL: air.footL }), at(crouch, {}), P_({})], { fx: function (f) { return f >= 3 && f <= 5 ? dust(f, 5, 0.2) : []; } }),
  crouch: move(6, [P_({}), at(crouch, { root: [0, -0.3, -3] }), at(crouch, {}), at(crouch, {}), at(crouch, {}), at(crouch, { root: [0, -0.3, -3] }), P_({})]),
  slide: move(14, [P_({}), at(crouch, {})].concat([0, 1, 2, 3, 4].map(function () {
      return P_({ root: [0, -2, -7], lean: -0.75, head: 0.5, footR: [2.2, 8, 0.5], footL: [-2.6, 2, 0], handR: [6, -3, 3], handL: [-5.5, -4, 0], sword: [0.5, -0.8, 0.1] }); }),
    [at(crouch, {}), P_({})]), { fx: function (f) { return f >= 2 && f <= 6 ? dust(f, 7, 0.7) : []; } }),
  backdash: move(14, [P_({}), P_({ lean: -0.3, root: [0, -1, -1.6], shift: [0, -1, 1.5], footL: [-2.4, 3, 1] }),
    P_({ lean: -0.35, shift: [0, -3, 3], footR: [2.4, 1, 3], footL: [-2.4, 3, 4], handR: [6, 3.5, 4], handL: [-6, 3, 4] }),
    P_({ lean: -0.2, shift: [0, -4, 1.5], footR: [2.4, 0, 1], footL: [-2.4, 2, 2] }), at(crouch, { shift: [0, -4, 0], root: [0, 0, -3] }), P_({ shift: [0, -2, 0] }), P_({})],
    { fx: function (f) { return f >= 1 && f <= 4 ? dust(f, 4, -1.6) : []; } }),
  roll: move(16, [P_({}), at(crouch, {}), at(tuck, { flip: TURN * 0.1, shift: [0, -2, -1] }), at(tuck, { flip: TURN * 0.28, shift: [0, -1, 1] }),
    at(tuck, { flip: TURN * 0.46, shift: [0, 0, 1.5] }), at(tuck, { flip: TURN * 0.64, shift: [0, 1, 1] }), at(tuck, { flip: TURN * 0.82, shift: [0, 2, 0] }),
    at(crouch, { flip: TURN }), P_({ flip: TURN })]),
  airslash: move(14, [P_({}), at(crouch, {}), cut(130, 20, { shift: [0, 0, 7], footR: air.footR, footL: air.footL }),
    cut(140, 20, { shift: [0, 0, 11], footR: air.footR, footL: air.footL }), cut(10, 0, { shift: [0, 0, 11], lean: 0.15, footR: air.footR, footL: air.footL }),
    cut(-115, -8, { shift: [0, 0, 10], lean: 0.15, footR: air.footR, footL: air.footL }), cut(-125, -12, { shift: [0, 0, 6], footR: air.footR, footL: air.footL }),
    at(crouch, {}), P_({})], { trail: [4, 5] }),
  dive: move(14, [P_({}), at(crouch, {}), at(up1, { shift: [0, -3, 10], footR: air.footR, footL: air.footL }), at(tuck, { shift: [0, -3, 14] }),
    cut(0, -55, { shift: [0, -1, 11], lean: 0.7, twoHands: 1, hz: 2, footR: [2.4, -5, 6], footL: [-2.4, -3, 8] }),
    cut(0, -62, { shift: [0, 1, 6], lean: 0.8, twoHands: 1, hz: 2, footR: [2.4, -5, 6], footL: [-2.4, -3, 8] }),
    cut(0, -70, { shift: [0, 2, 0], root: [0, 0, -4.5], lean: 0.55, twoHands: 1, hz: 4 }), cut(0, -70, { shift: [0, 2, 0], root: [0, 0, -4.8], lean: 0.55, twoHands: 1, hz: 4 }), P_({})],
    { trail: [5, 6], fx: function (f) { return f === 6 ? ring(0.8, 6) : f === 7 ? ring(0.8, 10) : []; } }),
  upper: move(14, [P_({}), cut(60, -55, { root: [0, 0, -3.5], lean: 0.3, hz: 2 }), cut(40, -65, { root: [0, -0.5, -4.5], lean: 0.4, hz: 1.5 }),
    cut(10, 10, { root: [0, 0, -1], hz: 6 }), cut(0, 80, { shift: [0, 0, 6], root: [0, 0, 0], lean: -0.12, hz: 10, footR: air.footR, footL: air.footL }),
    cut(0, 100, { shift: [0, 0, 11], lean: -0.2, hz: 11, footR: air.footR, footL: air.footL }), cut(0, 90, { shift: [0, 0, 7], hz: 10, footR: air.footR, footL: air.footL }),
    at(crouch, {}), P_({})], { trail: [3, 4, 5] }),
  thrust: move(14, [P_({}), cut(20, 0, { root: [0, -2, -1.8], lean: -0.1, hz: 5 }), cut(25, 0, { root: [0, -2.6, -2.2], lean: -0.15, hz: 5 }),
    P_({ root: [0, 1.5, -2.8], lean: 0.35, twist: -0.4, handR: [1.6, 8, 6], handL: [-6, -3, 4], sword: [0, 1, 0], footR: [2.6, -4, 0], footL: [-2.2, 6, 0] }),
    P_({ root: [0, 2, -3], lean: 0.4, twist: -0.45, handR: [1.4, 8.5, 6], handL: [-6, -3, 4], sword: [0, 1, 0], footR: [2.6, -4, 0], footL: [-2.2, 6, 0] }),
    P_({ root: [0, 2, -3], lean: 0.4, twist: -0.45, handR: [1.4, 8.5, 6], handL: [-6, -3, 4], sword: [0, 1, 0], footR: [2.6, -4, 0], footL: [-2.2, 6, 0] }),
    P_({})], { trail: [3] }),
  lowslash: move(14, [at(crouch, {}), cut(120, -5, { root: [0, 0, -5.2], lean: 0.3, hz: 1.5, footR: crouch.footR, footL: crouch.footL }),
    cut(135, -5, { root: [0, 0, -5.4], lean: 0.3, hz: 1.5, footR: crouch.footR, footL: crouch.footL }),
    cut(5, -10, { root: [0, 0, -5.4], lean: 0.45, hz: 1, footR: crouch.footR, footL: crouch.footL }),
    cut(-115, -5, { root: [0, 0, -5.4], lean: 0.4, hz: 1.5, footR: crouch.footR, footL: crouch.footL }), at(crouch, {})], { trail: [3, 4] }),
  charge: move(10, [P_({}), cut(140, 25, { root: [0, -1, -3], twoHands: 1 }), cut(150, 28, { root: [0, -1, -3.4], twoHands: 1 }), cut(150, 28, { root: [0, -1, -3.2], twoHands: 1 }),
    cut(152, 30, { root: [0, -1, -3.6], twoHands: 1 }), cut(150, 28, { root: [0, -1, -3.4], twoHands: 1 }), cut(20, 0, { root: [0, 1, -3], lean: 0.3, twoHands: 1 }),
    cut(-90, -5, { root: [0, 1, -3], lean: 0.3, twoHands: 1 }), cut(-140, -10, { root: [0, 1, -2.6], lean: 0.2, twoHands: 1 }), cut(-140, -10, { root: [0, 1, -2.6], lean: 0.2 }), P_({})],
    { trail: [6, 7, 8], fx: function (f) { return f >= 1 && f <= 5 ? orb([6, -6, 6], 1 + f * 0.6) : []; } }),
  knife: move(12, [P_({}), P_({ handR: [5, -3.5, 10], twist: 0.7, lean: -0.15, root: [0, -1, -1.4] }), P_({ handR: [5, -4, 11], twist: 0.8, lean: -0.2, root: [0, -1.2, -1.6] }),
    P_({ handR: [2.5, 7, 8], twist: -0.5, lean: 0.25, root: [0, 1, -2], footL: [-2.4, 4, 0] }), P_({ handR: [1.5, 8, 6], twist: -0.6, lean: 0.3, root: [0, 1, -2], footL: [-2.4, 4, 0] }),
    P_({ handR: [3, 6, 4], twist: -0.3, lean: 0.15 }), P_({})],
    { fx: function (f) { var y = { 3: 8, 4: 10.5, 5: 11 }[f]; return y ? [{ a: [1, y - 3, 14], b: [1, y, 14] }, { a: [-0.4, y - 3.4, 14], b: [-0.4, y - 3.4, 14] }] : []; } }),
  guard: move(8, [P_({}), cut(-70, 40, { root: [0, -0.6, -2.4], lean: 0.1, hz: 7, handL: [-1, 5, 7] }), cut(-75, 45, { root: [0, -0.8, -2.8], lean: 0.12, hz: 7.4, handL: [-1, 5, 7.4] }),
    cut(-75, 45, { root: [0, -2, -3], lean: -0.05, hz: 7.4, handL: [-1, 5, 7.4] }), cut(-75, 45, { root: [0, -1, -2.8], lean: 0.1, hz: 7.4, handL: [-1, 5, 7.4] }), P_({})],
    { fx: function (f) { return f === 2 || f === 3 ? orb([0, 9, 11], f === 2 ? 1.5 : 3) : []; } }),
  bolt: move(10, [P_({}), P_({ handL: [-2, 2, 6], handR: [2, 2, 6], sword: [0.6, -0.6, 0.5], root: [0, -0.6, -2] }),
    P_({ handL: [-1.4, 3, 6], handR: [5, -1, 5], sword: [0.6, -0.6, 0.3], root: [0, -1, -2.4], twist: 0.4 }),
    P_({ handL: [-1, 8, 7], handR: [5.5, -2, 4], sword: [0.5, -0.8, 0.1], root: [0, 0.5, -2.2], lean: 0.2, twist: -0.3 }),
    P_({ handL: [-1, 8, 7], handR: [5.5, -2, 4], sword: [0.5, -0.8, 0.1], root: [0, 0.5, -2.2], lean: 0.15, twist: -0.3 }),
    P_({ handL: [-1, 7, 7], handR: [5.5, -2, 4], sword: [0.5, -0.8, 0.1], root: [0, 0.2, -2], lean: 0.05 }), P_({})],
    { fx: function (f) { return f === 1 ? orb([0, 6, 15], 1) : f === 2 ? orb([0, 7, 16], 2) : f === 3 ? orb([-1, 9, 16], 2.6) : f === 4 ? orb([-1, 11, 16], 2.2) : f === 5 ? orb([-1, 11.5, 16], 1) : []; } }),
  drink: move(7, [P_({}), P_({ handL: [-3, 5, 4] }), P_({ handL: [-1.4, 4.6, 10], head: -0.25, lean: -0.08 }), P_({ handL: [-1, 4, 11], head: -0.55, lean: -0.15 }),
    P_({ handL: [-1, 4, 11], head: -0.55, lean: -0.15 }), P_({ handL: [-1.4, 4.6, 9], head: -0.2 }), P_({ handL: [-4.6, 2, 3], head: 0.1 }), P_({})],
    { fx: function (f) { return f >= 5 && f <= 6 ? ring(4 + (f - 5) * 8, 7) : []; } }),
  rest: move(4, [P_({}), at(crouch, {})].concat([0, 1, 2, 3].map(function (i) {
      return P_({ root: [0, -2, -7.6], lean: -0.05 + 0.04 * (i % 2), head: 0.25, footR: [3, 6, 0], footL: [-3, 6, 0], handR: [3, 4.5, 1.5], handL: [-3, 4.5, 1.5], sword: [1, 0.1, -0.1] }); }),
    [at(crouch, {}), P_({})]))
};
for (var m in MOVES) ANIMS.miko[m] = MOVES[m];

// ---- poses for the platform game: height comes from the game, not from the pose ----
(function () {
  var legs = { footR: air.footR, footL: air.footL };
  var rise = at(up1, { root: [0, 0, 0], footR: air.footR, footL: air.footL });
  var fall = P_({ handR: [7.5, 0, 6], handL: [-7.5, 0, 6], sword: [0.8, -0.3, 0.3], footR: [2.4, 0.5, 2], footL: [-2.4, -1, 3.5] });
  var glide = P_({ lean: 0.25, handR: [8.4, -1, 9], handL: [-8.4, -1, 9], sword: [1, -0.4, 0.2], footR: [2.4, -5, 4], footL: [-2.4, -4, 5.5] });
  var slam = cut(0, -78, { twoHands: 1, hz: 2.5, lean: 0.3, footR: [2.4, -2.5, 6], footL: [-2.4, 1, 4] });
  ANIMS.miko.prise = move(8, [rise, rise]);
  ANIMS.miko.pfall = move(5, [fall, at(fall, { footR: [2.4, -0.5, 2.6], footL: [-2.4, 0.4, 3] })]);
  ANIMS.miko.pglide = move(4, [glide, at(glide, { handR: [8.4, -1, 8], handL: [-8.4, -1, 8] })]);
  ANIMS.miko.pslam = move(8, [slam, slam]);
  ANIMS.miko.pflip = move(16, [0, 0.2, 0.4, 0.6, 0.8, 1].map(function (q) { return at(tuck, { flip: TURN * q }); }));
  ANIMS.miko.pair = move(18, [cut(130, 20, legs), cut(140, 20, legs), cut(10, 0, legs), cut(-115, -8, legs), cut(-125, -12, legs)], { trail: [2, 3] });
  ["prise", "pfall", "pglide", "pslam", "pflip", "pair"].forEach(function (n) { ANIMS.miko[n].tall = 72; });
})();

// ---- everything below was written for this demo ----

// Actions the demo uses beyond the miko's own: the moves without their jump, since the demo moves the body.
function grounded(A, from, count, trail) {
  return { frames: count, fps: A.fps, tall: 72, trail: trail || [], fx: A.fx && function (f) { return A.fx(f + from); },
    pose: function (t) { var k = A.pose(t + from), s = k.shift || [0, 0, 0]; return withKeys(k, { shift: [s[0], s[1], 0] }); } };
}
ANIMS.miko.cut2 = grounded(COMBO, 6, 5, [1, 2]);
ANIMS.miko.cut3 = grounded(COMBO, 10, 7, [1, 2, 3, 4, 5]);
ANIMS.miko.cut3.fx = null;
ANIMS.miko.block = grounded(ANIMS.miko.guard, 2, 2);
ANIMS.miko.shoot = grounded(ANIMS.miko.bolt, 1, 5);
ANIMS.miko.tumble = grounded(ANIMS.miko.roll, 1, 7);

// The swordsman's head, hair and long sword in the shrine maiden's clothes: her wide sleeves, pleated hakama and bow.
var OUTFITS = { red: MIKO_PAINTS[0], white: MIKO_PAINTS[1] };
var FIGURE = withKeys(HERO, { coat: false, scarf: false, cuff: MIKO.cuff });
function outfitPalette(name) {
  var head = heroPalette(), pal = withKeys(heroPalette(), hdPalette(OUTFITS[name]));
  ["skin", "hair", "hairHi", "eye", "eyeHi", "iris", "brow", "blush", "mouth", "blade", "hilt", "guard", "saya"].forEach(function (k) { pal[k] = head[k]; });
  return pal;
}
var CROP = { x: 46, y: 46, w: 100, h: 130, feetX: 50, feetY: 102 }, SIDES = 8;

// One frame of one action from every side: 8 pictures, the first facing east, then clockwise on the screen.
function bakeFrame(anim, f, outfit) {
  var A = ANIMS.miko[anim], pal = outfitPalette(outfit), tall = A.tall || 60, trail = [], q;
  if ((A.trail || []).indexOf(f) >= 0) for (q = 0; q < 32; q++) {
    var sw = buildFigure(FIGURE, A.pose(f - 0.9 + 0.9 * q / 32)).lines.filter(function (l) { return l.sword; })[0];
    trail.push({ a: vAdd(sw.a, vMul(vSub(sw.b, sw.a), 0.45)), b: sw.b });
  }
  if (A.fx) trail = trail.concat(A.fx(f).map(function (e) { return { a: e.a, b: e.b, col: "fx", rad: 1.0 }; }));
  var sheet = hdSheet(buildFigure(FIGURE, A.pose(f)), pal, trail, tall);
  sheet.unlit = {};
  ["skin", "blush", "mouth", "eye", "eyeHi", "iris", "trail", "trailHi", "fx"].forEach(function (n) { var c = pal[n]; sheet.unlit[c[0] << 16 | c[1] << 8 | c[2]] = 1; });
  W = 48; H = 48; COUNT = tall; VIEW = 192;
  prepareSheet(sheet, W, H, COUNT);
  var out = [];
  for (var side = 0; side < SIDES; side++) {
    var img = new ImageData(VIEW, VIEW), height = new Uint8Array(VIEW * VIEW);
    HEIGHT = height;
    drawStack(img.data, sheet, 96, 148, ((side * 45 + 270) % 360) * DEG, 0.75, 1, 0);
    HEIGHT = null;
    outlineStack(img.data, [6, 8, 14]);
    lightStack(img.data, height, sheet, 315, 1);
    var c = document.createElement("canvas");
    c.width = CROP.w; c.height = CROP.h;
    c.getContext("2d").putImageData(img, -CROP.x, -CROP.y);
    out.push(c);
  }
  return out;
}
return { bakeFrame: bakeFrame, actions: ANIMS.miko, crop: CROP, sides: SIDES };
})();
