# BEME 游戏研发约定

本节适用于仓库中的游戏玩法任务。每次开始前先读 Game Studio 的 [Experience-Centered, Experiment-Driven Development（以游戏体验为中心的实验驱动开发）](../../A-github/game-studio/blueprints/DEVELOPMENT.md)，再读对应项目的蓝图和 [业务规则](BUSINESS_RULES.md)。全局规范只在 Game Studio 维护。若本机目录不同，请从 Game Studio 仓库根目录定位 `blueprints/DEVELOPMENT.md`。

**先证明好玩，再进行规模化开发。** 在项目里记录具体体验目标、假设、对照结果和人工结论。缺少真人试玩与明确验收时，标记为待验证。AI 不得根据脚本通关、测试通过或功能完成自行批准集成。

## 《折阵》

- 源码在 [洄游/fold](洄游/fold/)。[研发蓝图](../../A-github/game-studio/blueprints/projects/fold/development-blueprint.json) 继承全局规范。区分现状、待验证实验和优化建议，按需查阅 [评审资料](../../A-github/game-studio/docs/fold/README.md)。
- 现阶段只以研发实验室和《星环渡》首关 Demo 为基线。奖励演武辅助首关，多图远征另审。构筑评审关心玩家为何改变布防或施法时机，脚本覆盖不能推算玩家胜率。
- 实验室可以改进，旧能力不能少。交付时从游戏入口、离线包与蓝图都要能找到英雄实验室、物理实验室和普通靶场。按[能力清单](洄游/fold/trials/heroes-protocol.md)实际试用原英雄、技能、调参、预设与导入导出。保留旧代码但让人找不到入口也算回归。
- 保留共享战斗逻辑、美术与 UI 分层、换皮和已有测试。用户已批准在隔离的[试炼场](洄游/fold/trials/README.md)开发构筑、遭遇、随机获取与成长实验。正式游戏的平衡、存档、关卡和架构改造仍需单独批准。
- 每次玩法实验先写目标、对照与可推翻假设的条件。分开记录实装状态、机器观测、真人反馈与决定。随阶段同步 Game Studio 的《折阵》蓝图。完成独立改动并验证后只提交本次相关文件，推送至当前上游并核对远端。提交不代表玩法通过验收。
