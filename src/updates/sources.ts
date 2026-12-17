import type { Source } from './types.js'

// Only this reviewed list can introduce a repository, branch or skill root.
// The client catalog and stored manifests are never input to URL construction.
function skill(repo: string, id: string, dir: string, referenceOnly = false): Source {
  return Object.freeze({ id, repo, branch: 'main', path: dir + '/SKILL.md', ...(referenceOnly ? { referenceOnly } : {}) })
}
function group(repo: string, root: string, names: string[]) {
  return names.map(id => skill(repo, id, root + '/' + id))
}

const matt = 'mattpocock/skills'
export const sources: readonly Source[] = Object.freeze([
  ...group(matt, 'skills/engineering', [
    'triage', 'to-spec', 'to-tickets', 'setup-matt-pocock-skills', 'prototype', 'codebase-design',
    'improve-codebase-architecture', 'implement-spec', 'tdd', 'implement', 'diagnosing-bugs',
    'code-review', 'pr', 'retro',
  ]),
  skill(matt, 'handoff', 'skills/productivity/handoff'),
  skill(matt, 'grill-with-docs', 'skills/engineering/grill-with-docs', true),
  skill(matt, 'grill-me', 'skills/productivity/grill-me', true),
  ...group('cursor/plugins', 'pstack/skills', [
    'architect', 'poteto-mode', 'swarm', 'arena', 'create-verification-skill',
    'maintain-verification-skill', 'interrogate', 'correct', 'no-prose', 'unslop',
  ]),
  ...group('obra/superpowers', 'skills', [
    'brainstorming', 'subagent-driven-development', 'dispatching-parallel-agents', 'using-git-worktrees',
    'writing-plans', 'systematic-debugging', 'verification-before-completion', 'receiving-code-review',
  ]),
  ...group('anthropics/skills', 'skills', ['frontend-design', 'skill-creator']),
  skill('pbakaus/impeccable', 'impeccable', '.dsh/skills/impeccable'),
  skill('vercel-labs/agent-skills', 'web-design-guidelines', 'skills/web-design-guidelines'),
  skill('vercel-labs/agent-skills', 'vercel-react-best-practices', 'skills/react-best-practices'),
  skill('microsoft/playwright-cli', 'playwright-cli', 'skills/playwright-cli'),
  skill('garrytan/gstack', 'qa-only', 'qa-only', true),
  skill('garrytan/gstack', 'review', 'review', true),
  skill('addyosmani/agent-skills', 'code-review-and-quality', 'skills/code-review-and-quality'),
  skill('EveryInc/compound-engineering-plugin', 'ce-compound', 'skills/ce-compound'),
])

/** Relative file names inside the reviewed root, shared by local and remote scans. */
export function validPath(path: string): boolean {
  if (typeof path !== 'string' || path.length > 1024) return false
  const parts = path.split('/')
  return parts.length <= 13 && parts.every(part =>
    /^[a-zA-Z0-9_][a-zA-Z0-9._ -]{0,219}$/.test(part) && !/[. ]$/.test(part))
}
