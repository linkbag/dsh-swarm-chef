import { language, t } from './locale'
import { templates, extra } from '../src/chef/workflow-text'
import { prompts, checks, visualCheck } from '../src/chef/graph'
import type { Kind, Workflow } from '../src/chef/types'
import { methodReason } from './skill-i18n'

type Stage = [title:string, instructions:string, evidence:string]
type WorkflowText = {why:string; question:string; answer:string; check:string; review:Stage} & Partial<Record<Kind,Stage>>
const path = '对于交互式应用，条件允许时请在真实浏览器中使用常规控件，观察交互期间的可见结果。如果需要持久化，请通过正常操作创建或更改数据，刷新页面或重新打开应用后确认数据仍然存在。不要借助测试钩子或直接注入状态。'
const reviewPath = path+'请区分内部辅助检查和用户实际操作的证据，明确记录跳过的路径及任何差异。'

const workflowZh:Record<Workflow,WorkflowText>={
  create:{
    why:'先确定用户从启动到完成任务的第一条路径，再实现可用的最小版本。',
    question:'在全新环境中启动后，用户首先要能完成哪一件事？',
    answer:'通过正常操作完成核心任务，能从无效输入中恢复。若需要保存数据，刷新后应能读回。',
    check:'从全新环境启动，通过公开控件走完核心流程。通过正常操作产生需要保存的数据，重新打开后确认数据仍在。',
    plan:['确定首个可用版本的范围','检查初始目录，明确一条用户路径、公开接口、数据生命周期、成功状态以及排除事项。界面项目应描述一次交互，代码库应给出调用示例。安排好顺序，让首个里程碑可以启动并全程试用，列出待确认的产品决策。','提供可运行的示例、一组无效输入及两者的预期结果。'],
    build:['构建可运行的首版','按照约定的技术栈和规范，尽早打通真实入口。对于交互式应用，先让第一次输入产生可见的响应，再扩展其他功能。完成冒烟测试并报告进展，然后补全已批准的需求和异常处理。提供可复现的安装步骤及针对公开接口的测试。'+path,'展示全新启动、成功操作、无效输入处理，以及约定的数据在重启后仍能保留。'],
    review:['验证全新环境下的启动流程','确认入口存在。使用全新的测试数据，按文档启动。检查错误处理、可访问性以及全新安装还缺少的条件。'+reviewPath,'记录安装步骤、预期与实际结果、未测试的环境及阻止发布的问题。'],
  },
  feature:{
    why:'梳理现有行为，以兼容的方式完成变更，并检查相关流程是否仍然正常。',
    question:'哪些行为需要改变，哪些必须保持原样？',
    answer:'展示新功能和最接近的现有流程，核对两者是否兼容。',
    check:'用实际输入验证新功能及相关的现有路径，按需检查兼容性和数据持久化。',
    plan:['梳理现有行为','从公开接口追踪到负责管理状态的模块。记录现行约定、相关调用方、已有故障、兼容性要求和最小可验证变更。','明确当前行为、一个具体的新验收示例和一项需要保留的现有行为。'],
    build:['实现所需功能','沿用现有组件和约定。在商定的边界上证明缺少所需行为，然后实施最小的兼容改动。适当测试重复操作及错误路径。'+path,'提供同一验收测试在修改前失败、修改后通过的证据，以及现有路径的回归测试结果。'],
    review:['检查兼容性','对照原始需求检查变更。独立测试新路径、一个现有对照用例及相关边界情况。必要时检查重复输入后的状态。'+reviewPath,'说明用户看到的结果、保留的行为、数据或可访问性风险和回退方法。'],
  },
  bug:{
    why:'在修改之前稳定复现故障并找到原因，修复后重测同一场景。',
    question:'看到什么结果才能确认缺陷已经修复？',
    answer:'先复现原始故障，再在修复后按相同步骤重试，并检查相邻场景。',
    check:'重复原有的复现步骤，展示预期结果和回归检查。',
    plan:['复现缺陷','使用模拟输入安全地复现问题。精简复现步骤，与正常用例对照并追踪根因。若无法确认原因，请停下并报告缺失的证据。','提供准确的复现步骤、预期和实际结果、间歇性故障的出现频率及根因证据。'],
    build:['修复根因','确认复现步骤和根因证据之后再编辑。将故障转成回归测试，先在基线版本上确认失败，再仅修复根因。保持修复范围以外的公开行为不变。','展示相同检查在基线版本上失败、在候选版本上通过的证据，以及正常对照用例。'],
    review:['独立复测故障','在候选版本上重放原有的时序和输入，再尝试相近的反例。涉及重试时请模拟延迟响应，检查任务数和文件数等实际副作用。','记录复测结果、副作用、正常对照用例和剩余的复现概率。'],
  },
  optimize:{
    why:'建立可比的基线，优化一个经测量确认的问题，验证结果是否保持一致。',
    question:'使用什么工作负载和指标来判断优化是否有效？',
    answer:'优化前后采用相同的代表性工作负载，重复测量，并确认结果一致。',
    check:'比较基线和最终版本在等效负载下的样本数、耗时分布和结果正确性。',
    plan:['测量性能基线','固定代表性负载、构建版本、预热方式、运行环境和样本数。分析可能的瓶颈，确定目标指标、阈值和正确性要求。标出未定义的目标。','列出可复现的测试条件、基线样本、主要耗时路径及期望改进。'],
    build:['优化一个已测量的瓶颈','依据商定目标和性能分析结果，改动一处瓶颈，保持负载和检查方法不变，再比较等效运行。避免无关重写。','报告基线与候选版本的样本、耗时、内存影响及正确性比较结果。'],
    review:['重复基准测试','排除其他作业干扰，在可比条件下重复配对测量。比较结果、顺序、波动、启动开销和内存占用，指出影响结论的噪声或退化。','记录样本数、分布、输出等价性和改动是否达到商定的目标。'],
  },
  refactor:{
    why:'保护当前行为，简化职责划分，并在迁移后逐一检查调用方。',
    question:'哪些对外行为必须保持不变？',
    answer:'保留调用方式、用户可见行为和已保存的数据。先记录这些边界，再开始改动。',
    check:'比较重构前后的对外行为，包括边界情况和持久化数据。',
    plan:['确定要保留的行为','梳理调用方及当前管理状态的模块。比较两种可能的边界，选择迁移范围更小的方案，说明必须保留的行为和回退路径。','列出受影响的调用方、一项职责划分决定，以及说明现有行为的示例。'],
    build:['逐步迁移调用方','先添加记录现有行为的测试。每次迁移一个调用方，重新执行同样的检查，确认旧路径没有其他用途后再移除。不要加入新功能。','展示迁移前后一致的行为、已迁移的调用方和有意保留的兼容路径。'],
    review:['检查行为与职责划分','查找遗漏的调用方、重复的职责、变化的公开行为及迁移缺口。独立重跑行为测试。','报告修改前后的观察结果、剩余引用、接口简化情况及回退风险。'],
  },
  small:{
    why:'小改动可以直接在聊天中完成。需要跟踪进度并独立评审时再启动此简短计划。',
    question:'本次修改应排除哪些内容？',
    answer:'只改动指定内容并核对最终差异。',
    check:'核对用户可见结果，确认变更只涉及指定内容。',
    build:['只修改指定内容','检查现状，仅进行要求的修改，并执行最相关的检查。若需要扩大范围，请先报告。','展示少量变更和针对性检查结果，或实际渲染出的效果。'],
    review:['核对本次改动','对照需求查看全部差异。验证结果，确认无关内容和行为保持不变。','列出修改的文件、实际观察到的结果及任何意外变更。'],
  },
  investigate:{
    why:'检查现有证据，给出诊断结论，暂不实施变更。',
    question:'这次调查需要支持哪项决定？',
    answer:'说明最可能的原因、支持这一结论的现象、尚存的不确定性和下一步，保持文件不变。',
    check:'独立对照现有证据检查诊断结论，不修改文件。',
    review:['复核调查发现','将提出的解释与证据对照，寻找其他可能原因和仍未解决的问题，不改动文件。','报告证据支持的结论和下一项待定决策，不实施变更。'],
  },
}
const extraZh:Partial<Record<Kind,Stage>>={
  plan:['明确范围','检查相关文件与限制，列出待解答的问题和回答这些问题所需的最小检查。不要修改任何文件。','给出范围、已知限制、待解答的问题和下一步可复现的检查。'],
  investigate:['调查现有行为','检查实际项目和相关证据，提出可证伪的假设，列出受影响的接口、反例和未知项。不要修改或实现代码。','记录可复现的现象、位置和限制，区分事实与假设。'],
  verify:['独立验证','使用新输入独立重走验收路径，主动尝试推翻已有结论，并检查实际产物和输出。'+reviewPath,'展示初始状态、操作、预期与实际结果，列出无法测试的环境。'],
  visual:['检查视觉体验','在有代表性的尺寸下查看实际渲染效果。检查整个交互过程，包括过渡和失败状态。仅靠像素数量或几何检查无法证明视觉质量。若无法查看图像，标为 UNVERIFIED。','说明检查过的画面与可见内容。若发现问题，请提供截图位置和复现步骤。'],
}
const visualZh='在关键交互全过程中检查渲染结果。用实际画面说明遮挡、可读性、布局和输入问题。无法查看画面时标记为未验证。'
const reviewCheck='Review the runnable result, verify all required evidence independently and identify unresolved risks.'
const phrases = new Map<string,string>([
  [visualCheck,visualZh],
  [reviewCheck,'检查可运行的结果，独立核对全部必要证据，指出未解决的风险。'],
  ['Investigate without edits','只读调查'],['Find a minimal reproduction','找出最简复现步骤'],
  ['Audit the benchmark setup','核查基准测试设置'],['Trace callers and invariants','追踪调用方和必须保持的行为'],
  ['Locked for this plan. Unlock to change.','此计划已锁定该项，解锁后可修改。'],
  ['Your choice for this plan.','你为此计划选择的设置。'],['Recommended by the parent agent.','由主智能体推荐。'],
  ['Suggested from the request and workspace.','根据需求和工作区情况推荐。'],['Default responsibility for this step.','此步骤的默认职责。'],
  ['Installed method for this workflow step.','此步骤适用的已安装技能。'],['Selected in Roster.','已在角色表中选择。'],
  ['Use the built-in instructions for this step.','此步骤使用内置指令。'],['Model selected in Roster.','使用角色表中选择的模型。'],
  ['Use the current parent model.','沿用主智能体当前使用的模型。'],['Reasoning effort from Roster.','沿用角色表中的推理强度。'],
  ['Use the selected model’s default effort.','使用所选模型的默认推理强度。'],['A relevant installed check.','适合此步骤的已安装检查技能。'],
  ['A suggested helper is unavailable here.','当前环境无法使用建议的辅助技能。'],['No additional helper needed.','无需额外辅助技能。'],
  ['Scope decision','范围决策'],['Scope decisions confirmed by the owner','负责人已确认的范围与决策'],['Required check','必要检查'],['Evidence to return','需要提交的证据'],
  ['Read-only assignment. Do not change project files, sources or tests. Use a separate temporary directory for permitted test artifacts.','只读任务。请勿修改项目文件、源码或测试。经允许的测试产物应放在单独的临时目录中。'],
  ['Read all handoffs and underlying evidence. Surface every failed or unverified check prominently. Do not promote an internal shortcut to a user-facing pass.','阅读所有交接内容和原始证据，突出显示失败或未验证的项目。不能将内部捷径当作用户操作成功的证据。'],
  ['Stay within the approved goal. Do not delegate, publish, merge, deploy or contact third parties.','仅在已批准的范围内工作。请勿委派、发布、合并、部署或联系第三方。'],
  ['Summarize actual checks and unresolved risks. Never claim an unrun check passed.','总结实际执行的检查和未解决的风险。没有执行的检查不得标为通过。'],
  ['Begin your final answer with one plain line in this format, replacing the placeholders: CHEF_CHECK PASS | specific observations including expected and actual results. Use FAIL for a demonstrated issue or UNVERIFIED for skipped, inconclusive, simulated or unavailable checks. Never infer a pass from another worker. Include the reproduction and details below.','最终答复首行使用纯文本 CHEF_CHECK PASS | 具体观察、预期与实际结果。已确认有问题时用 FAIL，跳过、无结论、模拟或无法执行的检查用 UNVERIFIED。不可根据其他智能体的报告推定通过。在下方附上复现步骤和详情。'],
])
const suggestions=new Map<string,string>([
  ['Which boundaries must the team preserve?','哪些边界不能越过？'],
  ['What evidence would convince you it works?','怎样才算完成？需要什么证据？'],
  ['Read-only investigation. Leave all project files unchanged.','只读调查，不改动工程。'],
  ['Preserve existing data and unrelated behavior. Limit changes to the agreed project.','只修改本次目标涉及的文件，保留已有数据与无关功能。'],
])
const prefixes = new Set<string>([visualCheck])
function stageText(stage:{title:string;instructions:string;evidence:string},zh:Stage){
  phrases.set(stage.title,zh[0])
  phrases.set(stage.instructions,zh[1])
  phrases.set(stage.evidence,zh[2])
  prefixes.add(stage.instructions)
}
for(const route of Object.keys(templates) as Workflow[]){
  const source=templates[route],zh=workflowZh[route]
  phrases.set(source.why,zh.why)
  suggestions.set(prompts[route][0],zh.question)
  suggestions.set(prompts[route][1],zh.answer)
  suggestions.set(checks[route],zh.check)
  suggestions.set(checks[route]+' '+visualCheck,zh.check+visualZh)
  prefixes.add(checks[route])
  for(const kind of ['plan','build','review'] as const)if(source[kind]&&zh[kind])stageText(source[kind],zh[kind])
}
for(const kind of ['plan','investigate','verify','visual'] as const)stageText(extra[kind]!,extraZh[kind]!)
const original=new Map<string,string>()
for(const [en,zh] of suggestions){
  phrases.set(en,zh)
  original.set(zh,en)
}
// Prior Chef drafts selected the generic follow-up by the language of the goal.
original.set('提供可复核的证据，说明不确定性和下一步。','Provide verifiable evidence, identify uncertainties and suggest the next step.')
for(const show of [false,true])original.set('从干净环境复现核心流程，记录预期与实际结果及失败场景。'+(show?'检查实机截图、可读性与遮挡。':''),'Reproduce the core workflow in a clean environment. Record the expected and actual results and failure cases.'+(show?' Check screenshots from the device, readability and occlusion.':''))

export function planText(text:string):string{
  if(language()!=='zh')return text
  return phrases.get(text)??methodReason(text)
}
export function proposalText(text:string):string{
  return language()==='zh'?planText(text):original.get(text)??text
}
/** Only a known, fixed instruction prefix may be followed by custom parent guidance. */
export function instruction(text:string):string{
  if(language()!=='zh')return text
  if(phrases.has(text))return phrases.get(text)!
  for(const head of prefixes)if(text.startsWith(head+' '))return phrases.get(head)+text.slice(head.length)
  return text
}
export function roleName(id:string):string{
  return language()==='zh'&&['architect','builder','reviewer','integrator'].includes(id)?t('roster.role.'+id):id
}
export function brief(text:string):string{
  if(language()!=='zh')return text
  return text.split('\n').map(line=>{
    for(const [head,label] of [['Evidence folder inside the approved workspace: ','已批准工作区内的证据目录 · '],['These outputs must be present at final review: ','最终评审时需要这些产物 · ']]){
      if(line.startsWith(head))return label+line.slice(head.length)
    }
    for(const question of suggestions.keys())if(question.endsWith('?')&&line.startsWith(question+' '))return planText(question)+line.slice(question.length)
    return instruction(line)
  }).join('\n')
}

