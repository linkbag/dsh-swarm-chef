[English](methods.md) · [技能课堂](README.zh-CN.md) · [工作流](workflows.zh-CN.md) · [构建器方法](methods.zh-CN.md) · [Swarm Chef](../../README.zh-CN.md)

# Project Chef · 22 种方法组合

这些简明流程解释 Codex 提示词构建器的各个阶段，包含具体做法、预期结果和深入课程。首个词决定工作方式，`+` 后的词补充一项约束或检查。在 DSH 中请点击下方的单项技能来核对适用位置。

**范围** · [grill-me](methods.zh-CN.md#method-1) · [requirements-review](methods.zh-CN.md#method-2) · [prototype](methods.zh-CN.md#method-3)

**方案** · [vertical-slice+prototype](methods.zh-CN.md#method-4) · [trace-callers+compatibility](methods.zh-CN.md#method-5) · [diagnosing-bugs+reproduce](methods.zh-CN.md#method-6) · [baseline+profile](methods.zh-CN.md#method-7) · [map-callers+characterize](methods.zh-CN.md#method-8)

**构建** · [tdd](methods.zh-CN.md#method-9) · [tdd+clean-launch](methods.zh-CN.md#method-10) · [tdd+vertical-slice](methods.zh-CN.md#method-11) · [tdd+minimal-fix](methods.zh-CN.md#method-12) · [one-variable](methods.zh-CN.md#method-13) · [incremental-migration](methods.zh-CN.md#method-14)

**验证** · [user-journey+restart](methods.zh-CN.md#method-15) · [integration+regression](methods.zh-CN.md#method-16) · [replay+counterexample](methods.zh-CN.md#method-17) · [benchmark+output-parity](methods.zh-CN.md#method-18) · [parity+rollback](methods.zh-CN.md#method-19)

**评审** · [spec+standards](methods.zh-CN.md#method-20) · [compatibility+rollback](methods.zh-CN.md#method-21) · [spec+accessibility](methods.zh-CN.md#method-22)

<a name="method-1"></a>

## grill-me

**范围** · 先确认影响范围的关键问题。

找出会改变设计的决定，提出建议并等待回答。若恢复后保留原日期，再问过期提醒是否触发。

**应交付**<br>
原日期的决定和过期提醒的处理规则。

关联技能 · [grill-me](scope.zh-CN.md#grill-me) · [grill-with-docs](scope.zh-CN.md#grill-with-docs) · [brainstorming](scope.zh-CN.md#brainstorming)

<a name="method-2"></a>

## requirements-review

**范围** · 核对现有需求和限制。

比对任务单、现有契约和示例。区分已确认、矛盾和缺失的承诺，请负责人解决分歧。

**应交付**<br>
涵盖重复点击和刷新行为的验收清单。

关联技能 · [to-spec](scope.zh-CN.md#to-spec) · [triage](scope.zh-CN.md#triage) · [grill-with-docs](scope.zh-CN.md#grill-with-docs)

<a name="method-3"></a>

## prototype

**范围** · 先验证关键交互。

选择一个试错成本高的问题，做最小可丢弃对照，用同一真实操作测试两个版本。

**应交付**<br>
在行内撤销与确认对话框之间作出选择，附实测原因。

关联技能 · [prototype](design.zh-CN.md#prototype) · [impeccable](design.zh-CN.md#impeccable) · [frontend-design](design.zh-CN.md#frontend-design)

<a name="method-4"></a>

## vertical-slice+prototype

**方案** · 先规划一个完整可用的流程。

规划穿过各层的最短可用路径。只为最不确定的一点做原型，列明模拟部分要换成哪些真实组件。

**应交付**<br>
创建、保存、刷新的流程草图和一个交互决定。

关联技能 · [to-tickets](scope.zh-CN.md#to-tickets) · [prototype](design.zh-CN.md#prototype) · [architect](design.zh-CN.md#architect)

<a name="method-5"></a>

## trace-callers+compatibility

**方案** · 追踪调用链，保留已有接口约定。

沿单个请求从界面追到存储。改接口前列出现有调用方和数据格式，保留旧样本验证兼容性。

**应交付**<br>
调用关系、更新后的契约和仍能读取的旧样本。

关联技能 · [architect](design.zh-CN.md#architect) · [codebase-design](design.zh-CN.md#codebase-design) · [writing-plans](coordinate.zh-CN.md#writing-plans)

<a name="method-6"></a>

## diagnosing-bugs+reproduce

**方案** · 复现问题并定位原因。

把故障缩小为可重放的输入，每次只改一个条件，找到首次状态异常后再提出修复。

**应交付**<br>
两条仅账号不同的轨迹，说明重试为何误匹配。

关联技能 · [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) · [systematic-debugging](implement.zh-CN.md#systematic-debugging) · [triage](scope.zh-CN.md#triage)

<a name="method-7"></a>

## baseline+profile

**方案** · 测量基准并定位瓶颈。

固定负载、设备和计量单位，预热后多次取样并分析慢操作，判断能否直接移除某项工作。

**应交付**<br>
耗时分布和指向一次多余查询的轨迹。

关联技能 · [poteto-mode](coordinate.zh-CN.md#poteto-mode) · [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) · [vercel-react-best-practices](design.zh-CN.md#vercel-react-best-practices)

<a name="method-8"></a>

## map-callers+characterize

**方案** · 梳理调用方，记录现有输出。

列出直接调用方和外部使用者。迁移前记录输出、错误和副作用，包含金额舍入等边界。

**应交付**<br>
调用方清单与可用于前后对照的现有结果。

关联技能 · [improve-codebase-architecture](design.zh-CN.md#improve-codebase-architecture) · [codebase-design](design.zh-CN.md#codebase-design) · [architect](design.zh-CN.md#architect)

<a name="method-9"></a>

## tdd

**构建** · 从能复现问题的失败测试开始。

选择一个公开行为，确认特定测试失败，实现最小改动后在测试通过的基础上简化。

**应交付**<br>
阻止无效购物车付款的测试，记录加入校验前后的结果。

关联技能 · [tdd](implement.zh-CN.md#tdd) · [verification-before-completion](verify.zh-CN.md#verification-before-completion)

<a name="method-10"></a>

## tdd+clean-launch

**构建** · 先写测试，再验证首次启动。

用测试跑通第一个公开操作，再仅依据说明从空白用户环境启动并重做该操作。

**应交付**<br>
启动命令和下次启动后仍能看到的已保存项目。

关联技能 · [tdd](implement.zh-CN.md#tdd) · [create-verification-skill](verify.zh-CN.md#create-verification-skill) · [playwright-cli](verify.zh-CN.md#playwright-cli)

<a name="method-11"></a>

## tdd+vertical-slice

**构建** · 逐步实现，每一步验证外部可见行为。

从端到端验收例子出发，贯穿实际各层实现最小行为，验证后再增加下一个。

**应交付**<br>
刷新后仍有效的恢复操作，以及覆盖重复操作的测试。

关联技能 · [tdd](implement.zh-CN.md#tdd) · [to-tickets](scope.zh-CN.md#to-tickets) · [implement](implement.zh-CN.md#implement)

<a name="method-12"></a>

## tdd+minimal-fix

**构建** · 先用测试锁定问题，再修复根因。

先运行准确的回归测试，只改有问题的条件，复测失败案例和相邻正常案例后再整理。

**应交付**<br>
同账号重试复用任务，不同账号生成独立任务。

关联技能 · [tdd](implement.zh-CN.md#tdd) · [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) · [systematic-debugging](implement.zh-CN.md#systematic-debugging)

<a name="method-13"></a>

## one-variable

**构建** · 每次只改变一个已测量的变量。

固定输入，只消除一种浪费或改变一个实现选择，合并优化前分别测量。

**应交付**<br>
能归因于单项调整的耗时变化，以及可对照的原始路径。

关联技能 · [poteto-mode](coordinate.zh-CN.md#poteto-mode) · [vercel-react-best-practices](design.zh-CN.md#vercel-react-best-practices) · [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs)

<a name="method-14"></a>

## incremental-migration

**构建** · 逐个迁移调用方。

让兼容入口与旧路径共存，分批迁移调用方，每批完成都要检查。最后一个使用者迁移后再清理。

**应交付**<br>
分阶段兼容性清单和最终的调用方搜索结果。

关联技能 · [to-tickets](scope.zh-CN.md#to-tickets) · [codebase-design](design.zh-CN.md#codebase-design) · [implement-spec](coordinate.zh-CN.md#implement-spec)

<a name="method-15"></a>

## user-journey+restart

**验证** · 验证实际操作并重启应用。

从空白环境开始，用真实界面创建项目。重启后再次查看，再尝试一次无效操作。

**应交付**<br>
重启前后状态与实际观察到的校验行为。

关联技能 · [playwright-cli](verify.zh-CN.md#playwright-cli) · [create-verification-skill](verify.zh-CN.md#create-verification-skill) · [qa-only](verify.zh-CN.md#qa-only)

<a name="method-16"></a>

## integration+regression

**验证** · 合并验证新功能和已有行为。

跨组件跑通新路径，再重放共享状态的旧路径，检查重复写入和兼容问题。

**应交付**<br>
恢复项仅出现一次，其他归档项仍能正常操作。

关联技能 · [playwright-cli](verify.zh-CN.md#playwright-cli) · [verification-before-completion](verify.zh-CN.md#verification-before-completion) · [qa-only](verify.zh-CN.md#qa-only)

<a name="method-17"></a>

## replay+counterexample

**验证** · 重放故障场景并验证相邻边界情况。

在修复版重放原始故障，再改变顺序、输入或权限，检验首个测试遗漏的假设。

**应交付**<br>
按时间排序的重试轨迹和延迟成功后仍只有一个任务的证据。

关联技能 · [diagnosing-bugs](implement.zh-CN.md#diagnosing-bugs) · [interrogate](review.zh-CN.md#interrogate) · [verification-before-completion](verify.zh-CN.md#verification-before-completion)

<a name="method-18"></a>

## benchmark+output-parity

**验证** · 对比性能并确认结果一致。

在相同负载下交替测试基线与候选版本。记录单位、样本量和波动，用同一输入对照有序结果及错误。

**应交付**<br>
前后分布和一致的结果。收益小于噪声时说明不确定性。

关联技能 · [poteto-mode](coordinate.zh-CN.md#poteto-mode) · [vercel-react-best-practices](design.zh-CN.md#vercel-react-best-practices) · [verification-before-completion](verify.zh-CN.md#verification-before-completion)

<a name="method-19"></a>

## parity+rollback

**验证** · 核对行为一致性和回退方案。

给新旧实现用同样的样本，对比输出与副作用。在临时环境试验切回旧路径。

**应交付**<br>
行为对照和验证过的回退顺序，注明数据限制。

关联技能 · [codebase-design](design.zh-CN.md#codebase-design) · [verification-before-completion](verify.zh-CN.md#verification-before-completion) · [review](review.zh-CN.md#review)

<a name="method-20"></a>

## spec+standards

**评审** · 分别检查需求与项目规范。

用约定示例评审整体改动，另行检查项目规范和可维护性，保留两组结果。

**应交付**<br>
分别列出行为缺口和工程问题，两者都附证据。

关联技能 · [code-review](review.zh-CN.md#code-review) · [code-review-and-quality](review.zh-CN.md#code-review-and-quality) · [receiving-code-review](review.zh-CN.md#receiving-code-review)

<a name="method-21"></a>

## compatibility+rollback

**评审** · 核对受影响调用方与回退步骤。

找出可能受影响的调用方和已有数据。核查旧输入，明确新写入发生后哪些内容仍可安全回退。

**应交付**<br>
受影响的使用者清单、回退决定及不可逆改动。

关联技能 · [review](review.zh-CN.md#review) · [pr](review.zh-CN.md#pr) · [improve-codebase-architecture](design.zh-CN.md#improve-codebase-architecture)

<a name="method-22"></a>

## spec+accessibility

**评审** · 核对需求、键盘操作和无障碍体验。

逐项核对验收标准，再验证键盘导航、可见焦点、错误提示和窄屏布局。明确未测的辅助技术。

**应交付**<br>
逐项验收结果和不使用鼠标完成同一任务的证据。

关联技能 · [web-design-guidelines](design.zh-CN.md#web-design-guidelines) · [impeccable](design.zh-CN.md#impeccable) · [playwright-cli](verify.zh-CN.md#playwright-cli)
