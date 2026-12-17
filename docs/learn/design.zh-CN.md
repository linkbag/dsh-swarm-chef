[English](design.md) · [技能课堂](README.zh-CN.md) · [工作流](workflows.zh-CN.md) · [构建器方法](methods.zh-CN.md) · [Swarm Chef](../../README.zh-CN.md)

# 设计方案

[prototype](design.zh-CN.md#prototype) · [impeccable](design.zh-CN.md#impeccable) · [frontend-design](design.zh-CN.md#frontend-design) · [web-design-guidelines](design.zh-CN.md#web-design-guidelines) · [vercel-react-best-practices](design.zh-CN.md#vercel-react-best-practices) · [architect](design.zh-CN.md#architect) · [codebase-design](design.zh-CN.md#codebase-design) · [improve-codebase-architecture](design.zh-CN.md#improve-codebase-architecture)

## prototype

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/prototype/SKILL.md)<br>
为某个不确定的交互或技术选择快速制作可丢弃的原型，用实际效果比较方案。

**练习示例**<br>
撤销后焦点回到原行还是恢复的任务？一个两行的可点击原型就能帮助决定，无需数据库。

**操作步骤**

1. 把一个疑问写成可比较的选择。状态逻辑用小型模拟器，交互问题用可视化对比。
2. 两种方案使用同样的数据，实际走一遍可能使你放弃其中一个的情形。
3. 记录差异和选择，在正式实现前移除试验用的捷径。

**应交付**<br>
一个最小演示和一条能改变实际设计的结论。

**常见误区**<br>
看起来成熟的模拟界面仍需另行验证持久化、无障碍和错误恢复。

**DSH** · 主技能 · 构建 / 辅助 · 规划、构建<br>
下一课 [architect](design.zh-CN.md#architect) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 prototype 的做法。场景为 撤销后焦点回到原行还是恢复的任务？一个两行的可点击原型就能帮助决定，无需数据库。 请演示操作步骤和这种预期结果。一个最小演示和一条能改变实际设计的结论。 只在对话中演练，请勿修改文件或联系他人。

</details>

## impeccable

[Impeccable ↗](https://github.com/pbakaus/impeccable/blob/c4e8ace6101d33025a047676096752e8d470cc74/.dsh/skills/impeccable/SKILL.md)<br>
梳理产品背景和视觉规范，规划界面层次，打磨交互状态并检查设计一致性。

**[改编自上游](https://github.com/pbakaus/impeccable/blob/c4e8ace6101d33025a047676096752e8d470cc74/README.md)**<br>
上游的 Neo Mirai 会议网站案例展示了先明确视觉方向，再做细节打磨的过程。

**操作步骤**

1. 收集受众、品牌约束、已有组件和用户任务，修改前明确设计背景。
2. 按问题选择方法。用 critique 找层级问题，用 audit 检查实现，用 polish 做细节打磨。
3. 先改最影响任务的一点，用真实内容在宽屏和窄屏比较同一个操作。

**应交付**<br>
改动前后对照，并说明哪项任务变得更容易。

**常见误区**<br>
视觉评议无法证明表单可用，之后还要实际提交一次。

**DSH** · 主技能 · 视觉检查、构建 / 辅助 · 规划、构建、视觉检查、评审<br>
下一课 [web-design-guidelines](design.zh-CN.md#web-design-guidelines) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 impeccable 的做法。场景为 上游的 Neo Mirai 会议网站案例展示了先明确视觉方向，再做细节打磨的过程。 请演示操作步骤和这种预期结果。改动前后对照，并说明哪项任务变得更容易。 只在对话中演练，请勿修改文件或联系他人。

</details>

## frontend-design

[Anthropic ↗](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design/SKILL.md)<br>
确定清晰的视觉方向，通过排版、布局、配色与动效实现有辨识度的前端界面。

**练习示例**<br>
设计校园导航图，让访客一点就能出发。首屏要突出路线和下一个转弯。

**操作步骤**

1. 明确主题、受众和首要动作，围绕这些事实选择具体的视觉概念。
2. 一起确定字体、构图和色彩层级，用真实地名做出可用的导航状态。
3. 用长地名、低对比环境和窄屏试用，首要操作仍然清楚才保留方案。

**应交付**<br>
一个风格明确且第一步操作一目了然的可用界面。

**常见误区**<br>
装饰可能遮挡路线。在已有产品中须遵守组件和无障碍约束。

**DSH** · 主技能 · 构建 / 辅助 · 规划、构建、视觉检查<br>
下一课 [impeccable](design.zh-CN.md#impeccable) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 frontend-design 的做法。场景为 设计校园导航图，让访客一点就能出发。首屏要突出路线和下一个转弯。 请演示操作步骤和这种预期结果。一个风格明确且第一步操作一目了然的可用界面。 只在对话中演练，请勿修改文件或联系他人。

</details>

## web-design-guidelines

[Vercel ↗](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines/SKILL.md)<br>
按 Vercel 网页界面指南检查指定文件，指出可访问性、键盘操作、布局等问题。

**练习示例**<br>
审核侧栏用鼠标操作正常，但键盘聚焦批准按钮时看不到焦点。

**操作步骤**

1. 指定要检查的界面文件，获取技能指向的最新 Web 界面指南。无法读取时如实记录。
2. 依据适用规则检查标签、焦点、交互状态和布局。每条问题标出元素和对应规则。
3. 给出文件、行号和最小修正。修改后用浏览器验证受影响的键盘路径。

**应交付**<br>
一份定位到具体控件的问题清单和可重复的键盘检查。

**常见误区**<br>
静态检查无法证明运行时的焦点顺序和可见性，也不能据此声称完全符合无障碍标准。

**DSH** · 主技能 · 视觉检查 / 辅助 · 构建、验证、视觉检查、评审<br>
下一课 [playwright-cli](verify.zh-CN.md#playwright-cli) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 web-design-guidelines 的做法。场景为 审核侧栏用鼠标操作正常，但键盘聚焦批准按钮时看不到焦点。 请演示操作步骤和这种预期结果。一份定位到具体控件的问题清单和可重复的键盘检查。 只在对话中演练，请勿修改文件或联系他人。

</details>

## vercel-react-best-practices

[Vercel ↗](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices/SKILL.md)<br>
针对 React 和 Next.js 应用检查数据请求、打包体积和渲染性能，优先处理影响大的瓶颈。

**[改编自上游](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices/SKILL.md#L41-L44)**<br>
页面串行请求两组互不依赖的数据。上游的并发请求规则建议同时启动两次请求。

**操作步骤**

1. 为实际 React 或 Next.js 交互记录网络瀑布图、包体积或渲染轨迹。
2. 选择影响最大的适用规则，改动并发方式前先确认输入之间没有依赖。
3. 只改一处，在相同条件下复测，核对错误状态、数据顺序和渲染内容。

**应交付**<br>
可比较的轨迹和正确性检查，说明同时请求是否有益。

**常见误区**<br>
依赖前一个结果的请求必须保持顺序。符合某条规则本身不代表已经提速。

**DSH** · 辅助 · 规划、调查、构建、评审<br>
下一课 [verification-before-completion](verify.zh-CN.md#verification-before-completion) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 vercel-react-best-practices 的做法。场景为 页面串行请求两组互不依赖的数据。上游的并发请求规则建议同时启动两次请求。 请演示操作步骤和这种预期结果。可比较的轨迹和正确性检查，说明同时请求是否有益。 只在对话中演练，请勿修改文件或联系他人。

</details>

## architect

[Lauren Tan · pstack ↗](https://github.com/cursor/plugins/blob/21fd23b108e61ccfbc99f48a07a3168dbec8e052/pstack/skills/architect/SKILL.md)<br>
追踪涉及的系统，比较两种接口与职责分配方案，说明取舍和迁移步骤。

**练习示例**<br>
恢复状态应放在归档页面，还是由页面和快捷键共用的服务统一管理？

**操作步骤**

1. 沿界面、持久化和重试路径找出所有读写点，明确必须保持的共同约束。
2. 画出两套类型、模块边界和签名，分别推演重复请求与保存失败。
3. 选择状态归属明确、调用方负担更小的设计。实现时发现缺口就回看草图。

**应交付**<br>
一份类似 restore(id) 的契约，明确重复行为、状态归属和选型理由。

**常见误区**<br>
只画模块图却不写失败行为，会把最难的设计决定留给开发者。

**DSH** · 主技能 · 规划 / 辅助 · 调查<br>
下一课 [codebase-design](design.zh-CN.md#codebase-design) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 architect 的做法。场景为 恢复状态应放在归档页面，还是由页面和快捷键共用的服务统一管理？ 请演示操作步骤和这种预期结果。一份类似 restore(id) 的契约，明确重复行为、状态归属和选型理由。 只在对话中演练，请勿修改文件或联系他人。

</details>

## codebase-design

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/codebase-design/SKILL.md)<br>
用简洁的模块接口封装复杂行为，明确调用方和职责，并通过公开接口验证结果。

**[改编自上游](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/codebase-design/SKILL.md)**<br>
设想删除一个模块。如果多个调用方都得重新编写校验和重试逻辑，说明这个接口确实封装了复杂性。

**操作步骤**

1. 选择调用方需要知道太多细节的边界，列出每次都得重复的决定。
2. 用删除测试评估价值，把重复规则放进一个以行为命名的小接口。
3. 通过该接口验证成功和失败，检查内部调整是否迫使调用方或测试一起改变。

**应交付**<br>
更简洁的调用示例和内部重写后仍成立的公开契约测试。

**常见误区**<br>
原样转发全部参数、没有封装任何决策的包装层可能反而扩大接口。

**DSH** · 主技能 · 规划 / 辅助 · 规划、调查、构建、评审<br>
下一课 [tdd](implement.zh-CN.md#tdd) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 codebase-design 的做法。场景为 设想删除一个模块。如果多个调用方都得重新编写校验和重试逻辑，说明这个接口确实封装了复杂性。 请演示操作步骤和这种预期结果。更简洁的调用示例和内部重写后仍成立的公开契约测试。 只在对话中演练，请勿修改文件或联系他人。

</details>

## improve-codebase-architecture

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/improve-codebase-architecture/SKILL.md)<br>
定位暴露过多内部细节的模块，用可视化报告展示问题，并提出简化架构的方案。

**练习示例**<br>
三个页面分别实现定价规则。可以对比抽取定价模块与只共享数据加载器的不同效果。

**操作步骤**

1. 追踪常见改动，检查规则如何散落到调用方，记录具体文件和依赖。
2. 用图示对比候选边界，列出现有痛点、拟议接口、收益和迁移风险。
3. 请负责人选择值得深挖的候选项，修改正式代码前讨论其取舍。

**应交付**<br>
一份有优先次序的架构报告和一个待深入设计的方向。

**常见误区**<br>
候选清单是供选择的方案。只要求分析时不应直接重写。

**DSH** · 主技能 · 调查、规划 / 辅助 · 规划<br>
下一课 [architect](design.zh-CN.md#architect) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 improve-codebase-architecture 的做法。场景为 三个页面分别实现定价规则。可以对比抽取定价模块与只共享数据加载器的不同效果。 请演示操作步骤和这种预期结果。一份有优先次序的架构报告和一个待深入设计的方向。 只在对话中演练，请勿修改文件或联系他人。

</details>
