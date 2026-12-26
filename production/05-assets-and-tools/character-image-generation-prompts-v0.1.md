# 四位主要角色图片生成提示词 V0.1

- 状态：可用于概念候选图生成；不是最终角色造型或游戏 Sprite Sheet 规格
- 适用角色：岚、伊芙、维恩、瑟恩
- 依据：`design/04-visual-art/character-enemy-boss-concept-brief-v0.1.md`、`character-art-and-animation-requirements-v0.1.md`、`game-visual-style-standard-v0.1.md`
- 用途：先生成统一风格的角色概念候选，供制作人审阅身份辨识度、轮廓、气质和世界观一致性。
- 重要边界：概念图不等于正式立绘、三视图、像素精灵图或动画资源。岚的服饰局部细节仍遵守暂停决定；不得擅自锁定像素尺寸、帧数、方向数量、色板或最终服装结构。

## 1. 通用前置提示词

每次生成任一角色时，将本节通用提示词与对应角色专属提示词组合使用。若工具支持参考图，优先附上已获认可的游戏场景/角色参考图，以统一世界观风格；参考图只用于风格和比例，不得照搬其中无关人物。

```text
Create an original character concept for a refined high-resolution pixel-art 2D top-down fantasy adventure RPG.
The world is a grounded natural-fantasy setting of frontier villages, forests, ancient waterways and long-abandoned ruins.
Use carefully clustered pixels, crisp readable silhouette, rich but controlled natural colors, restrained detail,
consistent pixel density, coherent material rendering and soft daylight from the upper left.
The camera is top-down with a slight view of the front-facing surfaces, matching a polished top-down RPG game world.
Design the character to remain recognizable when displayed relatively small in gameplay.
Show the full body, with a neutral readable pose and a clear silhouette.
Use a plain transparent or unobtrusive neutral background. Keep the character centered and fully visible.
Original design only; do not imitate or reproduce any existing copyrighted character or game.
No text, labels, lettering, logo, UI, border, watermark, scenery, extra characters or weapons unless explicitly requested.
```

## 2. 岚（主角）

**身份基线：** 年轻、务实、自然系边境巡路者/探索者；熟悉道路、溪谷和森林，有责任感、好奇心和野外生活经验。不是天生救世主或华丽英雄。

```text
Design Lan, a young frontier pathfinder and practical wilderness explorer.
He should feel familiar with forest trails, streams and the everyday life of a small border village.
Give him a modest, capable and alert presence rather than a grand heroic or heavily armored appearance.
Use a lightweight adventurer silhouette suitable for long walks and exploration.
Follow the established direction of a short forest-green jacket with a short rounded shoulder cape,
light inner clothing, restrained brown and beige details, and a small practical travel pack or tool pouch.
Keep these elements simple and readable; do not invent elaborate costume ornaments or over-design small clothing details.
No prominent sword, oversized weapon, glowing magical gear, crown or heroic armor.
His posture should suggest someone observant, dependable and ready to investigate a trail.
The overall impression is young, grounded, resourceful and connected to nature.
```

**注意：** 岚已有的游戏精灵图提示词仍在素材目录中。本提示词用于角色概念候选，不取代既有 Sprite Sheet 提示词，也不代表服装细节重新定稿。

## 3. 伊芙（村庄水道维护者）

**身份基线：** 熟悉当地水源、植物和村庄生活；岚离开后留在村庄维护临时水道、组织居民用水并观察水位变化。温和但有行动力，力量来自经验、组织和持续照料，不是战斗能力。

```text
Design Eve, a capable young adult woman from a small frontier village who takes responsibility for maintaining its water channels.
She is gentle, attentive and approachable, but clearly active, practical and dependable rather than passive or fragile.
Her clothing should belong to ordinary village work and outdoor maintenance: a simple cream or natural-light blouse
with practical sleeves, a modest green work skirt or equivalent practical lower garment, sturdy brown footwear,
and a small belt pouch for everyday tools.
Long light-brown hair tied back with a restrained green ribbon is a possible identifying feature.
Avoid ornate noble clothing, heavy armor, weapons, magical robes or a stereotypical water-mage appearance.
Her silhouette and accessories may subtly suggest familiarity with plants, buckets, channels and village routines,
without turning these objects into excessive decoration.
Use a relaxed but purposeful stance, as if she has paused during a real task and is ready to continue working.
Her visual identity should communicate warmth, practical knowledge, community responsibility and quiet determination.
```

**注意：** 现有伊芙精灵图提示词仍在素材目录中；概念候选不意味着必须制作战斗动作。

## 4. 维恩（古代文明调查者）

**身份基线：** 流动记录者和古代文明调查者。好奇、理性、重视证据和记录，但不是无所不知的导师；会结合环境证据修正自己的判断。

```text
Design Vayne, a traveling field researcher and careful recorder of ancient civilizations.
He should look like someone who walks between settlements and ruins, observes details, compares evidence
and keeps a practical record of what he discovers.
Give him an intelligent, curious and thoughtful presence without making him look like an all-knowing wizard,
royal scholar or elderly master.
Use practical travel clothing suited to walking and field investigation, with a distinctive but restrained silhouette.
Include one or two readable research-related items such as a compact notebook, field journal, document case,
small writing tool or practical travel satchel. These objects should feel used and functional, not luxurious.
His clothing may suggest a person who values organization and careful observation, while remaining part of the same
natural-fantasy world as Lan and Eve.
Avoid magical staffs, glowing spell effects, oversized books, academic robes, excessive jewelry and combat-focused armor.
Use a pose that suggests pausing to inspect a carved mark or compare a written note with something nearby.
His visual identity should communicate curiosity, evidence-based thinking, mobility and willingness to revise an assumption.
```

## 5. 瑟恩（遗迹修复团体负责人）

**身份基线：** 有责任感、强硬务实的修复团体负责人。亲眼见过聚落因环境衰退而消失，希望尽快帮助更多地区；方案有短期收益，也会转移区域压力。不能脸谱化为邪恶反派。

```text
Design Theron, the pragmatic leader of a group devoted to restoring ancient infrastructure.
He has personally witnessed communities decline under environmental hardship, and his appearance should convey
responsibility, urgency, experience and firm decision-making.
He should look like a capable organizer and hands-on restoration leader who has spent time around old facilities,
tools and difficult field conditions.
Give him a grounded, mature and authoritative presence through posture, practical clothing and a clear silhouette,
not through villain clichés or exaggerated menace.
Use durable travel/work garments, restrained protective details and one or two functional restoration-related items
such as a tool belt, gloves, a practical field case or a small equipment component.
Keep the design believable within the same natural-fantasy world as the other characters.
Do not give him a skull motif, sinister black-and-red villain costume, monstrous features, evil grin,
crown, oversized weapon or supernatural aura.
His expression and stance may be firm and under pressure, but should retain the impression that he genuinely
believes his plan can help people.
The visual contrast with Lan should come from his preference for decisive large-scale intervention
rather than local observation, not from making him look inherently evil.
```

## 6. 统一生成与审阅要求

建议每个角色先生成 3–4 个造型候选，单张只出现一个角色；候选之间只改变可审阅的轮廓、服装组合或随身物件，不改变人物身份和叙事基线。

审阅顺序：
1. 第一眼是否能读出人物身份和性格。
2. 与其他三位角色是否容易区分，同时属于同一世界。
3. 缩小后轮廓和关键识别物是否仍清楚。
4. 是否违反人物弧线、角色关系、Sourceflow 规则或既有服饰暂停决定。
5. 是否出现未经批准的武器、魔法设定、人物关系或剧情暗示。

通过概念审阅后，再单独确定游戏内精灵图的方向、动作、帧数、格子、锚点和导出规格。不得直接把概念图切图当成正式 Sprite Sheet。

## 7. 当前不包含的素材

本文件只补齐四位主要人物的概念生成提示词，不代表以下提示词和素材已经完成：
- 维恩、瑟恩的正式 Sprite Sheet 与剧情动作图集。
- 五类敌人的完整具体造型及其 Sprite Sheet。
- 四章 Boss 的正式造型、阶段图和动画图集。
- 角色立绘、表情差分、剧情特写。
- Sourceflow 能力特效、攻击预警、命中/受击特效。
- 场景、机关、水流、节点和道具的全部正式素材。

这些内容应按实际章节、玩法闭环和资产优先级逐项建立，不应一次性批量锁定技术规格。
