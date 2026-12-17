[English](review.md) · [技能课堂](README.zh-CN.md) · [工作流](workflows.zh-CN.md) · [构建器方法](methods.zh-CN.md) · [Swarm Chef](../../README.zh-CN.md)

# 评审与发布

[code-review](review.zh-CN.md#code-review) · [interrogate](review.zh-CN.md#interrogate) · [review](review.zh-CN.md#review) · [code-review-and-quality](review.zh-CN.md#code-review-and-quality) · [receiving-code-review](review.zh-CN.md#receiving-code-review) · [pr](review.zh-CN.md#pr)

## code-review

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/code-review/SKILL.md)<br>
从需求符合性和工程质量两个独立角度审查同一份代码差异，再汇总问题。

**练习示例**<br>
恢复功能遵守全部编码规范却丢失了截止日期。即使规范评审通过，需求评审仍能发现问题。

**操作步骤**

1. 固定比较起点和候选版本，包含新增文件。分别找到原始规格和项目明文规范。
2. 按规格核对承诺和遗漏场景，另行检查规范、重复代码与可维护性。获准时使用独立评审者。
3. 保留两份结果，每条发现注明规则或需求及代码位置，标出主观判断和缺失输入。

**应交付**<br>
两类结果各自的数量和最严重问题，尽可能附可重现示例。

**常见误区**<br>
原版会协调独立评审。缺少需求时应标明缺口，避免从改动反推需求。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [receiving-code-review](review.zh-CN.md#receiving-code-review) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 code-review 的做法。场景为 恢复功能遵守全部编码规范却丢失了截止日期。即使规范评审通过，需求评审仍能发现问题。 请演示操作步骤和这种预期结果。两类结果各自的数量和最严重问题，尽可能附可重现示例。 只在对话中演练，请勿修改文件或联系他人。

</details>

## interrogate

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/interrogate/SKILL.md)<br>
在不同工作区独立挑战变更中的关键假设，通过复现反例确认问题是否成立。

**练习示例**<br>
“重试绝不会重复创建任务”可以用一次延迟成功来挑战。让首次成功在重试已经开始后返回。

**操作步骤**

1. 固定候选版本，写出可以被推翻的承诺，选择取消、重试或过期读取等边界。
2. 用可清理状态准备独立反例，让调查者提交可执行的证据和实际违反的约定。
3. 在候选版本上重放发现，剔除缺少依据的猜想，合并重复项并说明覆盖限制。

**应交付**<br>
每条确认的问题都有最小失败示例，同时列出未能触发问题的尝试。

**常见误区**<br>
原版只报告问题。将调查和修复分开以便保留可复现证据。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 interrogate 的做法。场景为 “重试绝不会重复创建任务”可以用一次延迟成功来挑战。让首次成功在重试已经开始后返回。 请演示操作步骤和这种预期结果。每条确认的问题都有最小失败示例，同时列出未能触发问题的尝试。 只在对话中演练，请勿修改文件或联系他人。

</details>

## review

[gstack ↗](https://github.com/garrytan/gstack/blob/d1f628eba4d3cbc6273e24bc1a48464267e89b0d/review/SKILL.md)<br>
使用 gstack 在合并前检查代码差异，查找自动测试可能遗漏的故障和风险。

**练习示例**<br>
支付正常路径已通过。评审服务器已写入、客户端尚未收到响应就发起重试的情形。

**操作步骤**

1. 选择正确基线，检查完整改动，包括迁移、测试和调用方，并确认可用的 gstack 工具。
2. 沿差异追踪高影响边界情形。每个疑点写明触发条件、受影响用户和出错的状态转换。
3. 验证可执行的案例，区分已确认阻塞项与待查问题，并为风险提出最小回归测试。

**应交付**<br>
合并前报告，列明位置、后果、把握程度和未做的检查。

**常见误区**<br>
评审不代表授权合并。缺少专项工具应明确说明，避免暗示已有额外评审。

**DSH** · 主技能 · 评审 / 手动选择<br>
下一课 [receiving-code-review](review.zh-CN.md#receiving-code-review) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 review 的做法。场景为 支付正常路径已通过。评审服务器已写入、客户端尚未收到响应就发起重试的情形。 请演示操作步骤和这种预期结果。合并前报告，列明位置、后果、把握程度和未做的检查。 只在对话中演练，请勿修改文件或联系他人。

</details>

## code-review-and-quality

[Addy Osmani ↗](https://github.com/addyosmani/agent-skills/blob/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/code-review-and-quality/SKILL.md)<br>
从正确性、简洁性和可维护性等维度审查代码，区分必须解决的问题和可选建议。

**[改编自上游](https://github.com/addyosmani/agent-skills/blob/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/code-review-and-quality/SKILL.md#L51-L63)**<br>
过宽的类型和静默兜底放过异常值。应明确哪个边界拒绝它、调用方应看到什么。

**操作步骤**

1. 阅读需求、改动和周边代码，识别数据边界及受影响用户。
2. 分别检查正确性、简洁性、架构、安全性和性能，优先处理有明确后果的问题。
3. 每条发现注明位置、触发条件、建议修复和验证方法，单独标记可选改进。

**应交付**<br>
一份分级报告，能区分真正的阻塞项与可维护性建议。

**常见误区**<br>
没有明文规范或实际影响的风格偏好，不应与已复现故障同等处理。

**DSH** · 主技能 · 评审 / 辅助 · 评审<br>
下一课 [receiving-code-review](review.zh-CN.md#receiving-code-review) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 code-review-and-quality 的做法。场景为 过宽的类型和静默兜底放过异常值。应明确哪个边界拒绝它、调用方应看到什么。 请演示操作步骤和这种预期结果。一份分级报告，能区分真正的阻塞项与可维护性建议。 只在对话中演练，请勿修改文件或联系他人。

</details>

## receiving-code-review

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/receiving-code-review/SKILL.md)<br>
复述评审意见，对照实际代码核查技术判断，再决定如何处理每一条反馈。

**[改编自上游](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/receiving-code-review/SKILL.md#L188-L198)**<br>
评审建议增强某接口的报表能力。先搜索实际调用方。若无人使用，应先判断这项改动是否必要。

**操作步骤**

1. 通读评审并复述各项关切。修改相互关联的代码前先解决歧义。
2. 对照调用方、测试、支持平台和原始需求核实每项主张，尽可能复现问题。
3. 小步处理有依据的反馈并复测。用证据解释不同意见，准备回复草稿。

**应交付**<br>
逐条注明如何处理、怎样验证，或为何拒绝某项建议。

**常见误区**<br>
盲目采纳可能影响未记录的使用者。删除看似无人使用的代码前要核查外部兼容性。

**DSH** · 辅助 · 调查、构建<br>
下一课 [verification-before-completion](verify.zh-CN.md#verification-before-completion) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 receiving-code-review 的做法。场景为 评审建议增强某接口的报表能力。先搜索实际调用方。若无人使用，应先判断这项改动是否必要。 请演示操作步骤和这种预期结果。逐条注明如何处理、怎样验证，或为何拒绝某项建议。 只在对话中演练，请勿修改文件或联系他人。

</details>

## pr

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/pr/SKILL.md)<br>
围绕一幅简明示意图组织拉取请求，说明行为变化、设计理由与验证结果。

**[改编自上游](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/pr/SKILL.md#L63-L72)**<br>
会话页面接收事件数据并传给工具栏。用一棵小型组件树就能说明数据归属。

**操作步骤**

1. 确认真实基线、关键行为变化和拉取请求的读者。
2. 选择能解释变动的图示。组件树说明归属，时序图解释事件，对比图展示界面差异。
3. 附实际检查和遗漏范围，注明可能影响、可行的回退办法和评审者应先看的位置。

**应交付**<br>
一份包含摘要、证据与合并风险的拉取请求草稿，无需重读原对话。

**常见误区**<br>
截图中应去除凭证和私人测试数据。正式发布需要授权。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [handoff](coordinate.zh-CN.md#handoff) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 pr 的做法。场景为 会话页面接收事件数据并传给工具栏。用一棵小型组件树就能说明数据归属。 请演示操作步骤和这种预期结果。一份包含摘要、证据与合并风险的拉取请求草稿，无需重读原对话。 只在对话中演练，请勿修改文件或联系他人。

</details>
