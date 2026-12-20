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
    restoreSave: "从存档点重开",
    exportSave: "导出存档",
    importSave: "导入存档",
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
    save: "存档",
    savePersisted: "已保存到本地",
    saveSessionOnly: "仅本次会话有效",
  },
  notices: {
    local_invalid: "本地存档无法使用，下次经过检查点时会被覆盖。",
    local_read_failed: "无法读取本地存档，本次只能使用新的存档。",
    write_failed: "已存档，但未能保存到本地：仅本次会话有效，刷新后会丢失。",
    import_ok: "存档已导入，从存档点继续。",
    import_ok_session_only: "存档已导入，但未能保存到本地：仅本次会话有效。",
    import_rejected: "无法导入这个存档：",
  },
  // Player-readable reasons for rejected imports, by save error code.
  importReasons: {
    "save.not_json": "文件不是有效的存档文件。",
    "save.missing_field": "存档内容不完整。",
    "save.invalid_type": "存档内容格式不正确。",
    "save.version_invalid": "存档版本号无效。",
    "save.version_too_new": "存档来自更新版本的游戏，当前版本无法读取。",
    "save.version_too_old": "存档版本过旧，当前版本无法转换。",
    "save.checkpoint_unknown": "存档中的检查点在当前版本中不存在。",
    "save.checkpoint_not_saveable": "存档中的检查点不能用于存档。",
    "save.checkpoint_mismatch": "存档内容前后不一致。",
    "save.area_unknown": "存档中的区域在当前版本中不存在。",
    "save.position_blocked": "存档中的角色位置不可到达。",
    "save.route_invalid": "存档中的自动路线无效。",
    "save.autopilot_invalid": "存档中的自动模式状态无效。",
    "save.rng_invalid": "存档中的随机数状态无效。",
    "save.unexpected": "读取存档时发生意外错误。",
    "save.file_read_failed": "无法读取所选文件。",
    default: "存档无效。",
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
