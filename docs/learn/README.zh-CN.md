[English](README.md) · [技能课堂](README.zh-CN.md) · [工作流](workflows.zh-CN.md) · [构建器方法](methods.zh-CN.md) · [Swarm Chef](../../README.zh-CN.md)

# 技能课堂 · 45 项工程技能

从要解决的问题开始。为当前交付物选择一个主方法，存在具体风险时再补充辅助方法。同一个人或智能体可以承担多个角色。

## 用五步走通一个功能

假设要恢复一项已归档任务。刷新后它应仍然存在，只出现一次，并保留原日期。可以先按下面的路线练习，再查完整目录。

```mermaid
flowchart LR
  S["范围 · 用户决定"]
  P["方案 · 接口契约"]
  B["构建 · 完整功能"]
  V["验证 · 实际行为"]
  R["评审 · 差异和证据"]
  H["交接或决策"]
  S --> P --> B --> V --> R --> H
  V -.->|检查失败| B
```

| 阶段 | 主要方法 | 给团队带来的价值 |
|---|---|---|
| 范围 | [grill-me](scope.zh-CN.md#grill-me) | 先决定过期提醒的处理方式，减少返工。 |
| 方案 | [architect](design.zh-CN.md#architect) | 明确界面和接口重复请求的唯一状态负责人。 |
| 构建 | [tdd](implement.zh-CN.md#tdd) | 先复现失败，再让恢复测试通过。 |
| 验证 | [playwright-cli](verify.zh-CN.md#playwright-cli) | 实际操作按钮、重试和刷新，核对可见记录数。 |
| 评审 | [code-review-and-quality](review.zh-CN.md#code-review-and-quality) | 评审整体改动，列明剩余阻塞项。 |

[对比五条路线与自定义流程](workflows.zh-CN.md) · [了解 Project Chef 的 22 种方法组合](methods.zh-CN.md)

## 如何使用本指南

在 DSH Web 中打开 **Swarm Chef → 概览 → 技能库**，选择步骤，检查该角色实际预设下的可用技能。执行者有一个主技能槽和最多两个辅助槽。仅限主对话的方法留给负责人。推荐位置表示方法适配程度，手动选择表示 Chef 不会自动推荐此项。实际可用性还取决于本地注册表、权限和当前任务。

五个教学阶段是简化示意。DSH 可增加调查步骤、将行为验证与视觉检查拆分，或采用更短的流程。Project Chef 的方法组合用于 Codex，不能作为 DSH 的注册技能名直接填写。

每课包含简明用途、场景、三步实操、证据、常见误区、关联课程和固定版本的上游原文。**改编自上游** 指依据原文具体示例或说明重新叙述。**练习示例** 由本指南编写。安装前请检查上游许可和宿主要求。

## 按目标浏览

| 主题 | 课数 | 推荐起点 |
|---|---|---|
| [明确范围](scope.zh-CN.md) | 7 | [grill-me](scope.zh-CN.md#grill-me) · [to-spec](scope.zh-CN.md#to-spec) |
| [设计方案](design.zh-CN.md) | 8 | [architect](design.zh-CN.md#architect) · [impeccable](design.zh-CN.md#impeccable) |
| [任务分配与协作](coordinate.zh-CN.md) | 9 | [poteto-mode](coordinate.zh-CN.md#poteto-mode) · [swarm](coordinate.zh-CN.md#swarm) |
| [实现与调试](implement.zh-CN.md) | 4 | [tdd](implement.zh-CN.md#tdd) · [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) |
| [验证产品](verify.zh-CN.md) | 5 | [create-verification-skill](verify.zh-CN.md#create-verification-skill) · [playwright-cli](verify.zh-CN.md#playwright-cli) |
| [评审与发布](review.zh-CN.md) | 6 | [code-review](review.zh-CN.md#code-review) · [interrogate](review.zh-CN.md#interrogate) |
| [复盘与改进](improve.zh-CN.md) | 6 | [correct](improve.zh-CN.md#correct) · [retro](improve.zh-CN.md#retro) |

## 查找技能

**[明确范围](scope.zh-CN.md)**<br>
[grill-with-docs](scope.zh-CN.md#grill-with-docs) · [grill-me](scope.zh-CN.md#grill-me) · [brainstorming](scope.zh-CN.md#brainstorming) · [triage](scope.zh-CN.md#triage) · [to-spec](scope.zh-CN.md#to-spec) · [to-tickets](scope.zh-CN.md#to-tickets) · [setup-matt-pocock-skills](scope.zh-CN.md#setup-matt-pocock-skills)

**[设计方案](design.zh-CN.md)**<br>
[prototype](design.zh-CN.md#prototype) · [impeccable](design.zh-CN.md#impeccable) · [frontend-design](design.zh-CN.md#frontend-design) · [web-design-guidelines](design.zh-CN.md#web-design-guidelines) · [vercel-react-best-practices](design.zh-CN.md#vercel-react-best-practices) · [architect](design.zh-CN.md#architect) · [codebase-design](design.zh-CN.md#codebase-design) · [improve-codebase-architecture](design.zh-CN.md#improve-codebase-architecture)

**[任务分配与协作](coordinate.zh-CN.md)**<br>
[poteto-mode](coordinate.zh-CN.md#poteto-mode) · [subagent-driven-development](coordinate.zh-CN.md#subagent-driven-development) · [implement-spec](coordinate.zh-CN.md#implement-spec) · [dispatching-parallel-agents](coordinate.zh-CN.md#dispatching-parallel-agents) · [using-git-worktrees](coordinate.zh-CN.md#using-git-worktrees) · [swarm](coordinate.zh-CN.md#swarm) · [arena](coordinate.zh-CN.md#arena) · [handoff](coordinate.zh-CN.md#handoff) · [writing-plans](coordinate.zh-CN.md#writing-plans)

**[实现与调试](implement.zh-CN.md)**<br>
[tdd](implement.zh-CN.md#tdd) · [implement](implement.zh-CN.md#implement) · [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) · [systematic-debugging](implement.zh-CN.md#systematic-debugging)

**[验证产品](verify.zh-CN.md)**<br>
[create-verification-skill](verify.zh-CN.md#create-verification-skill) · [maintain-verification-skill](verify.zh-CN.md#maintain-verification-skill) · [verification-before-completion](verify.zh-CN.md#verification-before-completion) · [playwright-cli](verify.zh-CN.md#playwright-cli) · [qa-only](verify.zh-CN.md#qa-only)

**[评审与发布](review.zh-CN.md)**<br>
[code-review](review.zh-CN.md#code-review) · [interrogate](review.zh-CN.md#interrogate) · [review](review.zh-CN.md#review) · [code-review-and-quality](review.zh-CN.md#code-review-and-quality) · [receiving-code-review](review.zh-CN.md#receiving-code-review) · [pr](review.zh-CN.md#pr)

**[复盘与改进](improve.zh-CN.md)**<br>
[correct](improve.zh-CN.md#correct) · [retro](improve.zh-CN.md#retro) · [ce-compound](improve.zh-CN.md#ce-compound) · [skill-creator](improve.zh-CN.md#skill-creator) · [no-prose](improve.zh-CN.md#no-prose) · [unslop](improve.zh-CN.md#unslop)
