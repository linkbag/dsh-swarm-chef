import { roleName, planText } from './workflow-i18n'
import type { ChefStep } from '../src/chef/types'
import { dependencyWaves } from './flow-layout'
import { useT } from './locale'

// Old proposals were strictly sequential. An explicit empty list in a new
// proposal is a root, even if a different root appears earlier in the list.
export function predecessors(steps: ChefStep[], index: number): string[] {
  return steps[index].after ?? (index === 0 ? [] : [steps[index - 1].id])
}

const stride = 139
const width = 115
const height = 49
const gap = 9

export function draftLayout(steps: ChefStep[]) {
  const rows = steps.map((step, index) => ({ id: step.id, step, index, blockedBy: predecessors(steps, index) }))
  const { byRank, ranks } = dependencyWaves(rows)
  const lanes = Math.max(1, ...ranks.map(rank => byRank.get(rank)!.length))
  const canvasWidth = Math.max(1, ranks.length * stride - (stride - width))
  const canvasHeight = lanes * (height + gap) - gap
  const nodes = ranks.flatMap(rank => {
    const wave = byRank.get(rank)!
    return wave.map((row, lane) => ({
      ...row, rank, x: rank * stride, y: (lane + (lanes - wave.length) / 2) * (height + gap),
    }))
  })
  const graph = new Map(nodes.map(node => [node.id, node]))
  const edges = nodes.flatMap(to => to.blockedBy.flatMap(id => {
    const from = graph.get(id)
    if (!from) return []
    const x = from.x + width
    const y = from.y + height / 2
    const end = to.y + height / 2
    // Long dependencies use a separate lane above intermediate columns.
    const d = from.rank + 1 === to.rank
      ? `M ${x} ${y} C ${x + 14} ${y} ${to.x - 14} ${end} ${to.x} ${end}`
      : `M ${x} ${y} h 10 V -7 H ${to.x - 10} V ${end} H ${to.x}`
    return [{ from: from.id, to: to.id, d }]
  }))
  return { nodes, edges, canvasWidth, canvasHeight, lanes }
}

/** A navigation aid only. The host owns the graph, dependencies and approvals. */
export function DraftPath({ steps, show }: { steps: ChefStep[]; show: (id: string) => void }): JSX.Element {
  const t = useT()
  const layout = draftLayout(steps)
  return <div className="dsh-chef-path" role="group" aria-label={t('adaptive.path')}>
    <div className="dsh-chef-map" style={{ minWidth: layout.canvasWidth, height: layout.canvasHeight }}>
      <svg aria-hidden="true" viewBox={`0 0 ${layout.canvasWidth} ${layout.canvasHeight}`} preserveAspectRatio="none">
        {layout.edges.map(edge =>
          <path key={edge.from + '/' + edge.to} d={edge.d} vectorEffect="non-scaling-stroke" />)}
      </svg>
      {layout.nodes.map(node => {
        const { step, index } = node
        const name = t('adaptive.kind.' + (step.kind ?? step.id))
        const numbers = node.blockedBy.map(id => steps.findIndex(entry => entry.id === id) + 1).filter(Boolean)
        const dependencies = numbers.length ? t('adaptive.follows', { names: numbers.join(', ') }) : t('adaptive.root')
        const label = [index + 1, planText(step.title), roleName(step.role.value), dependencies].join(' · ')
        return <button type="button" key={step.id} aria-label={label} title={label}
          data-kind={step.kind ?? step.id} data-connected={node.blockedBy.length > 0}
          style={{ top: node.y, left: node.x / layout.canvasWidth * 100 + '%', width: width / layout.canvasWidth * 100 + '%', height }}
          onClick={() => show(step.id)}>
          <strong><span>{String(index + 1).padStart(2, '0')}</span>{name.startsWith('adaptive.kind.') ? step.title : name}</strong>
          <small>{step.kind && step.kind !== step.id ? planText(step.title) : roleName(step.role.value)}</small>
        </button>
      })}
    </div>
  </div>
}
