import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

// Staged only by preview-local --demo in its throwaway profile. Never packed.
export function stageDemo(profile, fromCli) {
  const dir = join(profile, 'node_modules', 'dsh-chef-demo')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'dsh-chef-demo', private: true, type: 'module', main: 'index.js' }))
  const moduleUrl = JSON.stringify(pathToFileURL(fromCli.resolve('@deepseek-ai/dsh-llm')).href)
  writeFileSync(join(dir, 'index.js'), 'import { LlmAdapter } from ' + moduleUrl + '\n' + adapter)
  writeFileSync(join(profile, 'cordis.patch.yml'), [
    '- insert:', '    - id: chef-demo', '      name: dsh-chef-demo',
    '- id: agent-default-model', '  config:', '    provider: chef-demo', '    model: rehearsal',
  ].join('\n') + '\n')
  console.log('The rehearsal model is simulated. It returns sample handoffs and never edits the project.')
}
const adapter = `
export const inject = ['llm']
export const name = 'dsh-chef-demo'
class Rehearsal extends LlmAdapter {
  async listModels(provider) { return [{provider, id: 'rehearsal', name: 'Rehearsal · simulated', context: { contextWindow: 131072 }}] }
  async resolveModel(provider, id) { return {provider, id, name: 'Rehearsal · simulated', context: { contextWindow: 131072 }} }
  async *stream(options) {
    const recent = JSON.stringify(options.messages ?? [])
    const text = options.purpose ? 'Swarm Chef rehearsal'
      : recent.includes('## Your task') || recent.includes('## Run objective') ? 'Rehearsal only. Sample handoff for the next stage. No code changed or tests executed.'
      : 'The local rehearsal is ready. Open Swarm Chef and choose an example goal. This simulated model never edits files.'
    await new Promise(done => setTimeout(done, 750))
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'usage', usage: { inputTokens: 1, outputTokens: 1 } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}
export function apply(ctx) { ctx.llm.registerAdapter(['chef-demo'], new Rehearsal()) }
`
