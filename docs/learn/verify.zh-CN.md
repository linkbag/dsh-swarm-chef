[English](verify.md) · [技能课堂](README.zh-CN.md) · [工作流](workflows.zh-CN.md) · [构建器方法](methods.zh-CN.md) · [Swarm Chef](../../README.zh-CN.md)

# 验证产品

[create-verification-skill](verify.zh-CN.md#create-verification-skill) · [maintain-verification-skill](verify.zh-CN.md#maintain-verification-skill) · [verification-before-completion](verify.zh-CN.md#verification-before-completion) · [playwright-cli](verify.zh-CN.md#playwright-cli) · [qa-only](verify.zh-CN.md#qa-only)

## create-verification-skill

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/create-verification-skill/SKILL.md)<br>
为当前代码库建立可重复使用的验证流程，梳理用户路径并说明如何确认实际结果。

**练习示例**<br>
把“验证恢复功能”变成可重做的流程。打开预置的归档列表、恢复一行、刷新并检查活动列表。

**操作步骤**

1. 检查应用真实的启动方式，找到测试数据、干净的用户环境、稳定控件和安全的清理方法。
2. 为关键功能写出用户动作、可见结果、持久化影响和失败场景。按需保存为项目内的验证流程。
3. 从干净环境照做，补齐遗漏步骤，保留证据并确认其他人也能复现。

**应交付**<br>
经实测的启动说明和功能清单，列明断言与清理步骤。

**常见误区**<br>
编写流程和实际执行是两项交付物。只填示例选择器无法证明验证成功。

**DSH** · 主技能 · 构建 / 手动选择<br>
下一课 [playwright-cli](verify.zh-CN.md#playwright-cli) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 create-verification-skill 的做法。场景为 把“验证恢复功能”变成可重做的流程。打开预置的归档列表、恢复一行、刷新并检查活动列表。 请演示操作步骤和这种预期结果。经实测的启动说明和功能清单，列明断言与清理步骤。 只在对话中演练，请勿修改文件或联系他人。

</details>

## maintain-verification-skill

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/maintain-verification-skill/SKILL.md)<br>
对照当前代码与实际运行结果，检查功能清单和验证流程，提出更新建议。

**练习示例**<br>
新版界面把归档按钮移进了菜单。需要判断是验证指南过期，还是产品发生回归。

**操作步骤**

1. 找到对应验证流程和功能索引，逐一核对文档指向的文件、命令和当前源码中的控件。
2. 在真实产品上逐项操作，区分文档偏差与产品缺陷，标出受阻场景。
3. 只修正证据充分的指南或工具差异并重跑，说明完全一致、已修订或受阻的状态。

**应交付**<br>
每项功能的源码核对和实测覆盖表，附已修订项与缺口。

**常见误区**<br>
不能为了让损坏的产品通过而降低断言。无法使用的环境应标成验证缺口。

**DSH** · 主技能 · 构建 / 手动选择<br>
下一课 [create-verification-skill](verify.zh-CN.md#create-verification-skill) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 maintain-verification-skill 的做法。场景为 新版界面把归档按钮移进了菜单。需要判断是验证指南过期，还是产品发生回归。 请演示操作步骤和这种预期结果。每项功能的源码核对和实测覆盖表，附已修订项与缺口。 只在对话中演练，请勿修改文件或联系他人。

</details>

## verification-before-completion

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/verification-before-completion/SKILL.md)<br>
在宣布完成前重新执行检查，阅读完整输出，并确认每一项结论都有对应证据。

**练习示例**<br>
执行者说静态检查通过，所以构建成功。应实际运行构建后再下结论。

**操作步骤**

1. 写出想证明的结论，选择能推翻它的命令或用户操作。
2. 在当前候选版本上执行到底，检查退出状态、数量、跳过项和关键输出。
3. 只报告这次执行能够支持的结论。改动后重做受影响的检查并说明尚未证实的部分。

**应交付**<br>
结论对应的命令、版本、结果及限制。

**常见误区**<br>
旧日志、截断输出和执行者的自述只能提供线索，不能代替目标检查。

**DSH** · 辅助 · 构建、验证、视觉检查、评审<br>
下一课 [code-review](review.zh-CN.md#code-review) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 verification-before-completion 的做法。场景为 执行者说静态检查通过，所以构建成功。应实际运行构建后再下结论。 请演示操作步骤和这种预期结果。结论对应的命令、版本、结果及限制。 只在对话中演练，请勿修改文件或联系他人。

</details>

## playwright-cli

[Microsoft ↗](https://github.com/microsoft/playwright-cli/blob/d959ce0253a77c2d3762a7d723991c27b42911b4/skills/playwright-cli/SKILL.md)<br>
通过浏览器自动化操作页面，检查页面状态，使用真实控件并收集截图等证据。

**[改编自上游](https://github.com/microsoft/playwright-cli/blob/d959ce0253a77c2d3762a7d723991c27b42911b4/README.md)**<br>
微软的 TodoMVC 演示先添加买菜和浇花两项任务，勾选完成后保存画面。

**操作步骤**

1. 使用获准的测试页面和干净浏览器环境，打开页面并读取快照，找到实际输入框和控件。
2. 录入任务，根据当前引用逐项勾选，在页面变化后重新检查状态。
3. 核对可见的完成状态和数量，按需保留截图或轨迹，之后关闭测试会话。

**应交付**<br>
可重做的浏览器操作及实际结果，包含控制台错误和未测的屏幕尺寸。

**常见误区**<br>
导航后元素引用可能变化，需要刷新快照。将测试数据和真实账户隔离。

**DSH** · 主技能 · 验证、视觉检查 / 辅助 · 调查、构建、验证、视觉检查、评审<br>
下一课 [qa-only](verify.zh-CN.md#qa-only) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 playwright-cli 的做法。场景为 微软的 TodoMVC 演示先添加买菜和浇花两项任务，勾选完成后保存画面。 请演示操作步骤和这种预期结果。可重做的浏览器操作及实际结果，包含控制台错误和未测的屏幕尺寸。 只在对话中演练，请勿修改文件或联系他人。

</details>

## qa-only

[gstack ↗](https://github.com/garrytan/gstack/blob/d1f628eba4d3cbc6273e24bc1a48464267e89b0d/qa-only/SKILL.md)<br>
以用户身份测试运行中的产品，记录可复现的问题和证据，保持代码不变。

**练习示例**<br>
测试者发现双击保存会生成两行。需求是给负责人一份可复现报告。

**操作步骤**

1. 确定版本、浏览器、测试身份和允许的动作，使用可清理数据，先定义预期行为。
2. 检查正常操作和关键边界，从干净状态复现每个缺陷，记录最短触发步骤。
3. 列出预期、实际、严重程度、证据和遗漏范围。保持产品代码与测试不变。

**应交付**<br>
按优先级整理的问题报告，每项确认的缺陷附环境、步骤和截图或轨迹。

**常见误区**<br>
只报告问题的测试也可能改动服务器数据。避免真实购买、发送消息或不可逆操作。

**DSH** · 主技能 · 验证 / 辅助 · 视觉检查、评审 / 手动选择<br>
下一课 [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 qa-only 的做法。场景为 测试者发现双击保存会生成两行。需求是给负责人一份可复现报告。 请演示操作步骤和这种预期结果。按优先级整理的问题报告，每项确认的缺陷附环境、步骤和截图或轨迹。 只在对话中演练，请勿修改文件或联系他人。

</details>
