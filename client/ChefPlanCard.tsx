import { proposalMessage } from './messages'
import { useT } from './locale'

interface Block { content?: ReadonlyArray<{ type: string; text?: string }>; isError?: boolean }

/** A historical proposal never claims that the current run has started or finished. */
export function ChefPlanCard({ block }: { block: Block }): JSX.Element {
  const t = useT()
  const text = block.content?.filter(row => row.type === 'text').map(row => row.text).join('\n')
  return <section className="dsh-chef-proposal" data-error={!!block.isError}>
    <strong>Swarm Chef · {t(block.isError ? 'adaptive.noDraft' : text ? 'adaptive.proposed' : 'adaptive.planning')}</strong>
    {text && <div>{proposalMessage(text)}</div>}
  </section>
}
