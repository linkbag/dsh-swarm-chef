import { routeLabels } from '../src/chef/routing'
import { language, t } from './locale'
import { brief, instruction, planText, roleName } from './workflow-i18n'

// Values remain unchanged in the stored plan, the event log and every RPC.
const labels = new Map(Object.entries({
  pending:'待处理', running:'运行中', succeeded:'成功', failed:'失败', cancelled:'已取消',
  unchecked:'尚未检查', valid:'有效', invalid:'无效', accepted:'已验收', held:'已暂缓', rejected:'已拒绝',
  model:'模型生成', recovered:'恢复的结果', external:'外部来源',
  minimal:'最低', low:'低', medium:'中', high:'高', xhigh:'极高', max:'最高', none:'无',
  passed:'通过', skipped:'已跳过', missing:'缺失', error:'出错',
}))
export function fieldText(value:string):string {
  return language()==='zh' ? labels.get(value) ?? value : value
}

// Match only messages emitted by Chef. Keep unknown diagnostics intact for troubleshooting.
const notices = new Map<string,string>([
  ['Project files changed or became unreadable after the build. Recheck files or request changes.','构建后文件有变化或无法读取。请重新核对文件或要求修改。'],
  ['The reviewed files changed again or cannot be verified. Recheck files before deciding.','已审核的文件再次发生变化或无法验证。请重新核对文件后再决定。'],
  ['Auto model differs from Roster. Refresh Auto before starting.','自动选择的模型与分工表不同。请先点击“刷新自动推荐”，再启动。'],
  ['Auto effort differs from Roster. Refresh Auto before starting.','自动选择的推理强度与分工表不同。请先点击“刷新自动推荐”，再启动。'],
  ['This plan changed in another window. Reload the draft before editing or starting it.','计划已在其他窗口中更改。请重新加载草案后再编辑或启动。'],
  ['The steps no longer match the workflow. Refresh this plan.','步骤与工作流不一致，请刷新计划。'],
  ['Open a DSH conversation with a workspace first.','请先打开一个已关联工作区的 DSH 对话。'],
  ['Describe your goal in 1 to 4,096 characters.','请用 1 到 4,096 个字符描述目标。'],
  ['Choose up to eight workspace files.','最多选择 8 个工作区文件。'],
  ['Use a relative file path inside the project, one per line.','请填写项目内的相对文件路径，每行一个。'],
  ['A selected method needs to be rechecked.','需要重新检查所选技能。'],
  ['Wrong plan for this conversation.','计划与当前对话不匹配。'],
  ['Manage plans from the main conversation.','请在主对话中管理计划。'],
  ['Send a message in this conversation to activate its DSH agent, then refresh Auto.','请先在此对话发送消息以激活 DSH 智能体，再刷新自动推荐。'],
  ['Activate this conversation by sending a message, then refresh Auto.','请先发送消息激活此对话，再刷新自动推荐。'],
  ['Select a local project in DSH before starting.','启动前请在 DSH 中选择本地项目。'],
  ['Select a model in chat or configure a model for each role in Roster.','请在对话中选择模型，或在分工表中为每个角色设置模型。'],
  ['DSH skills are unavailable. Built-in instructions still work.','DSH 技能暂不可用，仍可使用内置指令。'],
  ['Open the main conversation to plan.','请打开主对话来制定计划。'],
  ['A draft is open. Review or discard it in Swarm Chef before starting a different goal.','已有草案。开始新目标前，请先在 Swarm Chef 中检查或放弃该草案。'],
  ['Draft unavailable.','草案不可用。'],
  ['Finish or discard the current draft first.','请先完成或放弃当前草案。'],
  ['Approved plans are frozen. Create a new draft for changes.','已批准的计划已锁定。若需修改，请新建草案。'],
  ['Choose a local project in DSH and open its conversation.','请在 DSH 中选择本地项目并打开对应的对话。'],
  ['The workspace changed. Reopen the original workspace or discard this draft.','工作区已更改。请重新打开原工作区或放弃此草案。'],
  ['File evidence needs a final review step.','提交文件证据需要终审步骤。'],
  ['Roster, preset or permissions changed. Refresh Auto and review before starting.','分工表、预设或权限已更改。请刷新自动推荐并在启动前检查。'],
  ['The Roster skill source changed. Reselect it in Roster.','技能来源已更改，请在分工表中重新选择。'],
  ['Skill changed. Restore it or reset this choice to Auto and review the new source.','技能已更改。请将其恢复，或重置为自动推荐并检查新来源。'],
  ['Refresh Auto and resolve outstanding issues before starting.','启动前请刷新自动推荐并解决遗留问题。'],
  ['Grill Me is enabled. Finish step 00 and confirm the current decisions in Overview before starting.','已启用 Grill Me。请先在概览中完成第 00 步并确认当前决策，再启动计划。'],
  ['Confirm the current scope first, then its follow-up decisions.','请先确认当前范围，再确认后续决策。'],
  ['Endorse this run on the Board to continue.','请在看板中确认本次运行以继续。'],
  ['Select an available Roster role.','请选择分工表中的可用角色。'],
  ['Select an available model or restore the parent model.','请选择可用模型，或恢复主智能体的模型。'],
  ['Select an available reasoning effort.','请选择可用的推理强度。'],
  ['Choose a valid skill from the catalog.','请从技能库中选择有效的技能。'],
  ['Background checks are disabled for this DSH process.','当前 DSH 进程已禁用后台检查。'],
  ['Showing the verified catalog bundled with this release. Check now to refresh it.','当前显示随版本附带的已验证目录，可立即检查更新。'],
  ['Some sources could not be checked. Their last verified versions were retained.','部分来源无法检查，已保留上次验证的版本。'],
  ['Update storage could not be verified. Checks and changes are paused. Inspect updates.json before restarting DSH.','无法验证更新记录，检查和修改均已暂停。重启 DSH 前请检查 updates.json。'],
  ['Use the full upstream distribution.','请使用上游发布的完整版本。'],
  ['Requires the full gstack installation and its command-line tools.','需要完整安装 gstack 及其命令行工具。'],
  ['This wrapper invokes other skills outside its folder.','此技能会调用所在目录之外的其他技能。'],
  ['Already provided elsewhere in DSH. Manage it at its original source.','DSH 已通过其他方式提供此技能，请在原来源处管理。'],
  ['Could not check for an existing DSH skill.','无法确认 DSH 中是否已存在该技能。'],
  ['A draft uses this skill. Finish or discard that draft first.','有草案使用此技能，请先完成或放弃该草案。'],
  ['Waiting for Swarm Chef to finish active work.','正在等待 Swarm Chef 完成当前任务。'],
  ['Waiting for the original Swarm to finish active work.','正在等待原版 Swarm 完成当前任务。'],
  ['Could not verify which skills are in use. Changes are paused.','无法确认正在使用的技能，已暂停修改。'],
  ['Installed in the DSH user skills folder.','已安装到 DSH 用户技能目录。'],
  ['Restored the previous copy. Automatic updates are off.','已恢复上一版本并关闭自动更新。'],
  ['Automatic update deferred. Check your active drafts and local files, then check again.','已推迟自动更新。请确认当前草案和本地文件后重试。'],
  ['Choose 1–30 days or 0 to turn checks off.','请选择 1 到 30 天，设为 0 可关闭检查。'],
  ['Could not save skill settings. Background changes are paused until DSH restarts.','无法保存技能设置。后台修改已暂停，重启 DSH 后恢复。'],
  ['No workers started. Open Swarm Chef in this conversation to review the full goal and choose Start run. Explore alternatives in the Skill library before starting.','尚未启动智能体。请在此对话中打开 Swarm Chef，查看完整目标并选择启动运行。启动前可在技能库中比较其他方案。'],
])
export function message(value:string):string {
  if(language()!=='zh')return value
  const at=value.lastIndexOf(' — ')
  const detail=at<0?value:value.slice(at+3)
  const direct=notices.get(detail)
  const localized=direct??detail
    .replace(/^upstream task (\S+) did not complete$/,'前置任务 $1 尚未完成')
    .replace(/^Unavailable skill · (.+)$/,'技能不可用 · $1')
    .replace(/^Could not refresh (.+) models\. Check the current route before starting\.$/,'无法刷新 $1 的模型。启动前请检查当前配置。')
    .replace(/^Updated to ([a-f0-9]+)\. Previous copy saved\.$/,'已更新到 $1，并保留上一版本。')
    .replace(/^Choose (\S+) only once\.$/,'请勿重复选择 $1。')
    .replace(/^(\S+) delegates work\. Choose a single-worker method\.$/,'$1 会委派工作。请选择单个智能体可以完成的技能。')
    .replace(/^(\S+) is missing or ambiguous\. Check the active preset\.$/,'找不到 $1 或有多个同名技能。请检查当前预设。')
    .replace(/^(\S+) is incompatible with this assignment\. (.+)$/,(_,id,reason)=>id+' 不适合此任务。'+planText(reason))
  if(localized!==detail)return at<0?localized:planText(value.slice(0,at))+' — '+localized
  const end=value.lastIndexOf(' · ')
  const tail=end<0?undefined:notices.get(value.slice(end+3))
  return tail?value.slice(0,end+3)+tail:value
}

// Older tool results are plain text. Translate the fixed presentation lines only.
// Never rewrite the stored result, a user goal, custom step content or worker output.
export function proposalMessage(value:string):string {
  if(language()!=='zh')return value
  if(!/^Draft \d+ · \w+ · /.test(value))return message(value)
  return value.split('\n').map((line,index)=>{
    if(index===0)return line.replace(/^Draft (\d+) · (\w+) · /,(_,n,route)=>'草案 '+n+' · '+t('chef.route.'+route)+' · ')
    if(line==='00 · Grill Me · Owner confirmed')return '00 · Grill Me · 负责人已确认'
    if(line==='00 · Grill Me · Owner input required in Overview before launch')return '00 · Grill Me · 启动前需要负责人在概览中确认'
    const settings=/^Run settings · (supervised|balanced|autonomous) · planning (\d+) min · build (\d+) min · checks (\d+) min · active work (\d+) min$/.exec(line)
    if(settings)return '运行设置 · '+t('control.'+settings[1])+' · 规划 '+settings[2]+' 分钟 · 构建 '+settings[3]+' 分钟 · 检查 '+settings[4]+' 分钟 · 总工作时间 '+settings[5]+' 分钟'
    const route=/^Model source: (.+) · Effort: (\S+) · Effort source: (.+)$/.exec(line)
    if(route){
      const label=(name:string)=>{
        const source=Object.entries(routeLabels).find(([,text])=>text===name)?.[0]
        return source?t('routing.'+source):name
      }
      return '模型来源 · '+label(route[1])+' · 推理强度 · '+(route[2]==='default'?t('chef.modelDefault'):fieldText(route[2]))+' · 强度来源 · '+label(route[3])
    }
    const skills=/^Primary: (.+) · Supporting: (.+)$/.exec(line)
    if(skills)return '主技能 · '+(skills[1]==='Built-in instructions'?'内置指令':skills[1])+' · 辅助技能 · '+(skills[2]==='None'?'无':skills[2])
    if(line.startsWith('Required check: '))return '必要检查 · '+instruction(line.slice('Required check: '.length))
    const step=/^([\w-]+) · (.+?) · (?:(after [\w, -]+|ready at start) · )?([\w-]+) · (\S+|model needed)$/.exec(line)
    if(step)return [step[1],planText(step[2]),step[3]?.replace(/^after /,'前置步骤 ').replace(/^ready at start$/,'可立即开始'),roleName(step[4]),step[5]==='model needed'?'需要选择模型':step[5]].filter(Boolean).join(' · ')
    return message(brief(line))
  }).join('\n')
}
