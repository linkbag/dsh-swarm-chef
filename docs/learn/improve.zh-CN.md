[English](improve.md) · [技能课堂](README.zh-CN.md) · [工作流](workflows.zh-CN.md) · [构建器方法](methods.zh-CN.md) · [Swarm Chef](../../README.zh-CN.md)

# 复盘与改进

[correct](improve.zh-CN.md#correct) · [retro](improve.zh-CN.md#retro) · [ce-compound](improve.zh-CN.md#ce-compound) · [skill-creator](improve.zh-CN.md#skill-creator) · [no-prose](improve.zh-CN.md#no-prose) · [unslop](improve.zh-CN.md#unslop)

## correct

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/correct/SKILL.md)<br>
归纳反复出现的错误，使用结构调整、类型约束或自动化检查防止问题重现。

**练习示例**<br>
多位智能体查询导出任务时都漏传账号 ID。统一查询接口可以显著降低遗漏概率。

**操作步骤**

1. 收集重复失败并找出最小共同错误，改代码前保留一个失败示例。
2. 先从结构上消除错误路径，必要时再用类型约束、带修复提示的静态规则或回归测试。保留需要判断的文字说明。
3. 重放原错误，并在同一边界跑一个有效案例，记录现在由什么机制预防复发。

**应交付**<br>
错误与防护措施的对应表，附错误被拦截且正常用法仍可行的证据。

**常见误区**<br>
一次偶发事件不宜直接变成全局规则。先确认重复模式，再选作用范围最小的持久修复。

**DSH** · 辅助 · 调查、构建 / 手动选择<br>
下一课 [ce-compound](improve.zh-CN.md#ce-compound) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 correct 的做法。场景为 多位智能体查询导出任务时都漏传账号 ID。统一查询接口可以显著降低遗漏概率。 请演示操作步骤和这种预期结果。错误与防护措施的对应表，附错误被拦截且正常用法仍可行的证据。 只在对话中演练，请勿修改文件或联系他人。

</details>

## retro

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/retro/SKILL.md)<br>
复盘一次会话中的延误、返工和人工纠正，提出下一次可验证的流程改进。

**练习示例**<br>
一次会话反复寻找测试入口，耗费许多时间。一个准确的导航提示也许就能让下次少走弯路。

**操作步骤**

1. 阅读会话，区分实施与评审，找出重复纠正、失败命令和不必要的搜索。
2. 将浪费追溯到导航缺失、说明模糊、测试薄弱或工具缺失，检查是否已有解决办法。
3. 提出一项小改进和可衡量的复测任务，将可选文档修改与原补丁分开。

**应交付**<br>
简短记录实际成本、可行改进及下次如何衡量效果。

**常见误区**<br>
不要把每次个人偏好都变成永久项目规则。优先处理反复出现的问题。

**DSH** · 运行后单独复盘使用。 / 手动选择<br>
下一课 [correct](improve.zh-CN.md#correct) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 retro 的做法。场景为 一次会话反复寻找测试入口，耗费许多时间。一个准确的导航提示也许就能让下次少走弯路。 请演示操作步骤和这种预期结果。简短记录实际成本、可行改进及下次如何衡量效果。 只在对话中演练，请勿修改文件或联系他人。

</details>

## ce-compound

[Compound Engineering ↗](https://github.com/EveryInc/compound-engineering-plugin/blob/febc3805e2daaaf00bc994b21528555fbeef3c38/skills/ce-compound/SKILL.md)<br>
将验证过的解决方案沉淀为可持续执行的检查或可检索的项目笔记。

**[改编自上游](https://github.com/EveryInc/compound-engineering-plugin/blob/febc3805e2daaaf00bc994b21528555fbeef3c38/docs/guides/ce-compound.md)**<br>
生成摘要时每一行都单独查询数据库。保留验证过的修复，让后来者能通过“摘要生成缓慢”找到它。

**操作步骤**

1. 等方案验证通过后，记录症状、原因、排除过的解释和用于区分它们的证据。
2. 选择维护成本最低的形式。稳定约束用测试，难以理解的运维决定用短文，常犯错误用专项检查。
3. 加入复现与预防建议。用最初的症状搜索，验证能被找到并检查是否重复。

**应交付**<br>
一项可复用的防护，或一篇附证据和负责人的可检索解决方案。

**常见误区**<br>
避免记录未经验证的修复，也无需把整段对话复制到仓库。

**DSH** · 运行后单独复盘使用。 / 手动选择<br>
下一课 [retro](improve.zh-CN.md#retro) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 ce-compound 的做法。场景为 生成摘要时每一行都单独查询数据库。保留验证过的修复，让后来者能通过“摘要生成缓慢”找到它。 请演示操作步骤和这种预期结果。一项可复用的防护，或一篇附证据和负责人的可检索解决方案。 只在对话中演练，请勿修改文件或联系他人。

</details>

## skill-creator

[Anthropic ↗](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md)<br>
编写技能，设计有代表性的测试提示，与基线结果比较并持续评估改进。

**[改编自上游](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/SKILL.md#L132-L136)**<br>
团队希望统一提交摘要格式。先用一次登录验证改动示范，再用无关改动和不该触发技能的请求测试。

**操作步骤**

1. 定义任务、触发边界、典型输入、输出要求和常见例外，示例先脱敏。
2. 写出最短实用流程并准备真实评测问题。获准后用相同案例比较有无该技能的结果。
3. 按同一标准评分，检查误触发，分析失败后修订，最后用未出现过的新问题试验。

**应交付**<br>
可复用技能、对照案例，以及哪些行为改进或退化的说明。

**常见误区**<br>
这里介绍的是 Anthropic 的技能编写流程。Codex 有自己的创建工具和元数据约定，打包前先核对宿主要求。

**DSH** · 主技能 · 构建 / 辅助 · 规划、验证 / 手动选择<br>
下一课 [verification-before-completion](verify.zh-CN.md#verification-before-completion) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 skill-creator 的做法。场景为 团队希望统一提交摘要格式。先用一次登录验证改动示范，再用无关改动和不该触发技能的请求测试。 请演示操作步骤和这种预期结果。可复用技能、对照案例，以及哪些行为改进或退化的说明。 只在对话中演练，请勿修改文件或联系他人。

</details>

## no-prose

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/no-prose/SKILL.md)<br>
检查智能体指令，将可执行的规则转为自动检查，减少冗余说明。

**练习示例**<br>
项目多处写着“禁止导入界面内部模块”。依赖检查可以直接拦下违规导入。

**操作步骤**

1. 盘点说明，区分可执行、过时、重复和依赖判断的规则。保留权限与安全边界。
2. 把适合的约束移到代码、类型、静态规则或测试中，确认违规案例失败且合法案例通过。
3. 对可选说明先设定指标，再用等价任务比较有无该段落的表现，评分者无需知道版本。

**应交付**<br>
规则与检查的映射表，以及支持保留或缩减可选说明的实测依据。

**常见误区**<br>
不可为了实验移除安全或权限约束。丢失关键上下文后，提示词虽短也可能表现更差。

**DSH** · 主技能 · 评审 / 辅助 · 调查 / 手动选择<br>
下一课 [correct](improve.zh-CN.md#correct) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 no-prose 的做法。场景为 项目多处写着“禁止导入界面内部模块”。依赖检查可以直接拦下违规导入。 请演示操作步骤和这种预期结果。规则与检查的映射表，以及支持保留或缩减可选说明的实测依据。 只在对话中演练，请勿修改文件或联系他人。

</details>

## unslop

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/unslop/SKILL.md)<br>
删改重复和模板化的文字，保留原本的意图、语气和事实。

**练习示例**<br>
先确认实际行为，再将“全面升级，带来丝滑归档体验”改为“恢复后，任务会回到原列表”。

**操作步骤**

1. 确认读者、目的、已验证事实、不确定之处和语气，标记夸大承诺、重复句式及空泛描述。
2. 用具体动作和结果重写，保留产品名称、代码、示例命令、适用范围和限制。
3. 将新文案与原始事实逐条比较，通读并用证据核对所有主张。

**应交付**<br>
一份更简明且保留原意、限定条件和目标语气的修订稿。

**常见误区**<br>
编辑发布说明不能把模拟测试改写成真实测试，也不能悄悄删去限制。

**DSH** · 主技能 · 构建 / 辅助 · 构建、评审<br>
下一课 [pr](review.zh-CN.md#pr) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 unslop 的做法。场景为 先确认实际行为，再将“全面升级，带来丝滑归档体验”改为“恢复后，任务会回到原列表”。 请演示操作步骤和这种预期结果。一份更简明且保留原意、限定条件和目标语气的修订稿。 只在对话中演练，请勿修改文件或联系他人。

</details>
