[English](scope.md) · [技能课堂](README.zh-CN.md) · [工作流](workflows.zh-CN.md) · [构建器方法](methods.zh-CN.md) · [Swarm Chef](../../README.zh-CN.md)

# 明确范围

[grill-with-docs](scope.zh-CN.md#grill-with-docs) · [grill-me](scope.zh-CN.md#grill-me) · [brainstorming](scope.zh-CN.md#brainstorming) · [triage](scope.zh-CN.md#triage) · [to-spec](scope.zh-CN.md#to-spec) · [to-tickets](scope.zh-CN.md#to-tickets) · [setup-matt-pocock-skills](scope.zh-CN.md#setup-matt-pocock-skills)

## grill-with-docs

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/grill-with-docs/SKILL.md)<br>
分轮梳理尚未解决的问题并给出建议。先从代码库确认事实，再记录双方认可的术语和架构决策。

**[改编自上游](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/domain-modeling/SKILL.md)**<br>
“账号”可能指付款客户，也可能指登录用户。设计删除功能前先区分两者。

**操作步骤**

1. 找出一个有歧义的术语、可能的含义和两处实际用法。先查已有术语表。
2. 请负责人选择准确含义，用删除等具体生命周期事件核对答案。
3. 借助 domain-modeling 记录术语和例子。只有长期影响架构的取舍才需要单独的决策记录。

**应交付**<br>
一条含反例的术语定义，以及说明共用账单如何处理的决策。

**常见误区**<br>
上游入口依赖 grilling 和 domain-modeling。写入项目文档前先确认权限。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [to-spec](scope.zh-CN.md#to-spec) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 grill-with-docs 的做法。场景为 “账号”可能指付款客户，也可能指登录用户。设计删除功能前先区分两者。 请演示操作步骤和这种预期结果。一条含反例的术语定义，以及说明共用账单如何处理的决策。 只在对话中演练，请勿修改文件或联系他人。

</details>

## grill-me

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/productivity/grill-me/SKILL.md) · [补充原文](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/productivity/grilling/SKILL.md)<br>
通过追问检验方案。每轮只讨论前提已明确的问题，再根据回答决定下一轮要问什么。

**练习示例**<br>
用户希望恢复归档任务。先问是否保留原截止日，确认后才需要讨论已经过期的提醒。

**操作步骤**

1. 阅读需求和代码，列出会影响实现的决定，删掉仓库能直接回答的问题。
2. 只问前提已确定的问题，给出建议和代价，等待负责人回答。
3. 根据答案更新待定问题，动工前复述一个验收场景和一个排除项。

**应交付**<br>
一份明确恢复后如何处理提醒的决定清单，覆盖日期已过期的情况。

**常见误区**<br>
上游 grilling 可以把独立问题放在同一轮。Project Chef 通常逐题询问。建议不代表用户已同意。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [to-spec](scope.zh-CN.md#to-spec) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 grill-me 的做法。场景为 用户希望恢复归档任务。先问是否保留原截止日，确认后才需要讨论已经过期的提醒。 请演示操作步骤和这种预期结果。一份明确恢复后如何处理提醒的决定清单，覆盖日期已过期的情况。 只在对话中演练，请勿修改文件或联系他人。

</details>

## brainstorming

[Superpowers ↗](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/brainstorming/SKILL.md)<br>
探索真实需求，对比不同方案，请你先选定方向再开始实现。

**[改编自上游](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/brainstorming/SKILL.md#L17-L28)**<br>
若要求只是把图标改为矢车菊蓝，可以直接执行。若目标是让工具栏更容易被发现，就值得探索设计。

**操作步骤**

1. 查看现有界面，找出需求留下的关键决定，让讨论深度与改动规模匹配。
2. 询问最重要的结果，用同一组约束比较少数真正不同的方案。
3. 复述选定方案、一个用户流程和一种失败状态，在实施前确认重要取舍。

**应交付**<br>
一份包含选择理由以及放弃最接近备选方案原因的设计简报。

**常见误区**<br>
明确的小改动无需冗长访谈。仅凭模糊的视觉偏好也无法决定重要交互。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [prototype](design.zh-CN.md#prototype) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 brainstorming 的做法。场景为 若要求只是把图标改为矢车菊蓝，可以直接执行。若目标是让工具栏更容易被发现，就值得探索设计。 请演示操作步骤和这种预期结果。一份包含选择理由以及放弃最接近备选方案原因的设计简报。 只在对话中演练，请勿修改文件或联系他人。

</details>

## triage

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/triage/SKILL.md)<br>
对问题报告分类，尽可能复现问题，指出缺少的信息，并给出处理优先级。

**练习示例**<br>
“导出失败”缺少文件类型和复现条件。附有最小 CSV、浏览器版本和预期行数的报告才可能交给智能体。

**操作步骤**

1. 阅读问题、关联改动和项目的跟踪状态，检查是否已有负责人或重复报告。
2. 尝试最小且安全的复现，记录输入、预期、实际和缺失信息。
3. 提出下一状态。范围明确时写执行简报，仍涉及产品决策时交给负责人。

**应交付**<br>
有依据的状态、下一位负责人，以及复现步骤或精确的补充信息请求。

**常见误区**<br>
修改标签和发布回复会影响其他人。获得授权后再提交。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 triage 的做法。场景为 “导出失败”缺少文件类型和复现条件。附有最小 CSV、浏览器版本和预期行数的报告才可能交给智能体。 请演示操作步骤和这种预期结果。有依据的状态、下一位负责人，以及复现步骤或精确的补充信息请求。 只在对话中演练，请勿修改文件或联系他人。

</details>

## to-spec

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/to-spec/SKILL.md)<br>
将已达成共识的讨论整理成产品规格，列出用户故事、决策、测试要求和范围边界。

**[改编自上游](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/to-spec/SKILL.md#L37-L39)**<br>
手机银行用户想根据账户余额决定支出。把这个动机写成有成功与失败条件的用户故事。

**操作步骤**

1. 收集已确定的决定和用户动机，把仍待决定的问题退回访谈。
2. 写用户故事和可测试的边界，区分必须遵守的接口约定和可调整的实现选择。
3. 补上测试、排除项和外部依赖。逐条核对故事对应的可观察结果，提交前请人审阅。

**应交付**<br>
一份其他开发者无需重读原对话就能验证的规格。

**常见误区**<br>
显示哪些账户是产品问题。不要把未经确认的猜测写进验收测试。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [to-tickets](scope.zh-CN.md#to-tickets) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 to-spec 的做法。场景为 手机银行用户想根据账户余额决定支出。把这个动机写成有成功与失败条件的用户故事。 请演示操作步骤和这种预期结果。一份其他开发者无需重读原对话就能验证的规格。 只在对话中演练，请勿修改文件或联系他人。

</details>

## to-tickets

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/to-tickets/SKILL.md)<br>
将规格拆成可独立演示的工单，明确依赖关系和验收条件。

**[改编自上游](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/to-tickets/SKILL.md)**<br>
跨多个包重命名一列时，先兼容新旧名称，分批迁移调用方，最后移除旧名称。

**操作步骤**

1. 从确认过的规格出发。普通功能按每张任务单都能展示的用户结果切分。
2. 大规模迁移先画依赖关系，各批次迁移期间保持新旧接口都能用。
3. 每张任务单写明检查和阻塞条件，与负责人过一遍依赖图，只发布已授权的任务单。

**应交付**<br>
一张依赖图，移除旧接口的任务必须等全部迁移批次和兼容性检查完成。

**常见误区**<br>
常规功能若机械拆成数据库、接口和界面三张单，可能没有一张能独立演示。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [writing-plans](coordinate.zh-CN.md#writing-plans) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 to-tickets 的做法。场景为 跨多个包重命名一列时，先兼容新旧名称，分批迁移调用方，最后移除旧名称。 请演示操作步骤和这种预期结果。一张依赖图，移除旧接口的任务必须等全部迁移批次和兼容性检查完成。 只在对话中演练，请勿修改文件或联系他人。

</details>

## setup-matt-pocock-skills

[Matt Pocock ↗](https://github.com/mattpocock/skills/blob/61703f8f71d668e40369940cc95e0d758d02e67b/skills/engineering/setup-matt-pocock-skills/SKILL.md)<br>
配置项目的工单系统、标签、术语表和决策记录规范，便于其他技能协同使用。

**练习示例**<br>
团队已有“待补充”和“可交给智能体”标签。把它们对应到上游的待补信息与可执行两种角色。

**操作步骤**

1. 确认实际使用的任务系统、模板、现有标签、术语表和决策记录位置。
2. 为待分诊、待补信息、智能体执行、人工决定和不处理五种状态提出映射，确认团队用语。
3. 获准后将约定保存到项目指定位置。用现有问题试读映射，无需修改其状态。

**应交付**<br>
一份说明分诊和任务拆分时应从哪里读取、写入什么内容的项目约定。

**常见误区**<br>
避免创建两套并存的标签体系，也无需在配置时装入所有技能。

**DSH** · 仅限主对话，由负责人协调。<br>
下一课 [triage](scope.zh-CN.md#triage) · [返回目录](README.zh-CN.md)

<details>
<summary>练习提示词</summary>

> 请用假设案例讲解 setup-matt-pocock-skills 的做法。场景为 团队已有“待补充”和“可交给智能体”标签。把它们对应到上游的待补信息与可执行两种角色。 请演示操作步骤和这种预期结果。一份说明分诊和任务拆分时应从哪里读取、写入什么内容的项目约定。 只在对话中演练，请勿修改文件或联系他人。

</details>
