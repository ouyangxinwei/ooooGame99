/**
 * @module data/ui-text
 * Responsibility: player-visible text of the 0096 slice. Pure data only.
 * Owns state: none.
 * Public API: UI_TEXT
 * Depends on: none
 */

export const UI_TEXT = {
  title: "0096 视觉与战斗实验切片（原型 · 占位资源）",
  controls: "移动：WASD / 方向键　普通攻击：J / 空格　技能：K　重开本场景：R　穿过画面边缘的小路切换场景",
  sceneNames: { clearing: "林间空地", ruins: "旧石遗迹" },
  player: "旅人",
  monster: "苔团兽（原型）",
  loading: "正在载入场景资源…",
  victory: "已击败怪物 · 可前往小路切换场景，或按 R 重开",
  defeat: "你倒下了 · 按 R 重开本场景",
  skillReady: "技能就绪",
  skillCooling: "技能冷却中",
  missingAssets: "缺失资源（已用占位图）",
  quality: "画质",
  reviewTitle: "0096 P0 美术样张适配审查（静态样张，动作帧未制作）",
  bootFailed: "原型启动失败，请查看控制台日志。",
};
