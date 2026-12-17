import { rules, needs, conditions } from '../src/chef/methods'
import { language } from './locale'

// Display metadata only. Skill IDs, source files and fit scores are never translated.
export const sectionsZh:Record<string,string>={
  'Decide the scope':'明确范围', 'Design the change':'设计方案', 'Assign and coordinate':'任务分配与协作',
  'Implement and debug':'实现与调试', 'Verify the product':'验证产品', 'Review and release':'评审与发布',
  'Improve the next run':'复盘与改进',
}
export const skillsZh:Record<string,[string,string]>={
  'grill-with-docs':['分轮梳理尚未解决的问题并给出建议。先从代码库确认事实，再记录双方认可的术语和架构决策。','在对话中明确决策并记录共用术语。需要安装 grilling 和 domain-modeling。'],
  'grill-me':['通过追问检验方案。每轮只讨论前提已明确的问题，再根据回答决定下一轮要问什么。','在对话中逐个解决待定问题。需要安装 grilling。'],
  brainstorming:['探索真实需求，对比不同方案，请你先选定方向再开始实现。','先与负责人比较设计方案，再决定方向。'],
  triage:['对问题报告分类，尽可能复现问题，指出缺少的信息，并给出处理优先级。','与负责人澄清问题，由负责人决定是否更新工单。'],
  'to-spec':['将已达成共识的讨论整理成产品规格，列出用户故事、决策、测试要求和范围边界。','把已确定的决策变成验收示例，发布须由负责人决定。'],
  'to-tickets':['将规格拆成可独立演示的工单，明确依赖关系和验收条件。','由主智能体拆分工单并控制对跟踪系统的写入。'],
  'setup-matt-pocock-skills':['配置项目的工单系统、标签、术语表和决策记录规范，便于其他技能协同使用。','项目规范和工单系统的设置需负责人单独确认。'],
  prototype:['为某个不确定的交互或技术选择快速制作可丢弃的原型，用实际效果比较方案。','用一次原型实验回答一个明确的设计问题。'],
  impeccable:['梳理产品背景和视觉规范，规划界面层次，打磨交互状态并检查设计一致性。','对照现有界面检查信息层次、交互状态和视觉一致性。'],
  'frontend-design':['确定清晰的视觉方向，通过排版、布局、配色与动效实现有辨识度的前端界面。','将视觉方向落实到布局、字体、色彩与交互。'],
  'web-design-guidelines':['按 Vercel 网页界面指南检查指定文件，指出可访问性、键盘操作、布局等问题。','检查网页可访问性与交互细节，仍需另外验证实际行为。'],
  'vercel-react-best-practices':['针对 React 和 Next.js 应用检查数据请求、打包体积和渲染性能，优先处理影响大的瓶颈。','检查 React 或 Next.js 数据获取、打包成本及渲染。'],
  architect:['追踪涉及的系统，比较两种接口与职责分配方案，说明取舍和迁移步骤。','实现前比较两种接口设计，明确由谁管理状态。'],
  'codebase-design':['用简洁的模块接口封装复杂行为，明确调用方和职责，并通过公开接口验证结果。','明确公开行为、调用方以及便于测试的模块边界。'],
  'improve-codebase-architecture':['定位暴露过多内部细节的模块，用可视化报告展示问题，并提出简化架构的方案。','检查现有调用方，找出值得简化的模块边界。'],
  'poteto-mode':['根据新功能、调查、缺陷或性能任务选择 pstack 工作流，并协调所需的配套技能。','由主智能体选择工作流并协调辅助技能。'],
  'subagent-driven-development':['为每个任务安排独立的实现智能体，再分别检查是否满足规格以及代码质量。','由主智能体分配实现任务并组织评审。'],
  'implement-spec':['按依赖关系安排可开工的任务，在独立 Git 工作树中实现，再整合各个分支。','任务调度与分支集成需要由主智能体控制。'],
  'dispatching-parallel-agents':['将相互独立的调查分给多个智能体，为每个智能体限定范围，最后汇总发现。','只有主智能体可以向不同调查者分派工作。'],
  'using-git-worktrees':['检查当前工作区是否隔离，按需创建独立的 Git 工作树，并确认初始状态。','启动前由负责人和主智能体决定如何隔离工作区。'],
  swarm:['将目标拆成独立的调查方向或多组并行尝试，收集证据并整合各方结论。','由主智能体拆分目标并汇总多名智能体的结果。'],
  arena:['让多个智能体独立解决同一问题，再由评判者依据单独的评分标准比较结果。','不同方案的比较由主智能体组织。'],
  handoff:['为接手的智能体记录带日期的进展摘要、产物链接、未决事项和后续步骤。','有证据后再总结进展和未决事项，供新会话接手。'],
  'writing-plans':['将已确定的规格细化为实施步骤，逐项列出涉及的文件、操作和验证方式。','根据确定的需求列出文件级任务和检查项，交由主智能体派发。'],
  tdd:['采用测试驱动开发。先明确一项公开行为，写出失败的测试，再做最小实现让测试通过，最后重构。','先用失败的测试证明缺少某项行为，再实现并重构。'],
  implement:['读取工单或规格，在适合时先写测试，完成实现、验证和后续评审。','提交变更和后续评审由主智能体控制。'],
  'diagnosing-bugs':['建立稳定复现缺陷的最小示例，借助日志或测量逐一检验假设，定位根因。','精简故障复现步骤或基准测试，隔离问题原因。'],
  'systematic-debugging':['沿调用路径追查错误源头，比较正常和异常情况，通过实验检验原因后再修复。','对照正常和异常路径，每次验证一种解释。'],
  'create-verification-skill':['为当前代码库建立可重复使用的验证流程，梳理用户路径并说明如何确认实际结果。','编写项目专用的验证步骤，后续仍需实际执行。'],
  'maintain-verification-skill':['对照当前代码与实际运行结果，检查功能清单和验证流程，提出更新建议。','产品变化后同步修订项目验证流程。'],
  'verification-before-completion':['在宣布完成前重新执行检查，阅读完整输出，并确认每一项结论都有对应证据。','每项结论都要有最新证据，另需提供真实的产品测试。'],
  'playwright-cli':['通过浏览器自动化操作页面，检查页面状态，使用真实控件并收集截图等证据。','通过可用的浏览器命令行工具操作真实控件，检查界面结果。'],
  'qa-only':['以用户身份测试运行中的产品，记录可复现的问题和证据，保持代码不变。','只测试正在运行的网页应用，不修改代码。需要完整的 gstack 环境。'],
  'code-review':['从需求符合性和工程质量两个独立角度审查同一份代码差异，再汇总问题。','原技能会启动独立评审智能体，应由主智能体分派。'],
  interrogate:['在不同工作区独立挑战变更中的关键假设，通过复现反例确认问题是否成立。','由主智能体组织多次独立尝试，检验有风险的结论。'],
  review:['使用 gstack 在合并前检查代码差异，查找自动测试可能遗漏的故障和风险。','合并前审查高风险变更。需要完整的 gstack 环境。'],
  'code-review-and-quality':['从正确性、简洁性和可维护性等维度审查代码，区分必须解决的问题和可选建议。','检查变更的正确性与简洁性，区分阻塞问题和个人偏好。'],
  'receiving-code-review':['复述评审意见，对照实际代码核查技术判断，再决定如何处理每一条反馈。','先对照代码核实评审意见，再决定是否修改。'],
  pr:['围绕一幅简明示意图组织拉取请求，说明行为变化、设计理由与验证结果。','发布拉取请求需要负责人单独确认。'],
  correct:['归纳反复出现的错误，使用结构调整、类型约束或自动化检查防止问题重现。','通过约束或回归测试防止同类错误反复出现。'],
  retro:['复盘一次会话中的延误、返工和人工纠正，提出下一次可验证的流程改进。','适合运行结束后的复盘，不能代替功能实现。'],
  'ce-compound':['将验证过的解决方案沉淀为可持续执行的检查或可检索的项目笔记。','运行后将验证过的经验记录为检查项或项目笔记。'],
  'skill-creator':['编写技能，设计有代表性的测试提示，与基线结果比较并持续评估改进。','通过典型任务设计并评估技能。'],
  'no-prose':['检查智能体指令，将可执行的规则转为自动检查，减少冗余说明。','对照实际行为检查智能体指令，找出可自动验证的规则。'],
  unslop:['删改重复和模板化的文字，保留原本的意图、语气和事实。','适合润色面向读者的文字。'],
}
const stageZh:Record<keyof typeof needs,string>={
  grill:'请先与负责人确认待定的产品问题。',plan:'此步骤需要明确的范围和验收示例。',investigate:'修改之前需要收集实际证据。',
  build:'此处的主技能必须能完成所要求的变更。',verify:'此步骤必须实际操作产品并记录其行为。',visual:'此步骤需要渲染后的界面证据。',review:'评审者需要对照需求独立核验。'
}
const topicZh:Record<keyof typeof conditions,string>={
  web:'适用于网页或浏览器任务。',ui:'适用于界面变更。',react:'仅适用于 React 或 Next.js。',failure:'适用于缺陷或可测量的性能下降。',
  prototype:'仅在明确需要原型时使用。',architecture:'适用于架构设计或职责划分问题。',feedback:'适用于回应评审意见。',
  docs:'适用于文档等文字内容。',skill:'适用于编写技能。',instructions:'适用于修改智能体指令。'
}
const reasons=new Map<string,string>([
  ['Custom method. Check its instructions against the required result.','自定义方法。请核对其指令能否满足预期结果。'],
  ['Use the built-in step instructions.','使用该步骤的内置指令。'],
  ...Object.entries(conditions).map(([topic,condition]):[string,string]=>[condition,topicZh[topic as keyof typeof topicZh]]),
])
for(const [id,rule] of Object.entries(rules)){
  const description=skillsZh[id]?.[1]
  if(!description)continue
  reasons.set(rule.reason,description)
  reasons.set(rule.reason+' Use as support here.',description+' 此处建议用作辅助技能。')
  reasons.set(rule.reason+' Prefer this as the primary method.',description+' 此处优先用作主技能。')
  for(const [stage,need] of Object.entries(needs)){
    reasons.set(rule.reason+' '+need,description+' '+stageZh[stage as keyof typeof stageZh])
  }
}
export function methodReason(reason:string){return language()==='zh'?reasons.get(reason)??reason:reason}
export function skillSummary(entry:{id:string;summary:string}){return language()==='zh'?skillsZh[entry.id]?.[0]??entry.summary:entry.summary}
export function sectionTitle(section:string){return language()==='zh'?sectionsZh[section]??section:section}

