/**
 * @module data/world-map
 * Responsibility: the map window's places and ways (0170, UI design section 4): where each place lies on the
 *   sheet and which areas it stands for.
 * Owns state: none (static content).
 * Public API: WORLD_MAPS
 * Depends on: none
 *
 * One map per chapter. nodes: { id, name, areaIds, x, y, w, h, marks? }; the village is one place in two
 * areas. ways: { from, to } in the order the player finds them; a way is drawn once its start is explored.
 * marks: { x, y, flag, before, after } an important thing in area coordinates and its name by state.
 */
export const WORLD_MAPS = [
  {
    id: "CH01",
    width: 560,
    height: 250,
    nodes: [
      { id: "village", name: "边境村庄", areaIds: ["CH01-A01", "CH01-A06"], x: 20, y: 146, w: 144, h: 81 },
      { id: "creek", name: "枯溪小径", areaIds: ["CH01-A02"], x: 20, y: 18, w: 144, h: 81 },
      { id: "forest", name: "枯溪森林", areaIds: ["CH01-A03"], x: 208, y: 18, w: 144, h: 81 },
      { id: "ruins", name: "旧水道遗迹", areaIds: ["CH01-A04"], x: 396, y: 18, w: 144, h: 81 },
      {
        id: "node",
        name: "源流节点",
        areaIds: ["CH01-A05"],
        x: 396,
        y: 146,
        w: 144,
        h: 81,
        marks: [{ x: 480, y: 250, flag: "ch01_node_stabilized", before: "未恢复", after: "局部稳定" }],
      },
    ],
    ways: [
      { from: "village", to: "creek" },
      { from: "creek", to: "forest" },
      { from: "forest", to: "ruins" },
      { from: "ruins", to: "node" },
      { from: "node", to: "village" },
    ],
  },
  {
    id: "CH02",
    width: 648,
    height: 316,
    nodes: [
      { id: "road", name: "旧商路", areaIds: ["CH02-A01"], x: 12, y: 128, w: 112, h: 63 },
      { id: "canyon", name: "驿站峡谷", areaIds: ["CH02-A02"], x: 140, y: 128, w: 112, h: 63 },
      { id: "outskirts", name: "城市外围", areaIds: ["CH02-A03"], x: 268, y: 128, w: 112, h: 63, marks: [{ x: 720, y: 240, flag: "ch02_pool_open", before: "干水池", after: "水池有水" }] },
      { id: "quarter", name: "生活区", areaIds: ["CH02-A04"], x: 396, y: 128, w: 112, h: 63, marks: [{ x: 850, y: 206, flag: "ch02_shortcut_open", after: "捷径" }] },
      { id: "station", name: "调节分站", areaIds: ["CH02-A05"], x: 396, y: 24, w: 112, h: 63, marks: [{ x: 480, y: 270, flag: "ch02_station_running", before: "停着", after: "运转" }] },
      { id: "corridor", name: "输水廊道", areaIds: ["CH02-A06"], x: 268, y: 232, w: 112, h: 63, marks: [{ x: 562, y: 250, flag: "ch02_keepers_room_found", after: "维护者小室" }] },
      { id: "chamber", name: "蓄水室", areaIds: ["CH02-A07"], x: 396, y: 232, w: 112, h: 63, marks: [{ x: 850, y: 206, flag: "ch02_shortcut_open", after: "捷径" }] },
      { id: "hall", name: "守卫大厅", areaIds: ["CH02-A08"], x: 524, y: 232, w: 112, h: 63 },
    ],
    ways: [
      { from: "road", to: "canyon" },
      { from: "canyon", to: "outskirts" },
      { from: "outskirts", to: "quarter" },
      { from: "quarter", to: "station" },
      { from: "quarter", to: "corridor" },
      { from: "corridor", to: "chamber" },
      { from: "chamber", to: "hall" },
    ],
  },
  {
    // Below ground on the left, above it on the right (0194). It grows with the areas that can be played.
    id: "CH03",
    width: 648,
    height: 316,
    nodes: [
      { id: "gallery", name: "输水主廊", areaIds: ["CH03-A01"], x: 12, y: 40, w: 112, h: 63 },
      { id: "station", name: "分流维护站", areaIds: ["CH03-A02"], x: 140, y: 40, w: 112, h: 63 },
      { id: "edge", name: "失衡边缘", areaIds: ["CH03-A03"], x: 268, y: 40, w: 112, h: 63 },
      { id: "settlement", name: "旧节点聚落", areaIds: ["CH03-A04"], x: 396, y: 40, w: 112, h: 63, marks: [{ x: 870, y: 300, flag: "ch03_shortcut_open", after: "捷径" }] },
      { id: "records", name: "维护者记录区", areaIds: ["CH03-A05"], x: 396, y: 136, w: 112, h: 63, marks: [{ x: 780, y: 95, flag: "ch03_side_room_found", after: "记录区侧室" }] },
      { id: "proving", name: "双节点试验场", areaIds: ["CH03-A06"], x: 396, y: 232, w: 112, h: 63 },
      { id: "second", name: "第二处节点", areaIds: ["CH03-A07"], x: 524, y: 232, w: 112, h: 63, marks: [{ x: 850, y: 100, flag: "ch03_shortcut_open", after: "捷径" }] },
    ],
    ways: [{ from: "gallery", to: "station" }, { from: "station", to: "edge" }, { from: "edge", to: "settlement" }, { from: "settlement", to: "records" }, { from: "records", to: "proving" }, { from: "proving", to: "second" }],
  },
  {
    // Towards the core (0203). It grows with the areas that can be played.
    id: "CH04",
    width: 776,
    height: 316,
    nodes: [
      { id: "outskirts", name: "中央核心外围", areaIds: ["CH04-A01"], x: 12, y: 88, w: 112, h: 63 },
      { id: "camp", name: "修复团体营地", areaIds: ["CH04-A02"], x: 140, y: 88, w: 112, h: 63, marks: [{ x: 600, y: 420, flag: "ch04_shortcut_open", after: "捷径" }] },
      { id: "works", name: "外围维护区", areaIds: ["CH04-A03"], x: 268, y: 88, w: 112, h: 63, marks: [{ x: 869, y: 105, flag: "ch04_side_room_found", after: "隔离室" }] },
      { id: "control", name: "核心控制室", areaIds: ["CH04-A04"], x: 396, y: 88, w: 112, h: 63 },
      { id: "guard", name: "守护室", areaIds: ["CH04-A05"], x: 396, y: 192, w: 112, h: 63, marks: [{ x: 150, y: 310, flag: "ch04_shortcut_open", after: "捷径" }] },
      { id: "confluence", name: "源流汇合之地", areaIds: ["CH04-A06"], x: 524, y: 88, w: 112, h: 63 },
      { id: "home", name: "边境村庄", areaIds: ["CH04-A07"], x: 652, y: 88, w: 112, h: 63 },
    ],
    ways: [{ from: "outskirts", to: "camp" }, { from: "camp", to: "works" }, { from: "works", to: "control" }, { from: "control", to: "guard" }, { from: "control", to: "confluence" }, { from: "confluence", to: "home" }],
  },
];
