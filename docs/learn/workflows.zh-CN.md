[English](workflows.md) · [技能课堂](README.zh-CN.md) · [工作流](workflows.zh-CN.md) · [构建器方法](methods.zh-CN.md) · [Swarm Chef](../../README.zh-CN.md)

# 五种项目组织方式

以下为教学示例，按目标选择路线。加号前是主方法，后面是辅助方法。点击方法名查看步骤和上游关联技能。在 DSH 中选择符合条件的已安装技能，或保留内置说明。

## 默认顺序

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

## 自定义示例 · 恢复归档项

```mermaid
flowchart TD
  S["确认兼容要求"]
  A["梳理已有读取路径"]
  B["实现恢复功能"]
  C["核对旧数据"]
  D["键盘操作与刷新"]
  E["评审回退风险"]
  H["负责人决定"]
  S --> A --> B
  B --> C --> E
  B --> D --> E
  E --> H
  E -.->|修复后复测| B
```

一位写入者完成实现后，两项独立检查可在同一候选版本上分别使用独立数据。主智能体汇总结果。若检查失败，修复最早受影响的步骤并对新文件重做检查。超时不会自动批准。

**可在主对话中尝试**

> 给归档列表增加恢复操作，保留旧存储格式。先和我确认过期提醒的处理方式。让构建者先写一个会失败的重试测试，之后分别检查旧数据和键盘操作。给出两项结果及回退风险，发布前停下。

## 新应用 · 重启后仍可使用的本地任务清单

| 阶段和角色 | 默认方法 | 目标或证据 | 自定义变化 |
|---|---|---|---|
| 范围 · 负责人 | [grill-me](methods.zh-CN.md#method-1) | 明确关闭后应保留哪些数据，以及清单是否仅存本机。 | [prototype](methods.zh-CN.md#method-3) · 仅用键盘试用两种输入布局，记录哪种更容易添加第二项。 |
| 方案 · 架构师 | [vertical-slice+prototype](methods.zh-CN.md#method-4) | 添加后重开的流程图，注明存储位置和保存失败时的行为。 | — |
| 构建 · 开发者 | [tdd+clean-launch](methods.zh-CN.md#method-10) | 一条启动命令、重启后仍存在的一条任务，以及一项存储自动化检查。 | — |
| 验证 · 测试者 | [user-journey+restart](methods.zh-CN.md#method-15) | 首次启动记录，展示保存项目、重启后找回同一项目，以及输入空标题的结果。 | — |
| 评审 · 评审者 | [spec+standards](methods.zh-CN.md#method-20) | 分别列出首版需求与工程质量问题，标出启动说明遗漏的准备步骤。 | [spec+accessibility](methods.zh-CN.md#method-22) · 全程不用鼠标完成创建与重开，包括无效提交后的可见焦点。 |

**优先支持键盘的版本**<br>
用户主要依靠键盘。先用原型比较输入框位置，最后复查焦点和错误提示。

## 新功能 · 归档任务只恢复一次

| 阶段和角色 | 默认方法 | 目标或证据 | 自定义变化 |
|---|---|---|---|
| 范围 · 负责人 | [grill-me](methods.zh-CN.md#method-1) | 确认是否恢复截止日期，以及过期提醒能否再次发送。 | — |
| 方案 · 架构师 | [trace-callers+compatibility](methods.zh-CN.md#method-5) | 从归档按钮到存储记录的路径，标明由哪个组件防止重复恢复。 | [map-callers+characterize](methods.zh-CN.md#method-8) · 旧版归档样本、所有读取该样本的调用方和修改前各自的行为。 |
| 构建 · 开发者 | [tdd+vertical-slice](methods.zh-CN.md#method-11) | 一个重复点击测试从失败到通过的结果，以及连接按钮和存储的最小改动。 | — |
| 验证 · 测试者 | [integration+regression](methods.zh-CN.md#method-16) | 连续点击两次并刷新后，活动项只有一条、日期保留，其他归档行未变。 | — |
| 评审 · 评审者 | [spec+standards](methods.zh-CN.md#method-20) | 分别检查截止日期要求，以及实现是否复用了原有归档组件。 | [compatibility+rollback](methods.zh-CN.md#method-21) · 证明旧版读取器能打开刚恢复的记录，或明确警告回退需要数据迁移。 |

**兼容存量客户的版本**<br>
已有历史归档。先记录现有读取行为，最后确认旧版能否在回退后读取新版恢复的数据。

## 修复 · 阻止不同账号的导出任务互相混用

| 阶段和角色 | 默认方法 | 目标或证据 | 自定义变化 |
|---|---|---|---|
| 范围 · 负责人 | [grill-me](methods.zh-CN.md#method-1) | 确认请求编号仅在同一账号内唯一，其他账号可以复用。 | [requirements-review](methods.zh-CN.md#method-2) · 有文档依据的账号边界和一处必须保持行为不变的实际调用方。 |
| 方案 · 架构师 | [diagnosing-bugs+reproduce](methods.zh-CN.md#method-6) | 两次请求仅账号不同，记录首次返回其他账号任务编号的位置。 | — |
| 构建 · 开发者 | [tdd+minimal-fix](methods.zh-CN.md#method-12) | 回归测试证明跨账号的任务编号不同，同账号重试时复用原编号。 | — |
| 验证 · 测试者 | [replay+counterexample](methods.zh-CN.md#method-17) | 延迟成功后再重试，两位客户仍然总共只有两个任务。 | — |
| 评审 · 评审者 | [spec+standards](methods.zh-CN.md#method-20) | 核对隔离规则，列出同样使用请求编号查询的其他位置。 | [compatibility+rollback](methods.zh-CN.md#method-21) · 旧版已保存任务的兼容性测试，包括重启后的重试。 |

**保留已有任务的可用性**<br>
已有书面重试契约。先检查规格，发布修复前再复查旧任务格式。

## 优化 · 优化一万行数据的搜索

| 阶段和角色 | 默认方法 | 目标或证据 | 自定义变化 |
|---|---|---|---|
| 范围 · 负责人 | [grill-me](methods.zh-CN.md#method-1) | 约定目标，例如在指定数据上将 p95 耗时降低 20% 且排序不变。这里的数字是目标，尚需实测。 | [requirements-review](methods.zh-CN.md#method-2) · 测量前确认项目的耗时预算、排序保证和刷新要求。 |
| 方案 · 架构师 | [baseline+profile](methods.zh-CN.md#method-7) | 可复现的一万行负载，以及定位主要开销的性能轨迹。 | — |
| 构建 · 开发者 | [one-variable](methods.zh-CN.md#method-13) | 只比较一处改动的基准结果，例如复用各次键入之间已计算的索引。 | — |
| 验证 · 测试者 | [benchmark+output-parity](methods.zh-CN.md#method-18) | 可比较的前后耗时分布、样本量、单位，以及顺序一致的结果。 | — |
| 评审 · 评审者 | [spec+standards](methods.zh-CN.md#method-20) | 说明是否达到目标、测量的不确定性，以及内存占用或索引时效是否变差。 | [compatibility+rollback](methods.zh-CN.md#method-21) · 旧客户端读取新索引的结果，以及格式变化时实际验证过的切回方法。 |

**共用搜索索引**<br>
多个客户端共用索引。保留基准测试，同时评估兼容性并确认可以切回旧索引。

## 重构 · 提取定价逻辑并保持总价不变

| 阶段和角色 | 默认方法 | 目标或证据 | 自定义变化 |
|---|---|---|---|
| 范围 · 负责人 | [grill-me](methods.zh-CN.md#method-1) | 确认舍入方式、折扣边界以及输入无效时的准确报错。 | — |
| 方案 · 架构师 | [map-callers+characterize](methods.zh-CN.md#method-8) | 调用关系图和共用样本的原始总价表，包含恰好位于舍入边界的金额。 | — |
| 构建 · 开发者 | [incremental-migration](methods.zh-CN.md#method-14) | 按包列出每个调用方何时完成迁移以及契约测试是否持续通过。 | [tdd](methods.zh-CN.md#method-9) · 新接口的契约检查先失败再通过，核对唯一内部调用方的定价行为保持一致。 |
| 验证 · 测试者 | [parity+rollback](methods.zh-CN.md#method-19) | 同一批样本的新旧总价与报错对比，并在临时目录成功切回一次。 | — |
| 评审 · 评审者 | [spec+standards](methods.zh-CN.md#method-20) | 证明对外价格未变，且抽出的模块已统一管理定价计算。 | [compatibility+rollback](methods.zh-CN.md#method-21) · 现有调用方的路径、旧输入，以及经过验证的撤销提取方法。 |

**仅一个内部调用方**<br>
若清单中只有一个内部调用方，用一项契约测试保护一次迁移即可。保留一致性检查并专门评审回退路径。
