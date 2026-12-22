/**
 * @module data/skill-tree
 * Responsibility: what can be learned with skill points (0152). Pure data.
 * Owns state: none (static content).
 * Public API: SKILL_TREE
 * Depends on: none
 *
 * Paths, each learned from its first entry on; every entry costs one point. Released ids must stay: saves name them.
 * - An entry whose id is a skill of data/skills is that skill: once learned it can be taken into fights.
 * - Any other has a name and always works: modifiers (rules/player-stats) and/or skillChanges, numbers added to
 *   those of a skill: { skillId: { key: amount } }.
 */
export const SKILL_TREE = [
  {
    id: "path.strike",
    name: "出手",
    entries: [
      { id: "talent.quick-recovery", name: "利落收招", description: "普通攻击的收招更快。", modifiers: { attackRecoverySteps: -2 } },
      { id: "skill.heavy-blow", description: "起手慢，打得重。范围和手中的武器一样。" },
      { id: "talent.momentum", name: "乘势", description: "重击打中后，恢复 2 点气力。", skillChanges: { "skill.heavy-blow": { staminaOnHit: 2 } } },
    ],
  },
  {
    id: "path.step",
    name: "走位",
    entries: [
      { id: "talent.light-step", name: "轻步", description: "战斗中走路快 10%。", modifiers: { fightSpeedBonus: 10 } },
      { id: "skill.dash", description: "朝移动方向快速前进一段。途中仍会受伤，碰到障碍就停。" },
      { id: "talent.long-dash", name: "远疾步", description: "疾步的距离更远。", skillChanges: { "skill.dash": { distance: 25 } } },
    ],
  },
  {
    id: "path.answer",
    name: "应对",
    entries: [
      { id: "talent.steady-breath", name: "调息", description: "气力恢复快 25%。", modifiers: { staminaRegenBonus: 25 } },
      { id: "skill.brace", description: "1.5 秒内挡掉下一次伤害。没有被打中也算用掉。" },
      { id: "talent.herb-lore", name: "善用草药", description: "草药包多恢复 1 点生命。", modifiers: { healBonus: 1 } },
    ],
  },
];
