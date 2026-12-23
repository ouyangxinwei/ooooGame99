// Longer than 400 lines on purpose (standard 3.3): its tests share one stand-in canvas.
import test from "node:test";
import assert from "node:assert/strict";
import { buildGameData } from "../../game/app/game-data.js";
import { withChanges } from "../fixtures/game-data.js";
import { LOOKS } from "../../game/render/ruins-layer.js";
import { createCanvasRenderer } from "../../game/render/canvas-renderer.js";

function createHarness({ imagesLoaded = true, data = buildGameData(), cached = false, artPreview = false } = {}) {
  const calls = { drawImage: [], fillRect: [], fills: [], fillText: [], ellipse: [], arc: [], strokes: [] };
  const context = new Proxy({}, {
    get(target, key) {
      if (key === "drawImage") return (...args) => calls.drawImage.push(args);
      if (key === "measureText") return (text) => ({ width: text.length * 13 });
      if (key === "fillText") return (...args) => calls.fillText.push(args);
      if (key === "ellipse") return (...args) => calls.ellipse.push(args);
      if (key === "stroke") return () => calls.strokes.push(target.strokeStyle);
      if (key === "arc") return (...args) => calls.arc.push(args);
      if (key === "fillRect") return (...args) => { calls.fillRect.push(args); calls.fills.push(target.fillStyle); };
      if (!(key in target)) target[key] = () => {};
      return target[key];
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  const images = [];
  const document = {
    baseURI: "https://example.test/game/index.html",
    createElement(tag) {
      // Without a second canvas the ground is drawn directly, so its shapes can be checked.
      if (tag === "canvas") return { getContext: () => (cached ? context : null) };
      assert.equal(tag, "img");
      // Real picture sizes: the renderer refuses files smaller than their entry in data/assets.
      const size = () => {
        const asset = Object.values(data.assets).find(({ file }) => image.src.split("?")[0].endsWith(file));
        return imagesLoaded && asset ? [asset.width, asset.height] : [0, 0];
      };
      const image = { complete: imagesLoaded, get naturalWidth() { return size()[0]; }, get naturalHeight() { return size()[1]; }, addEventListener() {} };
      images.push(image);
      return image;
    },
  };
  const canvas = { style: {}, ownerDocument: document, getContext: () => context, width: 960, height: 540 };
  const renderer = createCanvasRenderer(canvas, data, { artPreview });
  renderer.resize(960, 540, 1);
  const find = (part) => images.find((image) => image.src.includes(part));
  return { renderer, calls, images: { village: find("isometric"), creek: find("ch01-a02"), player: find("player-sprite"), forest: find("ch01-a03-dry"), barrier: find("ch01-a03-barrier"), enemy: find("forest-raider"), station: find("ch02-a05"), eve: find("eve-sprite") } };
}

function snapshot(areaId, facing = "south", moving = false, flags = {}) {
  return { state: {
    progress: { areaId, quests: {} },
    flags,
    events: {},
    player: { x: 540, y: 370, facing, moving, items: {}, build: buildGameData().config.startBuild },
    autopilot: { planId: null, stepIndex: 0, waypointIndex: 0, phase: "completed" },
    world: { encounter: null },
  } };
}

test("A01 draws the village background and both character sprite sheets", () => {
  const { renderer, calls, images } = createHarness();
  renderer.draw(snapshot("CH01-A01"));
  assert.equal(calls.drawImage.length, 3, "background, Eve and player are drawn");
  assert.equal(calls.drawImage[0][0], images.village);
  assert.deepEqual(calls.drawImage[0].slice(1), [0, 0, 960, 540]);
  assert.equal(calls.drawImage[1][0], images.eve, "Eve uses the NPC sheet");
  assert.deepEqual(calls.drawImage[1].slice(1, 5), [768, 0, 256, 256]);
  assert.deepEqual(calls.drawImage[2].slice(1, 5), [0, 0, 256, 256]);
  assert.ok(calls.fillText.length > 0, "runtime labels remain");
});

test("player facing selects the matching sprite row and moving selects the next frame", () => {
  const { renderer, calls } = createHarness();
  renderer.draw(snapshot("CH01-A01", "east", true));
  const playerDraw = calls.drawImage.at(-1);
  assert.equal(playerDraw[2], 512, "east-facing animation uses the east row");
  assert.ok([0, 256, 512, 768].includes(playerDraw[1]), "moving cycles through four horizontal frames");
  assert.deepEqual(playerDraw.slice(3, 5), [256, 256]);
});

test("A01 idle player uses the first frame", () => {
  const { renderer, calls } = createHarness();
  renderer.draw(snapshot("CH01-A01", "south", false));
  assert.deepEqual(calls.drawImage.at(-1).slice(1, 5), [0, 0, 256, 256]);
});

test("A01 falls back to greybox and player marker when images are not loaded", () => {
  const { renderer, calls } = createHarness({ imagesLoaded: false });
  renderer.draw(snapshot("CH01-A01"));
  assert.equal(calls.drawImage.length, 0);
  assert.ok(calls.fillRect.length > 1);
});

const shownTexts = (calls) => calls.fillText.map(([text]) => text);

test("A06 draws the village background and sprites, with no greybox over them", () => {
  const { renderer, calls, images } = createHarness();
  renderer.draw(snapshot("CH01-A06"));
  assert.deepEqual(calls.drawImage.map(([image]) => image), [images.village, images.eve, images.player]);
  assert.ok(calls.fillRect.every(([, , w]) => w <= 4), "nothing but the post of the signpost");
});

test("on the A06 background, water, buckets and shoots follow the node flag", () => {
  const draw = (flags) => {
    const { renderer, calls } = createHarness();
    renderer.draw(snapshot("CH01-A06", "south", false, flags));
    return calls;
  };
  const before = draw({});
  assert.equal(before.ellipse.length, 0);
  assert.ok(!shownTexts(before).includes("农田暂时缓解"));
  assert.ok(shownTexts(before).includes("上游水量仍不足"), "the open problem is always named");
  const after = draw({ ch01_node_stabilized: true });
  assert.ok(after.ellipse.length > 0);
  for (const text of ["农田暂时缓解", "居民取水", "支渠有水，居民可以取水", "上游水量仍不足"]) assert.ok(shownTexts(after).includes(text), text);
});

test("A01 never shows the restored state, even with the flag set", () => {
  const { renderer, calls } = createHarness();
  renderer.draw(snapshot("CH01-A01", "south", false, { ch01_node_stabilized: true }));
  assert.equal(calls.ellipse.length, 0);
});

test("A06 falls back to its state-aware greybox when images are not loaded", () => {
  const { renderer, calls } = createHarness({ imagesLoaded: false });
  renderer.draw(snapshot("CH01-A06", "south", false, { ch01_node_stabilized: true }));
  assert.equal(calls.drawImage.length, 0);
  assert.ok(calls.fillRect.length > 1);
  assert.ok(shownTexts(calls).includes("农田暂时缓解"));
});

test("A02 draws its own picture, the player sprite and its labels, with no greybox over them", () => {
  const { renderer, calls, images } = createHarness();
  renderer.draw(snapshot("CH01-A02"));
  assert.deepEqual(calls.drawImage.map(([image]) => image), [images.creek, images.player]);
  assert.deepEqual(calls.drawImage[0].slice(1), [0, 0, 960, 540]);
  const gauge = buildGameData().areas["CH01-A02"].backdropDecor.find(({ kind }) => kind === "gaugestone");
  assert.ok(calls.fillRect.length > 0 && calls.fillRect.every(([x, y, w, h]) => x >= gauge.x && y >= gauge.y && x + w <= gauge.x + gauge.w && y + h <= gauge.y + gauge.h), "nothing but the gauge");
});

test("the puddles and the gauge with its marks, low waterline and sign are drawn, with and without the picture", () => {
  const [puddles, gauge] = buildGameData().areas["CH01-A02"].backdropDecor;
  const inGauge = (x, y) => x >= gauge.x && x <= gauge.x + gauge.w && y >= gauge.y && y <= gauge.y + gauge.h;
  for (const imagesLoaded of [true, false]) {
    const { renderer, calls } = createHarness({ imagesLoaded });
    renderer.draw(snapshot("CH01-A02"));
    for (const [x, y] of puddles.points) assert.ok(calls.ellipse.some(([cx, cy]) => cx === x && cy === y), `puddle at ${x}`);
    const parts = calls.fillRect.map(([x, y, w, h], i) => ({ x, y, w, h, color: calls.fills[i] })).filter(({ x, y }) => inGauge(x, y));
    const marks = parts.filter(({ color, h }) => color === "#2f2c26" && h === 1);
    assert.ok(marks.length >= 4 && new Set(marks.map(({ w }) => w)).size === 2, "long and short marks");
    assert.ok(parts.some(({ w, h, y, color }) => color.startsWith("rgba") && h === 1 && w > gauge.w / 2 && y > gauge.y + gauge.h * 0.7), "old waterline, low on the stone");
    assert.ok(calls.arc.some(([x, y]) => inGauge(x, y)), "sign");
  }
});

test("the gauge of A02 stands on solid ground and its puddles lie in the creek", () => {
  const area = buildGameData().areas["CH01-A02"];
  const inside = (rect, x, y) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  const [puddles, gauge] = area.backdropDecor;
  const wall = area.obstacles.find(({ id }) => id === "lookout-wall");
  assert.ok(inside(wall, gauge.x, gauge.y) && inside(wall, gauge.x + gauge.w, gauge.y + gauge.h));
  const creek = area.decor.filter(({ kind }) => kind === "creek");
  for (const [x, y, half] of puddles.points) assert.ok(creek.some((bed) => inside(bed, x - half, y) && inside(bed, x + half, y)), String(x));
});

test("on a picture a thing is named only near it, with a ring under the one in reach; the debug panel shows all", () => {
  const draw = (areaId, place, extra = {}) => {
    const { renderer, calls } = createHarness();
    const view = snapshot(areaId);
    Object.assign(view.state.player, place);
    view.state.progress.quests = { "CH01-Q002": "active" };
    renderer.draw({ ...view, ...extra });
    return { texts: shownTexts(calls), rings: calls.ellipse.length };
  };
  const far = draw("CH01-A02", { x: 540, y: 370 });
  assert.ok(!far.texts.includes("异常水痕") && !far.texts.includes("通往森林深处"));
  // The puddles of A02 are ellipses too.
  const near = draw("CH01-A02", { x: 305, y: 240 });
  assert.ok(near.texts.includes("异常水痕"));
  assert.equal(near.rings, far.rings + 1);
  assert.ok(draw("CH01-A02", { x: 850, y: 130 }).texts.includes("通往森林深处"));
  const all = draw("CH01-A02", { x: 540, y: 370 }, { showSymbols: true });
  for (const name of ["异常水痕", "旧设施观察点", "通往森林深处"]) assert.ok(all.texts.includes(name), name);
  assert.ok(draw("CH01-A04", { x: 60, y: 270 }).texts.includes("导流阀"), "the greybox keeps its names");
});

test("a paused game holds its pictures still", (t) => {
  let now = 1000;
  t.mock.method(Date, "now", () => now);
  const { renderer, calls, images } = createHarness();
  const cell = (runStatus) => {
    calls.drawImage.length = 0;
    renderer.draw({ ...snapshot("CH01-A02", "south", true), runStatus });
    return calls.drawImage.find(([image]) => image === images.player).slice(1, 3).join();
  };
  const walking = new Set();
  for (let i = 0; i < 12; i += 1) { now += 90; walking.add(cell("running")); }
  assert.ok(walking.size > 1);
  const held = new Set();
  cell("paused");
  for (let i = 0; i < 12; i += 1) { now += 90; held.add(cell("paused")); }
  assert.equal(held.size, 1);
});

test("in the ruins the walls and the walkway cover the water, and the cable lies on the wall", () => {
  const { renderer, calls } = createHarness();
  renderer.draw(snapshot("CH01-A04", "south", false, { ch01_diversion_aligned: true }));
  const at = (x, y, w) => calls.fillRect.findLastIndex((rect) => rect[0] === x && rect[1] === y && rect[2] === w);
  assert.ok(at(636, 196, 324) >= 0 && at(636, 196, 324) < at(740, 0, 60), "water under the north wall");
  assert.ok(at(620, 212, 24) < at(0, 258, 960), "channel under the walkway");
  assert.ok(at(769, 286, 3) > at(740, 286, 60), "cable over the south wall");
});

test("every look in the ruins is known, and a channel that enters a wall has a mouth on either side", () => {
  const data = buildGameData();
  for (const area of Object.values(data.areas).filter(({ ground }) => ground === "ruins")) {
    for (const item of [...area.decor, ...area.obstacles]) assert.ok(item.look === undefined || Object.hasOwn(LOOKS, item.look), item.look);
  }
  const { renderer, calls } = createHarness();
  renderer.draw(snapshot("CH01-A04"));
  const has = (rect) => calls.fillRect.some((drawn) => drawn.join() === rect.join());
  assert.ok(has([740, 192, 8, 16]) && has([792, 192, 8, 16]));
});

test("the node is drawn in both states without its old dot, and its lamps open when it is stable", () => {
  const draw = (flags, events = {}) => {
    const { renderer, calls } = createHarness();
    const view = snapshot("CH01-A05", "south", false, flags);
    view.state.events = events;
    renderer.draw(view);
    return { texts: shownTexts(calls), rects: calls.fillRect.map((rect) => rect.join()) };
  };
  const before = draw({});
  assert.ok(before.texts.includes("源流节点（未恢复）"));
  assert.ok(before.rects.includes("380,314,12,3"));
  const after = draw({ ch01_node_stabilized: true }, { "CH01-E007": { status: "completed" } });
  assert.ok(after.texts.includes("源流节点（局部稳定）"));
  assert.ok(before.rects.includes("380,314,12,3") && after.rects.includes("380,310,12,3"), "the cap stands higher");
});

test("the sluice covers the way while shut, slides up when its flag is set, and leaves the way free", (t) => {
  let now = 1000;
  t.mock.method(Date, "now", () => now);
  const { renderer, calls } = createHarness();
  const gate = buildGameData().areas["CH01-A04"].obstacles.find(({ id }) => id === "CH01-A04-SLUICE");
  // The height of the leaf: the last tall dark shape as wide as the gate.
  const leaf = (flags) => {
    calls.fillRect.length = 0;
    renderer.draw(snapshot("CH01-A04", "south", false, flags));
    return Math.max(...calls.fillRect.filter(([x, y, w]) => x === gate.x && y === gate.y && w === gate.w).map(([, , , h]) => h));
  };
  assert.equal(leaf({}), gate.h);
  renderer.handleEvents([{ type: "flag.set", context: { flagId: "ch01_diversion_aligned" } }]);
  now += 250;
  assert.equal(leaf({ ch01_diversion_aligned: true }), gate.h / 2);
  now += 500;
  assert.ok(leaf({ ch01_diversion_aligned: true }) <= 6);
  const across = calls.fillRect.filter(([x, y, w, h]) => w < 8 && w > 2 && h >= gate.h && x >= gate.x - 6 && x <= gate.x + gate.w + 6 && y >= gate.y - 2 && y + h <= gate.y + gate.h + 4);
  assert.deepEqual(across, [], "no post stands across the walkway");
});

test("the ground of the ruins is painted once for each area", () => {
  const { renderer, calls } = createHarness({ cached: true });
  const cost = (areaId) => {
    calls.fillRect.length = 0;
    renderer.draw(snapshot(areaId));
    return calls.fillRect.length;
  };
  const first = cost("CH01-A04");
  assert.ok(cost("CH01-A04") < first);
  assert.ok(cost("CH01-A05") > cost("CH01-A05"));
});

test("the label of an exit at the map edge stays on the picture", () => {
  const { renderer, calls } = createHarness();
  renderer.draw({ ...snapshot("CH01-A02"), showSymbols: true });
  const [text, x] = calls.fillText.find(([label]) => label === "通往森林深处");
  assert.ok(x + (text.length * 13) / 2 <= 960, String(x));
});

test("A02 falls back to its greybox when images are not loaded", () => {
  const { renderer, calls } = createHarness({ imagesLoaded: false });
  renderer.draw(snapshot("CH01-A02"));
  assert.equal(calls.drawImage.length, 0);
  assert.ok(calls.fillRect.length > 1);
});

test("areas without a picture show the player's picture on the drawn ground", () => {
  const { renderer, calls, images } = createHarness();
  renderer.draw(snapshot("CH01-A04"));
  assert.deepEqual(calls.drawImage.map(([image]) => image), [images.player]);
  assert.ok(calls.fillRect.length > 1);
});

test("a character behind the tree crown or north of Eve is drawn before them", () => {
  const drawAt = (x, y) => {
    const { renderer, calls, images } = createHarness();
    const view = snapshot("CH01-A01");
    view.state.player = { x, y, facing: "south", moving: false };
    renderer.draw(view);
    return calls.drawImage.map(([image]) => ({ village: "background", player: "player", eve: "eve" })[Object.keys(images).find((name) => images[name] === image)]);
  };
  assert.deepEqual(drawAt(440, 180), ["background", "player", "background", "eve"], "the crown is drawn again over the player");
  assert.deepEqual(drawAt(540, 370), ["background", "eve", "player"], "in front of everything");
});

test("the autopilot's target cross is not drawn in a keyboard run", () => {
  const crosses = (controlMode) => {
    const { renderer, calls } = createHarness();
    const view = snapshot("CH01-A02");
    view.state.autopilot = { planId: "CH01-A02-PLAN", stepIndex: 0, waypointIndex: 0, phase: "running" };
    renderer.draw({ ...view, controlMode });
    return calls.strokes.filter((style) => style === "#e8e04a").length;
  };
  assert.equal(crosses("autopilot"), 1);
  assert.equal(crosses("manual"), 0);
});

function drawnNames(calls, images) {
  return calls.drawImage.map(([image]) => Object.keys(images).find((name) => images[name] === image));
}

test("A03 draws its picture, the closed barrier, the enemy and the player", () => {
  const { renderer, calls, images } = createHarness();
  const view = { ...snapshot("CH01-A03"), showSymbols: true };
  renderer.draw(view);
  assert.deepEqual(drawnNames(calls, images), ["forest", "barrier", "enemy", "player"], "the player stands south of the enemy");
  assert.equal(calls.drawImage[1][1], 0, "the closed cell");
  assert.ok(shownTexts(calls).includes("堵住的维护入口"));
  calls.drawImage.length = 0;
  view.state.player.y = 250;
  renderer.draw(view);
  assert.deepEqual(drawnNames(calls, images), ["forest", "barrier", "player", "enemy"], "north of the enemy they are behind it");
});

test("an open barrier shows its open cell and loses the name of the blocked entrance", () => {
  const { renderer, calls, images } = createHarness();
  renderer.draw(snapshot("CH01-A03", "south", false, { ch01_forest_gate_open: true }));
  const barrier = calls.drawImage.filter(([image]) => image === images.barrier);
  assert.deepEqual(barrier.map((args) => args[1]), [160], "already open when first seen: no opening effect");
  assert.ok(!shownTexts(calls).includes("堵住的维护入口"));
});

test("the player's side views come only from cells that face that way", () => {
  const cells = (facing, moving) => {
    const { renderer, calls, images } = createHarness();
    renderer.draw(snapshot("CH01-A02", facing, moving));
    const [, x, y] = calls.drawImage.find(([image]) => image === images.player);
    return [x / 256, y / 256];
  };
  assert.deepEqual(cells("east", false), [1, 2], "cell 0 of the row faces west");
  assert.deepEqual(cells("west", false), [0, 1]);
});

test("a new sheet with its own frames needs only data: walk, attack and direction cells", () => {
  // A replacement as a stronger tool may deliver it: other cell size, more frames, real side views.
  const data = withChanges((c) => {
    Object.assign(c.assets["player.hero"], { width: 768, height: 384, cell: [96, 96], draw: { width: 64, height: 64, feetBelow: 4 }, procedural: [] });
    c.assets["player.hero"].clips = {
      idle: { frames: [[0, 0]] },
      "walk.east": { frames: [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1]], frameMs: 1 },
      "attackWindup.east": { frames: [[6, 1], [7, 1]] },
    };
  });
  const { renderer, calls, images } = createHarness({ data });
  const cell = (view) => {
    calls.drawImage.length = 0;
    renderer.draw(view);
    return calls.drawImage.find(([image]) => image === images.player);
  };
  const walking = cell(snapshot("CH01-A03", "east", true));
  assert.deepEqual([walking[2], walking[3], walking[7], walking[8]], [96, 96, 64, 64]);
  assert.equal(walking[6], 370 + 4 - 64, "the feet stand feetBelow units under the position");

  const attacking = snapshot("CH01-A03", "east", true);
  attacking.state.world.encounter = {
    id: "CH01-ENC-FOREST",
    status: "active",
    enemies: [{ typeId: "CH01-ENEMY-MELEE", x: 440, y: 300, facing: "east", hp: 3, phase: "approach", phaseSteps: 0, telegraph: null, flashSteps: 0 }],
    turn: null,
    player: { hp: 3, attackPhase: "windup", attackSteps: 4, invulnSteps: 0, flashSteps: 0 },
  };
  assert.equal(cell(attacking)[1], 7 * 96, "the attack plays over its own length");
  assert.equal(cell(snapshot("CH01-A03", "north", true))[1], 0, "a missing direction falls back to idle");
});

test("a barrier with its own opening clip plays it", (t) => {
  let now = 1000;
  t.mock.method(Date, "now", () => now);
  const data = withChanges((c) => {
    Object.assign(c.assets["prop.forest-barrier"], { width: 800, procedural: [] });
    c.assets["prop.forest-barrier"].clips = { closed: { frames: [[0, 0]] }, opening: { frames: [[1, 0], [2, 0], [3, 0]] }, open: { frames: [[4, 0]] } };
  });
  const { renderer, calls, images } = createHarness({ data });
  const cellAt = (time, flags) => {
    now = time;
    calls.drawImage.length = 0;
    renderer.draw(snapshot("CH01-A03", "south", false, flags));
    return calls.drawImage.filter(([image]) => image === images.barrier).map((args) => args[1] / 160);
  };
  const open = { ch01_forest_gate_open: true };
  assert.deepEqual([cellAt(1000, {}), cellAt(1010, open), cellAt(1300, open), cellAt(1650, open), cellAt(1800, open)], [[0], [0], [2], [3], [4]]);
});

test("the guardian: every moment of its fight is drawn, it walks aside only after a win seen here, and stands after a load", () => {
  const { renderer, calls } = createHarness();
  const fight = (enemy) => {
    const shot = snapshot("CH01-A04");
    shot.state.events = { "CH01-E018": { status: "in_progress" } };
    shot.state.world = { encounter: {
      id: "CH01-ENC-GUARDIAN", status: "active",
      player: { hp: 3, attackPhase: "none", attackSteps: 0, invulnSteps: 0, flashSteps: 0 },
      enemies: [{ typeId: "CH01-BOSS-GUARDIAN", x: 700, y: 200, facing: "west", hp: 6, phase: "approach", phaseSteps: 4, cooldownSteps: 0, invulnSteps: 0, flashSteps: 0, telegraph: null, ...enemy }],
      turn: null,
    } };
    return shot;
  };
  const shadow = (shot) => {
    calls.ellipse.length = 0;
    renderer.draw(shot);
    assert.ok(calls.ellipse.length > 0 && calls.ellipse.flat().every((v) => typeof v !== "number" || Number.isFinite(v)));
    return calls.ellipse[0][0];
  };
  for (const phase of ["approach", "windup", "strike", "recovery"]) {
    for (const attackId of ["slam", "quake"]) for (const late of [false, true]) shadow(fight({ phase, attackId, late, hp: late ? 2 : 6, guardSteps: 3 }));
  }
  const stopped = snapshot("CH01-A04", "south", false, { ch01_a04_guardian_stopped: true });
  stopped.state.events = { "CH01-E018": { status: "completed" } };
  const place = buildGameData().areas["CH01-A04"].markers.find((m) => m.kind === "guardian").x;
  assert.ok(Math.abs(shadow(stopped) - place) < 5, "a loaded save: it stands in its place");
  shadow(fight({}));
  renderer.handleEvents([{ type: "encounter.completed", context: {} }]);
  assert.ok(shadow(stopped) > place + 100, "after the win it starts where it fell");
});

test("Eve's picture looks at the player beside her, in A01 and A06", () => {
  for (const areaId of ["CH01-A01", "CH01-A06"]) {
    const { renderer, calls, images } = createHarness();
    const cells = [[500, 338], [580, 338], [540, 310], [540, 370], [300, 350]].map(([x, y]) => {
      calls.drawImage.length = 0;
      const view = snapshot(areaId);
      Object.assign(view.state.player, { x, y });
      renderer.draw(view);
      const [, left, top] = calls.drawImage.find(([image]) => image === images.eve);
      return [left / 256, top / 256];
    });
    assert.deepEqual(cells, [[0, 1], [1, 1], [0, 3], [3, 0], [3, 0]], areaId);
  }
});

test("a picture still to be made is loaded only in the preview; the water, the levels and the gates are drawn on top", () => {
  assert.equal(createHarness().images.station, undefined);
  const { renderer, calls, images } = createHarness({ artPreview: true });
  const area = buildGameData().areas["CH02-A05"];
  const draw = (flags) => {
    calls.drawImage.length = 0;
    calls.fillRect.length = 0;
    renderer.draw(snapshot("CH02-A05", "south", false, flags));
    return calls.drawImage.filter(([image]) => image === images.station).map((args) => args.slice(1));
  };
  const drawnAt = ({ x, y, w, h }) => calls.fillRect.some(([left, top, width, height]) => left === x && top === y && width === w && height === h);
  const standing = area.decor.find((item) => item.kind === "gaugeWater" && !item.showWhenFlag && !item.hideWhenFlag);
  const frame = area.decor.find((item) => item.kind === "gaugeFrame");
  const far = area.decor.find((item) => item.kind === "gaugeWater" && item.hideWhenFlag);
  assert.deepEqual(draw({})[0], [0, 0, 960, 540], "the whole picture first");
  assert.ok(drawnAt(standing) && drawnAt(far), "levels");
  assert.ok(!drawnAt(frame), "what stays is in the picture");
  const before = calls.fillRect.length;
  draw({ ch02_station_running: true });
  assert.ok(calls.fillRect.length > before, "the water runs");
  assert.ok(!drawnAt(far));
});

test("on a picture a bridge still lies over the water, copied from the picture itself, and a gate opens", () => {
  const data = withChanges((c) => { c.areas["CH03-A01"].backdrop = "scene.regulating-station"; });
  const { renderer, calls, images } = createHarness({ data, artPreview: true });
  renderer.draw(snapshot("CH03-A01"));
  const parts = calls.drawImage.filter(([image]) => image === images.station).slice(1).map((args) => args.slice(1));
  assert.ok(parts.length > 0);
  for (const [sx, sy, sw, sh, x, y, w, h] of parts) assert.deepEqual([sx, sy, sw, sh], [2 * x, 2 * y, 2 * w, 2 * h], "the same place of the picture");
  const bridge = buildGameData().areas["CH04-A01"].decor.find(({ kind, x }) => kind === "walkway" && x === 0);
  const other = createHarness({ data: withChanges((c) => { c.areas["CH04-A01"].backdrop = "scene.regulating-station"; }), artPreview: true });
  other.renderer.draw(snapshot("CH04-A01"));
  assert.ok(other.calls.drawImage.some((args) => args.length === 9 && args[5] === bridge.x && args[6] === bridge.y && args[7] === bridge.w && args[8] === bridge.h), "the bridge");
  const area = data.areas["CH03-A01"];
  const gate = area.obstacles.find(({ kind, openWhenFlag }) => kind === "gate" && openWhenFlag);
  // Seen for the first time, so nothing is still sliding.
  const shapes = (flags) => {
    const fresh = createHarness({ data, artPreview: true });
    fresh.renderer.draw(snapshot("CH03-A01", "south", false, flags));
    return JSON.stringify(fresh.calls.fillRect);
  };
  assert.notEqual(shapes({}), shapes({ [gate.openWhenFlag]: true }));
});

test("on a picture round steps leave the water beside them alone, single leaves are not copied, and a room keeps its name", () => {
  const on = (areaId) => {
    const harness = createHarness({ data: withChanges((c) => { c.areas[areaId].backdrop = "scene.regulating-station"; }), artPreview: true });
    const shown = snapshot(areaId);
    harness.renderer.draw({ ...shown, state: { ...shown.state, puzzles: {} } });
    const copied = ({ x, y, w, h }) => harness.calls.drawImage.some((args) => args.length === 9 && args[5] === x && args[6] === y && args[7] === w && args[8] === h);
    const find = (kind) => buildGameData().areas[areaId].decor.find((item) => item.kind === kind);
    return { ...harness, copied, find };
  };
  const pool = on("CH04-A06");
  const steps = pool.find("wornSteps");
  assert.ok(pool.copied(steps));
  assert.ok(pool.calls.ellipse.some(([cx, cy, rx, ry]) => cx === steps.x + steps.w / 2 && cy === steps.y + steps.h / 2 && rx === steps.w / 2 && ry === steps.h / 2), "only the ellipse");
  assert.ok(!pool.copied(pool.find("meetingPool")));
  const outskirts = on("CH02-A03");
  assert.ok(!outskirts.copied(outskirts.find("sprouts")));
  // People are never part of a picture.
  const camp = on("CH04-A02");
  const row = buildGameData().areas["CH04-A02"].obstacles.find(({ look }) => look === "sittingPeople");
  assert.ok(!camp.copied(row));
  assert.ok(camp.calls.fillRect.concat(camp.calls.ellipse, camp.calls.arc).some(([x, y]) => x >= row.x && x <= row.x + row.w && y >= row.y && y <= row.y + row.h), "drawn by the game");
  assert.ok(shownTexts(on("CH01-A04").calls).includes("入口维护室"));
});
