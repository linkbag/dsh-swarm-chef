[English](coordinate.md) · [技能课堂](README.zh-CN.md) · [工作流](workflows.zh-CN.md) · [构建器方法](methods.zh-CN.md) · [Swarm Chef](../../README.zh-CN.md)

# 任务分配与协作

[poteto-mode](coordinate.zh-CN.md#poteto-mode) · [subagent-driven-development](coordinate.zh-CN.md#subagent-driven-development) · [implement-spec](coordinate.zh-CN.md#implement-spec) · [dispatching-parallel-agents](coordinate.zh-CN.md#dispatching-parallel-agents) · [using-git-worktrees](coordinate.zh-CN.md#using-git-worktrees) · [swarm](coordinate.zh-CN.md#swarm) · [arena](coordinate.zh-CN.md#arena) · [handoff](coordinate.zh-CN.md#handoff) · [writing-plans](coordinate.zh-CN.md#writing-plans)

## poteto-mode

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/poteto-mode/SKILL.md)<br>
根据新功能、调查、缺陷或性能任务选择 pstack 工作流，并协调所需的配套技能。

**[改编自上游](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/poteto-mode/playbooks/perf-issue.md)**<br>
pstack 的性能流程先采集轨迹，再判断哪些工作可以省掉，之后才考虑如何加快。

**操作步骤**

1. 识别真正的请求。回归问题要复现，新增功能要设计，性能主张要有基线。
2. 阅读对应流程，明确共享前提、独立工作和最终检查，标出负责人保留的决定。
3. 只在获准后分派环境支持的工作。整合结果，验证原始目标并列出未决问题。

**应交付**<br>
一条清晰路线、具体分工和经主智能体验证的综合结论。

**常见误区**<br>
原版依赖 Cursor 工具和配套流程。在 Chef 中借鉴决策方法，承诺分派前先核对工具。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [swarm](coordinate.zh-CN.md#swarm) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 poteto-mode 的做法。场景为 pstack 的性能流程先采集轨迹，再判断哪些工作可以省掉，之后才考虑如何加快。 请演示操作步骤和这种预期结果。一条清晰路线、具体分工和经主智能体验证的综合结论。 只在对话中演练，请勿修改文件或联系他人。

</details>

## subagent-driven-development

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/subagent-driven-development/SKILL.md)<br>
为每个任务安排独立的实现智能体，再分别检查是否满足规格以及代码质量。

**练习示例**<br>
三次迁移都会修改同一路由。每次给新的执行者分派一项迁移，评审通过后再开始下一项。

**操作步骤**

1. 主智能体先通读计划，再交给一位执行者当前任务、相关上下文、约束和证据要求。
2. 按任务要求和工程质量检查差异，解决具体问题并重做受影响的检查。
3. 把已验证的结果交给下一项任务，最后评审整个分支以发现交互问题。

**应交付**<br>
每项任务的证据和对整套改动的集成评审。

**常见误区**<br>
新上下文有成本。并发修改重叠文件会破坏这种串行隔离。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [code-review](review.zh-CN.md#code-review) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 subagent-driven-development 的做法。场景为 三次迁移都会修改同一路由。每次给新的执行者分派一项迁移，评审通过后再开始下一项。 请演示操作步骤和这种预期结果。每项任务的证据和对整套改动的集成评审。 只在对话中演练，请勿修改文件或联系他人。

</details>

## implement-spec

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/implement-spec/SKILL.md)<br>
按依赖关系安排可开工的任务，在独立 Git 工作树中实现，再整合各个分支。

**练习示例**<br>
一份共享契约确定后，接口和导入器可以分别开发。两者合入后才能开始系统测试。

**操作步骤**

1. 读取已确认的依赖图和集成基线，找出前提满足且能隔离的任务。
2. 在获准执行时，为每个独立写入者提供从同一基线建立的独立工作目录，交付前同步集成进展。
3. 逐项整合已审阅的改动并重算就绪任务，测试和评审合并结果后再考虑外部操作。

**应交付**<br>
每张任务单到集成改动的对应关系、最终评审和剩余阻塞项。

**常见误区**<br>
原版可能合并分支和更新任务系统。只要求规划时仅绘制依赖图。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [code-review](review.zh-CN.md#code-review) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 implement-spec 的做法。场景为 一份共享契约确定后，接口和导入器可以分别开发。两者合入后才能开始系统测试。 请演示操作步骤和这种预期结果。每张任务单到集成改动的对应关系、最终评审和剩余阻塞项。 只在对话中演练，请勿修改文件或联系他人。

</details>

## dispatching-parallel-agents

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/dispatching-parallel-agents/SKILL.md)<br>
将相互独立的调查分给多个智能体，为每个智能体限定范围，最后汇总发现。

**[改编自上游](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/dispatching-parallel-agents/SKILL.md)**<br>
上游示例将智能体取消、批处理完成和批准时序三类失败分给不同的调查者。

**操作步骤**

1. 按可能原因分组，先排查共用数据、时钟或最近一次依赖升级。
2. 每个独立调查者领取一组失败测试、相同基线和明确的实证要求。
3. 集中核对原因及重叠改动，运行组合测试，检查各组是否互相干扰。

**应交付**<br>
每组的原因和复现方法，以及一次合并后的测试结果。

**常见误区**<br>
若失败都依赖同一套有状态的初始化，应先统一调查该入口。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 dispatching-parallel-agents 的做法。场景为 上游示例将智能体取消、批处理完成和批准时序三类失败分给不同的调查者。 请演示操作步骤和这种预期结果。每组的原因和复现方法，以及一次合并后的测试结果。 只在对话中演练，请勿修改文件或联系他人。

</details>

## using-git-worktrees

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/using-git-worktrees/SKILL.md)<br>
检查当前工作区是否隔离，按需创建独立的 Git 工作树，并确认初始状态。

**练习示例**<br>
当前目录中有同事尚未提交的改动，你要单独验证一次迁移。

**操作步骤**

1. 查看分支、工作树列表、本地修改和预期基线，判断环境是否已提供隔离。
2. 确有需要且获准时，使用宿主的工作树机制。核对路径、分支、起点和项目环境。
3. 编辑前先跑基线，记下已有失败以及后续集成所需的工作目录。

**应交付**<br>
已核实的隔离目录、起始版本和基线结果。

**常见误区**<br>
工作树之间仍可能共用数据库、端口和缓存。另行隔离这些资源，切勿删除他人的工作。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [tdd](implement.zh-CN.md#tdd) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 using-git-worktrees 的做法。场景为 当前目录中有同事尚未提交的改动，你要单独验证一次迁移。 请演示操作步骤和这种预期结果。已核实的隔离目录、起始版本和基线结果。 只在对话中演练，请勿修改文件或联系他人。

</details>

## swarm

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/swarm/SKILL.md) · [补充原文](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/poteto-mode/playbooks/feature.md)<br>
将目标拆成独立的调查方向或多组并行尝试，收集证据并整合各方结论。

**练习示例**<br>
发布前分别检查键盘操作、持久化和错误恢复，每位执行者只提交一个区域的证据。

**操作步骤**

1. 明确完成条件，选择分区覆盖或多方案竞赛，设置预算和共同版本。
2. 逐人写明允许的动作、独立输出位置、停止条件和证据要求，共享修改串行进行。
3. 核对每个执行者的状态，包括受阻者。合并重复发现，重跑有争议的检查并标出遗漏。

**应交付**<br>
一张覆盖表，说明每条路径在哪个版本执行、结果如何、还有哪些空白。

**常见误区**<br>
增加智能体无法弥补缺失的验收标准。避免同时写入同一个目录或数据集。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [code-review](review.zh-CN.md#code-review) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 swarm 的做法。场景为 发布前分别检查键盘操作、持久化和错误恢复，每位执行者只提交一个区域的证据。 请演示操作步骤和这种预期结果。一张覆盖表，说明每条路径在哪个版本执行、结果如何、还有哪些空白。 只在对话中演练，请勿修改文件或联系他人。

</details>

## arena

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/arena/SKILL.md)<br>
让多个智能体独立解决同一问题，再由评判者依据单独的评分标准比较结果。

**练习示例**<br>
用任务完成率、键盘操作步数和窄屏可读性来评判两种归档页面。

**操作步骤**

1. 给候选者同一需求和输入，单独准备可评分的标准，明确哪些失败会淘汰方案。
2. 保持候选方案隔离。评审在相同条件下试用，指出各自最强的一点和一个具体缺陷。
3. 依评分标准选出统一的基础版本，只吸收兼容改进，再完整测试组合结果。

**应交付**<br>
一张决策表、选中的版本、取舍理由及最新验证结果。

**常见误区**<br>
这种方式适合比较同一问题的多种解法。相互独立的问题宜分区调查。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [verification-before-completion](verify.zh-CN.md#verification-before-completion) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 arena 的做法。场景为 用任务完成率、键盘操作步数和窄屏可读性来评判两种归档页面。 请演示操作步骤和这种预期结果。一张决策表、选中的版本、取舍理由及最新验证结果。 只在对话中演练，请勿修改文件或联系他人。

</details>

## handoff

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/productivity/handoff/SKILL.md)<br>
为接手的智能体记录带日期的进展摘要、产物链接、未决事项和后续步骤。

**练习示例**<br>
另一个对话要接手已迁移 8 个包的任务。接手者需要知道剩余 4 个包和最近一次通过的检查。

**操作步骤**

1. 写明目标、工作目录、基础版本、用户决定、完成情况及剩余包的完整名称。
2. 链接交付物，记录检查日期和结果，去除凭证、个人信息和冗长日志。
3. 指定下一步与一个需要暂停的条件，要求新会话先复核分支和证据。

**应交付**<br>
一份带日期的交接记录，新读者无需原对话也能继续。

**常见误区**<br>
Matt 原版写入临时说明。Project Chef 也能保存结构化本地进度。两者都无法保证文件未变。

**DSH** · 辅助 · 规划、评审 / 手动选择<br>
下一课 [writing-plans](coordinate.zh-CN.md#writing-plans) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 handoff 的做法。场景为 另一个对话要接手已迁移 8 个包的任务。接手者需要知道剩余 4 个包和最近一次通过的检查。 请演示操作步骤和这种预期结果。一份带日期的交接记录，新读者无需原对话也能继续。 只在对话中演练，请勿修改文件或联系他人。

</details>

## writing-plans

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/writing-plans/SKILL.md)<br>
将已确定的规格细化为实施步骤，逐项列出涉及的文件、操作和验证方式。

**练习示例**<br>
恢复功能的规格已定，需要一份不熟悉该服务的开发者也能执行的计划。

**操作步骤**

1. 查看真实目录，逐项列出要改的文件、契约和测试。
2. 围绕行为排列小任务。每项写明检查方式、最初的预期失败、改动和通过条件。
3. 检查每条验收标准能否对应到任务，排查遗漏的依赖、无人负责的文件和模糊占位符。

**应交付**<br>
能实际执行的步骤，含准确文件名、项目命令和预期结果。

**常见误区**<br>
先在仓库核实命令。照搬通用计划可能让开发者寻找不存在的测试。

**DSH** · 主技能 · 规划 / 手动选择<br>
下一课 [tdd](implement.zh-CN.md#tdd) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 writing-plans 的做法。场景为 恢复功能的规格已定，需要一份不熟悉该服务的开发者也能执行的计划。 请演示操作步骤和这种预期结果。能实际执行的步骤，含准确文件名、项目命令和预期结果。 只在对话中演练，请勿修改文件或联系他人。

</details>
