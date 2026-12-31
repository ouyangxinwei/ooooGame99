// The monsters: voxel figures, turned to any side and drawn one pixel to a voxel.
// Taken from the producer's own miko.html, which is based on art/characters.html of
// Baylel-Games/susuki (commit d68c1d9), MIT License, Copyright (c) 2026 Baylel Games. See LICENSE-susuki.txt.
var DemoMonsters = (function () {
  function model(W, D, H, ox, oy, oz) {
    var v = new Uint16Array(W * D * H), pal = [null], ids = {};
    function id(col, glowing) { var k = col + (glowing ? "*" : ""); if (!ids[k]) { var n = parseInt(col.slice(1), 16); ids[k] = pal.push([n >> 16 & 255, n >> 8 & 255, n & 255, !!glowing]) - 1; } return ids[k]; }
    function fill(x0, x1, y0, y1, z0, z1, inside, col, glowing) {
      var c = id(col, glowing);
      for (var z = Math.max(0, Math.floor(z0 + oz)); z <= Math.min(H - 1, Math.ceil(z1 + oz)); z++)
        for (var y = Math.max(0, Math.floor(y0 + oy)); y <= Math.min(D - 1, Math.ceil(y1 + oy)); y++)
          for (var x = Math.max(0, Math.floor(x0 + ox)); x <= Math.min(W - 1, Math.ceil(x1 + ox)); x++)
            if (inside(x - ox, y - oy, z - oz)) v[x + W * (y + D * z)] = c;
    }
    var m = {
      W: W, D: D, H: H, v: v, pal: pal, ox: ox, oy: oy, oz: oz,
      ball: function (cx, cy, cz, rx, ry, rz, col, gl) { fill(cx - rx, cx + rx, cy - ry, cy + ry, cz - rz, cz + rz, function (x, y, z) { var a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz; return a * a + b * b + c * c <= 1.05; }, col, gl); },
      // a tapering limb from a to b
      limb: function (a, b, r0, r1, col, gl) {
        var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, r = Math.max(r0, r1);
        fill(Math.min(a[0], b[0]) - r, Math.max(a[0], b[0]) + r, Math.min(a[1], b[1]) - r, Math.max(a[1], b[1]) + r, Math.min(a[2], b[2]) - r, Math.max(a[2], b[2]) + r, function (x, y, z) {
          var t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L)), rr = r0 + (r1 - r0) * t + 0.25;
          var ex = x - a[0] - d[0] * t, ey = y - a[1] - d[1] * t, ez = z - a[2] - d[2] * t; return ex * ex + ey * ey + ez * ez <= rr * rr;
        }, col, gl);
      },
      // a thin sheet facing forward, its outline given as [side, up] points (wings)
      sheet: function (x, pts, col, thick) {
        var ys = pts.map(function (p) { return p[0]; }), zs = pts.map(function (p) { return p[1]; });
        fill(x - (thick || 1), x, Math.min.apply(0, ys), Math.max.apply(0, ys), Math.min.apply(0, zs), Math.max.apply(0, zs), function (px, y, z) {
          var inside = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i][1] > z) !== (pts[j][1] > z) && y < (pts[j][0] - pts[i][0]) * (z - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) inside = !inside;
          return inside;
        }, col);
      }
    };
    return m;
  }
  // turn it by yaw (0 = facing screen right, 90 = facing us) and draw it, one pixel to a voxel
  function shoot(m, yaw, cw, ch, ax, ay) {
    var c = document.createElement("canvas"); c.width = cw; c.height = ch; var x2 = c.getContext("2d"), img = x2.createImageData(cw, ch), px = img.data;
    var zb = new Float32Array(cw * ch).fill(-1e9), a = yaw * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), W = m.W, D = m.D, H = m.H, v = m.v;
    function occ(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < W && y < D && z < H && v[x + W * (y + D * z)] ? 1 : 0; }
    for (var z = 0; z < H; z++) for (var y = 0; y < D; y++) for (var x = 0; x < W; x++) {
      var cell = v[x + W * (y + D * z)]; if (!cell) continue;
      if (occ(x - 1, y, z) && occ(x + 1, y, z) && occ(x, y - 1, z) && occ(x, y + 1, z) && occ(x, y, z - 1) && occ(x, y, z + 1)) continue;
      var nx = 0, ny = 0, nz = 0;
      for (var k = 1; k <= 2; k++) { nx += occ(x - k, y, z) - occ(x + k, y, z); ny += occ(x, y - k, z) - occ(x, y + k, z); nz += occ(x, y, z - k) - occ(x, y, z + k); }
      var len = Math.hypot(nx, ny, nz) || 1; nx /= len; ny /= len; nz /= len;
      var p = m.pal[cell], sx0 = nx * cs - ny * sn, sd = nx * sn + ny * cs;
      var light = -0.42 * sx0 + 0.5 * sd + 0.76 * nz, f = p[3] ? 1.1 : light < -0.05 ? 0.48 : light < 0.33 ? 0.72 : light < 0.7 ? 0.98 : 1.24;
      var grain = p[3] ? 1 : 1 + ((x * 7 + y * 13 + z * 29) % 5 - 2) * 0.028;
      var r = p[0] * f * grain, gg = p[1] * f * grain, b = p[2] * f * grain;
      if (!p[3] && f < 0.9) { r *= 0.92; b = b * 1.06 + 8; }                       // shadows lean blue
      if (!p[3] && sx0 > 0.55 && sd < 0.35) { r += 36; gg += 46; b += 70; }          // moonlight on the far edge
      var X = x - m.ox, Y = y - m.oy, Z = z - m.oz, depth = X * sn + Y * cs, sx = Math.round(ax + X * cs - Y * sn), sy = Math.round(ay + depth * 0.45 - Z), near = depth + Z * 0.45;
      for (var dy = 0; dy < 2; dy++) for (var dx = 0; dx < 2; dx++) {
        var qx = sx + dx, qy = sy + dy; if (qx < 0 || qy < 0 || qx >= cw || qy >= ch) continue;
        var q = qy * cw + qx, n2 = near - (dx + dy) * 0.01; if (n2 < zb[q]) continue;
        zb[q] = n2; px[q * 4] = Math.min(255, r); px[q * 4 + 1] = Math.min(255, gg); px[q * 4 + 2] = Math.min(255, b); px[q * 4 + 3] = 255;
      }
    }
    var edge = [];                                                                    // dark outline
    for (var j = 1; j < ch - 1; j++) for (var i = 1; i < cw - 1; i++) { var o = (j * cw + i) * 4; if (!px[o + 3] && (px[o - 1] === 255 || px[o + 7] === 255 || px[o - cw * 4 + 3] === 255 || px[o + cw * 4 + 3] === 255)) edge.push(o); }
    edge.forEach(function (o) { px[o] = 14; px[o + 1] = 8; px[o + 2] = 24; px[o + 3] = 235; });
    x2.putImageData(img, 0, 0); return c;
  }
  var MOBS = {
    slime: { frames: 8, rate: 9, size: [48, 44, 24, 34], make: function (f) {
      var m = model(34, 34, 30, 17, 17, 1), s = Math.sin(f / 8 * 6.283), rx = 12 + s * 1.4, rz = 9 - s * 1.7;
      m.ball(0, 0, rz - 1, rx, rx - 1, rz, "#3fb884"); m.ball(0, 0, 0, rx + 1.5, rx, 2.4, "#2a8a66");
      m.ball(-2, -1, rz + 2, rx * 0.66, rx * 0.66, rz * 0.62, "#62dca0"); m.ball(-4, 4, rz + 4, 3.2, 3, 2.4, "#c8ffe4"); m.ball(3, 6, rz + 1, 1.3, 1.3, 1.3, "#e8fff4");
      for (var e = -1; e <= 1; e += 2) { m.ball(rx - 2.4, e * 4, rz + 0.5, 2.2, 2.4, 2.9, "#0c2a20"); m.ball(rx - 0.8, e * 4 - 1, rz + 1.8, 1, 1, 1, "#f4fff8", true); }
      m.limb([rx - 1.5, -2, rz - 4], [rx - 1.5, 2, rz - 4], 0.7, 0.7, "#10382a");
      m.limb([-1, 0, rz * 2 - 1], [-4, 1, rz * 2 + 3 + s], 1.6, 0.8, "#62dca0"); m.ball(-4, 1, rz * 2 + 4 + s, 1.7, 1.7, 1.7, "#a8f8cc");
      return m; } },
    beetle: { frames: 6, rate: 10, size: [60, 48, 30, 38], make: function (f) {
      var m = model(46, 36, 30, 22, 18, 1), t = f / 6 * 6.283;
      for (var i = 0; i < 3; i++) for (var s = -1; s <= 1; s += 2) { var sw = Math.sin(t + i * 2.1 + (s > 0 ? 3.14 : 0)), hx = 7 - i * 8;
        m.limb([hx, s * 7, 7], [hx + sw * 2, s * 12, 7 + Math.max(0, sw) * 2], 1.6, 1.3, "#2c2040"); m.limb([hx + sw * 2, s * 12, 7 + Math.max(0, sw) * 2], [hx + sw * 4 + 1, s * 13, Math.max(0, sw) * 2], 1.3, 0.8, "#4a3864"); }
      m.ball(-3, 0, 9, 13, 10, 8, "#4a3278"); m.ball(-4, 0, 11, 11.5, 9, 7.6, "#6e4eb0"); m.ball(-6, 3, 15, 6, 4, 3.4, "#9a7cdc"); m.ball(-7, 4, 17, 2, 1.6, 1.4, "#e4d8ff");
      m.limb([-16, 0, 12], [-8, 0, 18.6], 0.8, 0.8, "#241838"); m.limb([-8, 0, 18.6], [5, 0, 17], 0.8, 0.8, "#241838");
      for (var k = -1; k <= 1; k++) { m.ball(-4 + k * 6, -8, 12, 1.3, 1.3, 1.3, "#ffd060", true); m.ball(-4 + k * 6, 8, 12, 1.3, 1.3, 1.3, "#ffd060", true); }
      m.ball(9, 0, 9, 5.5, 7, 6, "#38265c"); m.ball(14, 0, 7.5, 5, 5, 4.4, "#2a1c46");
      m.limb([13, 0, 11], [19, 0, 16], 2, 1.3, "#d8c498"); m.limb([19, 0, 16], [19, 0, 20], 1.3, 0.5, "#fff0c8");
      for (var e = -1; e <= 1; e += 2) { m.ball(17.4, e * 3.4, 9, 1.6, 1.6, 1.6, "#ff5a5a", true); m.limb([17, e * 2, 5], [21, e * 3, 3.5], 1.1, 0.5, "#e8d4a8"); m.limb([14, e * 3, 11], [17, e * 8, 17 + Math.sin(t + e)], 0.6, 0.6, "#8a70b8"); }
      return m; } },
    beast: { frames: 6, rate: 9, size: [68, 56, 34, 46], make: function (f, warn) {
      var m = model(52, 34, 40, 25, 17, 1), t = f / 6 * 6.283, coat = warn ? "#c0402c" : "#94482c", dark = warn ? "#70201c" : "#54261a";
      [[9, -1, 0], [9, 1, 3.14], [-10, -1, 3.14], [-10, 1, 0]].forEach(function (L) { var sw = Math.sin(t + L[2]), kx = L[0] + sw * 3, up = Math.max(0, sw) * 3;
        m.limb([L[0], L[1] * 6, 12], [kx, L[1] * 7, 6 + up], 3.2, 2.2, dark); m.limb([kx, L[1] * 7, 6 + up], [kx + sw * 2, L[1] * 7, 1 + up], 2, 1.7, dark); m.ball(kx + sw * 2 + 1, L[1] * 7, up + 0.5, 2.8, 2.4, 1.8, "#1c100c"); });
      m.ball(-7, 0, 15, 11, 9, 9, coat); m.ball(5, 0, 17, 11, 10, 11, coat); m.ball(-2, 0, 11, 12, 8, 5, "#c89068");
      for (var k = 0; k < 9; k++) { var bx = 11 - k * 2.7, bz = 27 - k * 0.9 - (k > 5 ? k - 5 : 0); m.limb([bx, 0, bz - 2], [bx - 3, 0, bz + 4 - k * 0.3 + Math.sin(t + k) * 0.7 + (warn ? 2 : 0)], 1.7, 0.4, k % 2 ? "#2e140e" : dark); }
      for (var p = 0; p < 4; p++) m.limb([-10 + p * 4, 9, 20 - p % 2], [-12 + p * 4, 9, 13], 0.8, 0.5, dark);
      m.ball(15, 0, 18, 7.5, 7, 7.5, coat); m.ball(20, 0, 15, 5.5, 4.6, 4.6, "#b87050"); m.ball(24.4, 0, 15, 1.8, 3.6, 3.2, "#e0a088");
      for (var s = -1; s <= 1; s += 2) { m.ball(25.8, s * 1.5, 15.4, 0.8, 0.9, 1.1, "#3a1410");
        m.limb([19, s * 4.6, 12.5], [24, s * 6.4, 11.5], 1.5, 1.1, "#f2e6c4"); m.limb([24, s * 6.4, 11.5], [25, s * 6.6, 17], 1.1, 0.4, "#fffbe8");
        m.limb([13, s * 4.6, 23], [10, s * 8, 29], 2.4, 0.6, coat); m.limb([13, s * 4.8, 23.5], [11, s * 7.2, 27], 1, 0.4, "#e0a088");
        m.ball(20.4, s * 4.2, 20.5, 1.5, 1.5, 1.5, warn ? "#ffffff" : "#ffd838", true); m.limb([18, s * 4, 23.4], [22.4, s * 3.6, 21.6], 0.9, 0.9, "#24100a"); }
      m.limb([-17, 0, 19], [-23, 0, 22 + Math.sin(t) * 2], 1.4, 0.9, dark); m.ball(-24, 0, 22 + Math.sin(t) * 2, 2.4, 2.4, 2.4, "#2e140e");
      return m; } },
    bat: { frames: 8, rate: 16, size: [72, 56, 36, 30], make: function (f) {
      var m = model(24, 66, 48, 12, 33, 24), fl = Math.sin(f / 8 * 6.283);
      for (var s = -1; s <= 1; s += 2) {
        var el = [s * 13, 6 + fl * 7], tip = [s * 27, 1 + fl * 13], a = [s * 22, -6 + fl * 7], b = [s * 15, -4 + fl * 3], c = [s * 9, -8 + fl];
        m.sheet(-2, [[s * 4, 4], el, tip, [s * 22.5, -1 + fl * 8], a, [s * 17.5, -1 + fl * 4], b, [s * 11, -2 + fl * 2], c, [s * 4, -4]], "#6c3490");
        m.limb([-1, s * 4, 3], [-1, el[0], el[1]], 1.6, 1.1, "#a86cc8"); m.limb([-1, el[0], el[1]], [-1, tip[0], tip[1]], 1.1, 0.5, "#a86cc8");
        m.limb([-1, el[0], el[1]], [-1, a[0], a[1]], 0.7, 0.4, "#9458b4"); m.limb([-1, el[0], el[1]], [-1, b[0], b[1]], 0.7, 0.4, "#9458b4"); m.ball(-1, el[0], el[1] + 2, 1, 1, 1.6, "#f0e0c0");
        m.limb([1, s * 3.5, 6], [0, s * 7.5, 16], 2.6, 0.5, "#552a72"); m.limb([2, s * 3.8, 8], [1.6, s * 6, 13], 1, 0.4, "#e880a8");
        m.ball(6, s * 2.8, 3, 1.3, 2, 1.6, "#ff4868", true); m.ball(6.6, s * 1.6, -2.4, 0.8, 0.8, 1.6, "#ffffff", true); m.limb([0, s * 2.5, -8], [2, s * 3.5, -12], 1, 0.6, "#3a1c50");
      }
      m.ball(0, 0, -1, 6, 6.5, 8, "#4e2868"); m.ball(2.4, 0, -3, 4.6, 4.4, 5.6, "#7a4896"); m.ball(1, 0, 4, 6, 6.6, 5.6, "#5e3280"); m.ball(6, 0, 0.6, 1.4, 1.4, 1.2, "#2a1238");
      return m; } },
    shooter: { frames: 8, rate: 8, size: [52, 60, 26, 24], make: function (f, charged) {
      var m = model(36, 36, 50, 18, 18, 28), t = f / 8 * 6.283;
      for (var i = 0; i < 6; i++) { var an = i * 1.047 + 0.5, bx = Math.cos(an) * 6, by = Math.sin(an) * 6, w1 = Math.sin(t + i) * 3, w2 = Math.sin(t + i + 1.6) * 4;
        m.limb([bx, by, -7], [bx * 1.3 + w1, by * 1.3, -16], 2, 1.3, "#7a2e60"); m.limb([bx * 1.3 + w1, by * 1.3, -16], [bx + w2, by * 1.4 + w1, -24], 1.3, 0.5, "#b0488c"); m.ball(bx + w2, by * 1.4 + w1, -25, 1, 1, 1, "#ff90d0", true); }
      m.ball(0, 0, 0, 11, 11.5, 11, "#6e2a58"); m.ball(4, 0, 0, 8.4, 8.6, 8.4, "#f4dce8"); m.ball(10.4, 0, 0, 3, 5, 5, charged ? "#ff2a48" : "#a83a9c", charged); m.ball(12.6, 0, 0, 1.4, 1.8, 3.6, "#160614"); m.ball(13.4, 2, 2.4, 1, 1.2, 1.2, "#ffffff", true);
      m.ball(2, 0, 7.4, 10, 11, 4.6, "#84346a"); m.ball(2, 0, -8.6, 8.6, 9.6, 3, "#5a2048");
      for (var s = -1; s <= 1; s += 2) { m.limb([-2, s * 8, 8], [-4, s * 13, 14], 2.2, 1.2, "#d8b890"); m.limb([-4, s * 13, 14], [-2, s * 12.4, 19], 1.2, 0.4, "#fff0d0"); m.limb([9, s * 3, 6.6], [11, s * 8, 3], 0.9, 0.6, "#4a1838"); }
      m.ball(3, 0, 11.6, 2, 2, 2, "#ffc040", true);
      return m; } },
    keeper: { frames: 8, rate: 8, size: [180, 150, 90, 78], make: function (f, state) {
      var m = model(56, 164, 130, 28, 82, 58), fl = Math.sin(f / 8 * 6.283), asleep = state.charAt(0) === "s", open = state.charAt(1) === "o";
      for (var s = -1; s <= 1; s += 2) {
        var root = [s * 18, 8], el = [s * 44, 30 + fl * 9], tip = [s * 74, 20 + fl * 18], p1 = [s * 66, -2 + fl * 12], p2 = [s * 50, -10 + fl * 7], p3 = [s * 34, -18 + fl * 3];
        m.sheet(-8, [root, el, tip, [s * 64, 9 + fl * 12], p1, [s * 53, 3 + fl * 7], p2, [s * 40, -1 + fl * 3], p3, [s * 16, -12]], "#5c1830", 2);
        m.limb([-7, root[0], root[1]], [-7, el[0], el[1]], 4.4, 2.8, "#8a2c44"); m.limb([-7, el[0], el[1]], [-7, tip[0], tip[1]], 2.6, 0.8, "#8a2c44");
        [p1, p2, p3].forEach(function (p) { m.limb([-7, el[0], el[1]], [-7, p[0], p[1]], 1.6, 0.6, "#78243a"); });
        m.limb([-7, el[0], el[1]], [-6, el[0] + s * 3, el[1] + 9], 2.2, 0.4, "#e8dcc0");
        // ringed horns
        var hp = [[2, s * 11, 22], [1, s * 22, 30], [0, s * 27, 40], [2, s * 25, 50], [5, s * 19, 55]];
        for (var h = 0; h < 4; h++) { m.limb(hp[h], hp[h + 1], 5.4 - h * 1.2, 4.2 - h * 1.2, h % 2 ? "#cbb48c" : "#e4d2ac"); m.ball(hp[h + 1][0], hp[h + 1][1], hp[h + 1][2], 4.4 - h * 1.1, 4.4 - h * 1.1, 1.3, "#8c7658"); }
        m.ball(10, s * 24, 2, 11, 11, 10, "#4c1428"); m.limb([10, s * 27, 10], [12, s * 36, 20], 3.4, 0.5, "#d8c8a0");
        var hand = [19, s * (31 + fl * 2), -30 + fl * 3];
        m.limb([10, s * 26, -2], [13, s * 34, -18], 6, 4.6, "#5c1a30"); m.limb([13, s * 34, -18], hand, 4.6, 3.6, "#74243c"); m.ball(hand[0], hand[1], hand[2], 5.4, 5.4, 4.6, "#3a0e1e");
        for (var cl = -1; cl <= 1; cl++) m.limb([hand[0] + 2, hand[1] + cl * 3.4, hand[2] - 2], [hand[0] + 6, hand[1] + cl * 4.6, hand[2] - 11], 1.8, 0.4, "#f0e4c4");
      }
      m.ball(0, 0, -6, 20, 27, 28, "#541830"); m.ball(8, 0, -10, 14, 18, 22, "#70223c");
      for (var r = 0; r < 4; r++) for (var s2 = -1; s2 <= 1; s2 += 2) m.limb([21 - r, s2 * 3, -2 - r * 6], [15 - r * 2, s2 * (15 - r * 1.6), 2 - r * 6], 1.7, 1, "#c8a888");
      m.ball(23, 0, -12, 4, 5.4, 6.4, asleep ? "#6a1c2c" : "#ff5a3c", !asleep); m.ball(25.6, 0, -12, 2, 2.6, 3.4, asleep ? "#8a2838" : "#ffd070", !asleep);
      for (var t = -2; t <= 2; t++) m.limb([-4, t * 7, -28], [-6 + Math.sin(f / 8 * 6.283 + t) * 4, t * 9, -46 - (2 - Math.abs(t)) * 5], 4, 0.6, "#3c1022");
      m.ball(12, 0, 17, 15, 17, 16, "#782440"); m.ball(21, 0, 26, 8, 14, 5, "#8c2c48"); m.ball(24, 0, 34, 3, 3.6, 4.4, asleep ? "#7a2a48" : "#ffb040", !asleep);
      var jaw = open ? 8 : 0;
      m.ball(23, 0, 6 - jaw / 2, 6, 12, 3.4 + jaw / 2, "#1c040c"); if (open) m.ball(26, 0, 2, 3.4, 7, 4, "#ff4830", true);
      m.ball(19, 0, -1 - jaw, 9, 12.6, 4.4, "#5c1830");
      for (var k = -3; k <= 3; k++) { var edge = Math.abs(k) === 3; m.limb([28.6 - edge * 2, k * 3.6, 9], [29 - edge * 2, k * 3.6, edge ? 2 : 4.6], 1.6, 0.4, "#fff4dc"); m.limb([27 - edge * 2, k * 3.4, 1 - jaw], [27.4 - edge * 2, k * 3.4, (edge ? 7 : 4.6) - jaw], 1.4, 0.4, "#ecdcc0"); }
      for (var e = -1; e <= 1; e += 2) {
        m.ball(25, e * 8, 19, 3.4, 5.4, asleep ? 1.2 : 4.6, "#240610");
        if (!asleep) { m.ball(27.6, e * 8, 19, 2, 4, 3.2, "#ffd840", true); m.ball(29.4, e * 7.4, 19, 1, 1.1, 3, "#5a0010"); }
        m.limb([27, e * 2, 22], [25, e * 15, 27.5], 2.6, 1.6, "#4a1024");
      }
      return m; } }
  };
  var mobShots = {};
  function mobSprite(kind, frame, variant, yaw, white) {
    var key = kind + frame + "/" + variant + "/" + yaw + (white ? "w" : "");
    if (mobShots[key]) return mobShots[key];
    var K = MOBS[kind], z = K.size, c;
    if (white) { c = document.createElement("canvas"); c.width = z[0]; c.height = z[1]; var x = c.getContext("2d"); x.drawImage(mobSprite(kind, frame, variant, yaw, false), 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(255,255,255,0.88)"; x.fillRect(0, 0, z[0], z[1]); }
    else c = shoot(K.make(frame, variant), yaw, z[0], z[1], z[2], z[3]);
    return mobShots[key] = c;
  }
  return { sprite: mobSprite, kinds: MOBS };
})();
