/**
 * @module data/ui-text
 * Responsibility: all player-visible interface text (standard 11.3).
 * Owns state: none (static content).
 * Public API: UI_TEXT
 * Depends on: none
 */
export const UI_TEXT = {
  pageTitle: "沉寂之境",
  buttons: {
    start: "开始游戏",
    pause: "暂停",
    resume: "继续",
    restart: "重新开始",
    showPanel: "显示面板",
    hidePanel: "隐藏面板",
  },
  panel: {
    area: "当前区域",
    position: "角色坐标",
    behavior: "当前行为",
    target: "当前目标",
    recentEvents: "最近事件",
    quest: "任务状态",
    autoMode: "自动模式",
    system: "系统状态",
    lastIssue: "最近警告/错误",
    none: "无",
    notImplemented: "本阶段未实现",
    waypoint: "路径点",
    arrivedSuffix: "（已到达）",
    stuckReason: "原因",
    version: "版本",
  },
  facing: { east: "朝东", west: "朝西", north: "朝北", south: "朝南" },
  behavior: { moving: "移动中", still: "静止" },
  runStatus: {
    not_started: "未开始",
    running: "运行中",
    paused: "已暂停",
    failed: "已停止（错误）",
  },
  autopilotPhase: {
    idle: "待开始",
    running: "运行中",
    arrived: "已到达",
    stuck: "卡住",
  },
  versionStatus: {
    ok: "资源已是最新",
    mismatch: "资源未完全更新，请稍后强制刷新",
    unknown: "版本检测未完成",
  },
  errorScreen: {
    title: "游戏无法继续运行",
    hint: "请刷新页面重试。技术细节已记录在日志中。",
  },
};
