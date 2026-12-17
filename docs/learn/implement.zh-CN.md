[English](implement.md) · [技能课堂](README.zh-CN.md) · [工作流](workflows.zh-CN.md) · [构建器方法](methods.zh-CN.md) · [Swarm Chef](../../README.zh-CN.md)

# 实现与调试

[tdd](implement.zh-CN.md#tdd) · [implement](implement.zh-CN.md#implement) · [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) · [systematic-debugging](implement.zh-CN.md#systematic-debugging)

## tdd

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/tdd/SKILL.md)<br>
采用测试驱动开发。先明确一项公开行为，写出失败的测试，再做最小实现让测试通过，最后重构。

**[改编自上游](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/tdd/tests.md)**<br>
上游结账示例把商品加入购物车，通过公开结账函数提交付款，再检查订单是否确认。

**操作步骤**

1. 选择一个外部可见行为和真实调用方能使用的接口。用独立已知的结果写最小测试。
2. 运行并确认是目标原因导致失败，只实现该场景所需的代码，再跑同一测试。
3. 通过后简化代码并跑相关测试，再处理下一个行为，例如付款被拒。

**应交付**<br>
每项行为从失败到通过的记录，以及内部重构后仍适用的测试。

**常见误区**<br>
照抄实现中的计算公式来生成期望值，可能让相同错误同时出现在实现和测试中。

**DSH** · 主技能 · 构建 / 辅助 · 规划、构建<br>
下一课 [verification-before-completion](verify.zh-CN.md#verification-before-completion) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 tdd 的做法。场景为 上游结账示例把商品加入购物车，通过公开结账函数提交付款，再检查订单是否确认。 请演示操作步骤和这种预期结果。每项行为从失败到通过的记录，以及内部重构后仍适用的测试。 只在对话中演练，请勿修改文件或联系他人。

</details>

## implement

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/implement/SKILL.md)<br>
读取工单或规格，在适合时先写测试，完成实现、验证和后续评审。

**练习示例**<br>
任务要求 CSV 导出正确处理引号内的逗号。只实现该行为，暂不增加导出格式。

**操作步骤**

1. 核对任务单、上级规格和已约定的接口，复述验收示例并检查基线。
2. 在该边界先写测试，过程中反复运行相关文件测试和类型检查。
3. 运行更全面的测试，检查差异并准备评审。提交代码及更新任务系统都需相应授权。

**应交付**<br>
任务到测试的对应关系、代码差异和实际测试结果，注明跳过的环境。

**常见误区**<br>
上游方法包含提交和后续评审。在 DSH 中由主智能体协调流程，可给构建者分配 TDD。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [code-review](review.zh-CN.md#code-review) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 implement 的做法。场景为 任务要求 CSV 导出正确处理引号内的逗号。只实现该行为，暂不增加导出格式。 请演示操作步骤和这种预期结果。任务到测试的对应关系、代码差异和实际测试结果，注明跳过的环境。 只在对话中演练，请勿修改文件或联系他人。

</details>

## diagnosing-bugs

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/diagnosing-bugs/SKILL.md)<br>
建立稳定复现缺陷的最小示例，借助日志或测量逐一检验假设，定位根因。

**练习示例**<br>
超时后又收到成功响应，导致生成两个导出任务。可重放脱敏后的事件序列，免去等待真实超时。

**操作步骤**

1. 捕获能触发故障的最小输入和准确顺序，在简化复现前统计发生频率。
2. 按可能性排列原因，在模块边界加临时观察点，每次只改变一个条件来排除假设。
3. 定位第一个错误状态，修复根因并重放同一序列。保留回归测试并清除临时日志。

**应交付**<br>
可重复的失败序列、支持根因的证据和修复后同一序列的结果。

**常见误区**<br>
偶然一次重试成功证据不足。间歇故障应记录尝试次数。

**DSH** · 主技能 · 调查、规划 / 辅助 · 构建、验证<br>
下一课 [tdd](implement.zh-CN.md#tdd) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 diagnosing-bugs 的做法。场景为 超时后又收到成功响应，导致生成两个导出任务。可重放脱敏后的事件序列，免去等待真实超时。 请演示操作步骤和这种预期结果。可重复的失败序列、支持根因的证据和修复后同一序列的结果。 只在对话中演练，请勿修改文件或联系他人。

</details>

## systematic-debugging

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/systematic-debugging/SKILL.md)<br>
沿调用路径追查错误源头，比较正常和异常情况，通过实验检验原因后再修复。

**[改编自上游](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/systematic-debugging/SKILL.md#L85-L107)**<br>
签名身份在持续集成工作流里可用，到签名工具运行时却可能丢失。逐层检查是否存在，避免打印凭证。

**操作步骤**

1. 重现故障，从工作流、构建进程到最终失败的操作逐层取证。
2. 比较正常与失败情形，从第一个差异向前追踪原因，提出可以被推翻的解释。
3. 每次用一项改动验证解释。失败则回看证据，修复后验证两条路径。

**应交付**<br>
一份逐层追踪记录，准确指出有效输入在哪里变成无效。

**常见误区**<br>
不要同时改动多个层次。连续修复失败时应重新检查设计假设。

**DSH** · 主技能 · 调查、规划 / 辅助 · 构建、验证<br>
下一课 [tdd](implement.zh-CN.md#tdd) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 systematic-debugging 的做法。场景为 签名身份在持续集成工作流里可用，到签名工具运行时却可能丢失。逐层检查是否存在，避免打印凭证。 请演示操作步骤和这种预期结果。一份逐层追踪记录，准确指出有效输入在哪里变成无效。 只在对话中演练，请勿修改文件或联系他人。

</details>
