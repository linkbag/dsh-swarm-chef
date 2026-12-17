// Reference metadata only. Never used as executable instructions.
export const library = [
  {
    "id": "grill-with-docs",
    "author": "Matt Pocock",
    "section": "Decide the scope",
    "summary": "Turns open decisions into short rounds of questions with recommended answers. Resolves facts from the repo and records terminology and architecture decisions as you agree.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/grill-with-docs/SKILL.md"
  },
  {
    "id": "grill-me",
    "author": "Matt Pocock",
    "section": "Decide the scope",
    "summary": "Challenges an idea by asking the questions whose prerequisites are known, then recomputing the next round from the answers.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/productivity/grill-me/SKILL.md"
  },
  {
    "id": "brainstorming",
    "author": "Superpowers",
    "section": "Decide the scope",
    "summary": "Explores intent, compares approaches and asks you to select or approve a design before implementation.",
    "url": "https://github.com/obra/superpowers/blob/main/skills/brainstorming/SKILL.md"
  },
  {
    "id": "triage",
    "author": "Matt Pocock",
    "section": "Decide the scope",
    "summary": "Classifies a report, verifies it where possible, flags missing detail and routes it to a human or a prepared agent brief.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/triage/SKILL.md"
  },
  {
    "id": "to-spec",
    "author": "Matt Pocock",
    "section": "Decide the scope",
    "summary": "Synthesizes a settled conversation into user stories, decisions, tests and exclusions. It assumes the interview is complete.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/to-spec/SKILL.md"
  },
  {
    "id": "to-tickets",
    "author": "Matt Pocock",
    "section": "Decide the scope",
    "summary": "Splits a spec into independently demonstrable changes, with explicit dependencies. For broad migrations it can add the new interface, migrate callers and then retire the old one.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/to-tickets/SKILL.md"
  },
  {
    "id": "setup-matt-pocock-skills",
    "author": "Matt Pocock",
    "section": "Decide the scope",
    "summary": "Configures tracker, labels, glossary and decision-record conventions for the engineering skills.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/setup-matt-pocock-skills/SKILL.md"
  },
  {
    "id": "prototype",
    "author": "Matt Pocock",
    "section": "Design the change",
    "summary": "Builds disposable code to settle a specific uncertainty, such as a state transition or the usability of alternative layouts.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/prototype/SKILL.md"
  },
  {
    "id": "impeccable",
    "author": "Impeccable",
    "section": "Design the change",
    "summary": "Captures product context and visual conventions. Use shape to plan the interaction, critique to evaluate usability, audit to find implementation problems and polish to finish.",
    "url": "https://github.com/pbakaus/impeccable/blob/main/.dsh/skills/impeccable/SKILL.md"
  },
  {
    "id": "frontend-design",
    "author": "Anthropic",
    "section": "Design the change",
    "summary": "Directs a distinctive visual concept through typography, layout, color and motion while building or reworking UI.",
    "url": "https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md"
  },
  {
    "id": "web-design-guidelines",
    "author": "Vercel",
    "section": "Design the change",
    "summary": "Reviews specified UI files against Vercel’s web interface guidance, including interactions and accessibility.",
    "url": "https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md"
  },
  {
    "id": "vercel-react-best-practices",
    "author": "Vercel",
    "section": "Design the change",
    "summary": "Guides data fetching, bundle size, rendering and other performance choices in React and Next.js.",
    "url": "https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/SKILL.md"
  },
  {
    "id": "architect",
    "author": "Lauren Tan · pstack",
    "section": "Design the change",
    "summary": "Traces affected systems, sketches two interface and ownership designs, then chooses the one with clearer state ownership and simpler callers.",
    "url": "https://github.com/cursor/plugins/blob/main/pstack/skills/architect/SKILL.md"
  },
  {
    "id": "codebase-design",
    "author": "Matt Pocock",
    "section": "Design the change",
    "summary": "Defines how to hide significant behavior behind a small interface and test it through that boundary.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/codebase-design/SKILL.md"
  },
  {
    "id": "improve-codebase-architecture",
    "author": "Matt Pocock",
    "section": "Design the change",
    "summary": "Finds modules that expose too many details, produces a visual report of candidates and discusses the one you select.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/improve-codebase-architecture/SKILL.md"
  },
  {
    "id": "poteto-mode",
    "author": "Lauren Tan · pstack",
    "section": "Assign and coordinate",
    "summary": "Selects a playbook for a feature, investigation, bug, performance problem or delivery task and coordinates the supporting skills.",
    "url": "https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/SKILL.md"
  },
  {
    "id": "subagent-driven-development",
    "author": "Superpowers",
    "section": "Assign and coordinate",
    "summary": "Starts a fresh implementer per task, reviews the task against requirements and code quality, then reviews the full branch. Its implementation steps are serial.",
    "url": "https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md"
  },
  {
    "id": "implement-spec",
    "author": "Matt Pocock",
    "section": "Assign and coordinate",
    "summary": "Schedules unblocked tickets in fresh worktrees and merges them into an integration branch. Finishes with review and cleanup.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/implement-spec/SKILL.md"
  },
  {
    "id": "dispatching-parallel-agents",
    "author": "Superpowers",
    "section": "Assign and coordinate",
    "summary": "Assigns independent investigations to separate agents, each with a narrow question and just the context it needs.",
    "url": "https://github.com/obra/superpowers/blob/main/skills/dispatching-parallel-agents/SKILL.md"
  },
  {
    "id": "using-git-worktrees",
    "author": "Superpowers",
    "section": "Assign and coordinate",
    "summary": "Checks for existing isolation, then creates a separate checkout when needed and verifies the starting state.",
    "url": "https://github.com/obra/superpowers/blob/main/skills/using-git-worktrees/SKILL.md"
  },
  {
    "id": "swarm",
    "author": "Lauren Tan · pstack",
    "section": "Assign and coordinate",
    "summary": "Partitions one goal into independent coverage areas or competing attempts. Demands evidence from each worker and consolidates results, including gaps.",
    "url": "https://github.com/cursor/plugins/blob/main/pstack/skills/swarm/SKILL.md"
  },
  {
    "id": "arena",
    "author": "Lauren Tan · pstack",
    "section": "Assign and coordinate",
    "summary": "Gives several agents the same brief. A judge uses a separate rubric to compare candidates, chooses a base, incorporates useful ideas and verifies the result.",
    "url": "https://github.com/cursor/plugins/blob/main/pstack/skills/arena/SKILL.md"
  },
  {
    "id": "handoff",
    "author": "Matt Pocock",
    "section": "Assign and coordinate",
    "summary": "Writes a dated summary for a fresh agent, links existing artifacts, suggests next skills and warns the reader to recheck changing state.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md"
  },
  {
    "id": "writing-plans",
    "author": "Superpowers",
    "section": "Assign and coordinate",
    "summary": "Turns a settled specification into small implementation tasks with exact files, interfaces and tests for a fresh implementer.",
    "url": "https://github.com/obra/superpowers/blob/main/skills/writing-plans/SKILL.md"
  },
  {
    "id": "tdd",
    "author": "Matt Pocock",
    "section": "Implement and debug",
    "summary": "Agrees on a public behavior to test, runs one failing example, implements just enough to pass, then refactors before the next example.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/tdd/SKILL.md"
  },
  {
    "id": "implement",
    "author": "Matt Pocock",
    "section": "Implement and debug",
    "summary": "Reads a ticket or specification, uses test-first work where appropriate, runs checks, commits and requests code review.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/implement/SKILL.md"
  },
  {
    "id": "diagnosing-bugs",
    "author": "Matt Pocock",
    "section": "Implement and debug",
    "summary": "Builds a failing loop, minimizes it, tests hypotheses with instrumentation, fixes the cause and adds regression coverage.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/diagnosing-bugs/SKILL.md"
  },
  {
    "id": "systematic-debugging",
    "author": "Superpowers",
    "section": "Implement and debug",
    "summary": "Traces a failure to its source, compares working and failing paths, tests one explanation and verifies the repair.",
    "url": "https://github.com/obra/superpowers/blob/main/skills/systematic-debugging/SKILL.md"
  },
  {
    "id": "create-verification-skill",
    "author": "Lauren Tan · pstack",
    "section": "Verify the product",
    "summary": "Generates a repo-specific procedure and a map of user journeys. It covers launch, fixtures, actions, visible outcomes, side effects, evidence and cleanup. The generated procedure is itself tested.",
    "url": "https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md"
  },
  {
    "id": "maintain-verification-skill",
    "author": "Lauren Tan · pstack",
    "section": "Verify the product",
    "summary": "Compares the feature map with current code and a live run, then proposes corrections supported by evidence.",
    "url": "https://github.com/cursor/plugins/blob/main/pstack/skills/maintain-verification-skill/SKILL.md"
  },
  {
    "id": "verification-before-completion",
    "author": "Superpowers",
    "section": "Verify the product",
    "summary": "Requires a fresh command, its completed result and a check that the evidence supports the proposed success claim.",
    "url": "https://github.com/obra/superpowers/blob/main/skills/verification-before-completion/SKILL.md"
  },
  {
    "id": "playwright-cli",
    "author": "Microsoft",
    "section": "Verify the product",
    "summary": "Gives an agent browser controls to inspect state, interact with the page, reproduce paths and capture evidence.",
    "url": "https://github.com/microsoft/playwright-cli/blob/main/skills/playwright-cli/SKILL.md"
  },
  {
    "id": "qa-only",
    "author": "gstack",
    "section": "Verify the product",
    "summary": "Exercises the product and records reproducible issues while leaving product code and tests untouched. The sibling qa workflow can make repairs.",
    "url": "https://github.com/garrytan/gstack/blob/main/qa-only/SKILL.md"
  },
  {
    "id": "code-review",
    "author": "Matt Pocock",
    "section": "Review and release",
    "summary": "Reviews a fixed diff on two independent axes. One checks behavior against the originating spec. Another checks repository standards and maintainability.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/code-review/SKILL.md"
  },
  {
    "id": "interrogate",
    "author": "Lauren Tan · pstack",
    "section": "Review and release",
    "summary": "Challenges the change in separate workspaces, reruns proposed counterexamples and keeps reproducible violations of the intended behavior.",
    "url": "https://github.com/cursor/plugins/blob/main/pstack/skills/interrogate/SKILL.md"
  },
  {
    "id": "review",
    "author": "gstack",
    "section": "Review and release",
    "summary": "gstack inspects a diff for failures that could survive the test suite. The workflow has its own tooling and can involve extra reviewers.",
    "url": "https://github.com/garrytan/gstack/blob/main/review/SKILL.md"
  },
  {
    "id": "code-review-and-quality",
    "author": "Addy Osmani",
    "section": "Review and release",
    "summary": "Reviews correctness, simplicity and other engineering concerns, and separates blocking issues from optional refinements.",
    "url": "https://github.com/addyosmani/agent-skills/blob/main/skills/code-review-and-quality/SKILL.md"
  },
  {
    "id": "receiving-code-review",
    "author": "Superpowers",
    "section": "Review and release",
    "summary": "Restates feedback, checks the technical claim against the actual code and resolves each valid point with verification.",
    "url": "https://github.com/obra/superpowers/blob/main/skills/receiving-code-review/SKILL.md"
  },
  {
    "id": "pr",
    "author": "Matt Pocock",
    "section": "Review and release",
    "summary": "Structures a pull request description around a small visual explanation, before/after evidence and what a rollback would involve.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/pr/SKILL.md"
  },
  {
    "id": "correct",
    "author": "Lauren Tan · pstack",
    "section": "Improve the next run",
    "summary": "Groups mistakes that recur, then seeks a structural fix, type constraint, lint rule or test. Replays the original failure to prove the prevention works.",
    "url": "https://github.com/cursor/plugins/blob/main/pstack/skills/correct/SKILL.md"
  },
  {
    "id": "retro",
    "author": "Matt Pocock",
    "section": "Improve the next run",
    "summary": "Inspects where a session lost time or needed correction and proposes improvements to navigation, checks, instructions and tooling.",
    "url": "https://github.com/mattpocock/skills/blob/main/skills/engineering/retro/SKILL.md"
  },
  {
    "id": "ce-compound",
    "author": "Compound Engineering",
    "section": "Improve the next run",
    "summary": "Turns a verified solution into a durable check or a searchable note on symptoms, root cause, failed approaches, repair and prevention.",
    "url": "https://github.com/EveryInc/compound-engineering-plugin/blob/main/skills/ce-compound/SKILL.md"
  },
  {
    "id": "skill-creator",
    "author": "Anthropic",
    "section": "Improve the next run",
    "summary": "Drafts a skill and builds test prompts, baseline comparisons and evaluation criteria. It can also refine when the skill activates.",
    "url": "https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md"
  },
  {
    "id": "no-prose",
    "author": "Lauren Tan · pstack",
    "section": "Improve the next run",
    "summary": "Audits agent instructions, moves enforceable rules into checks and compares behavior with and without the remaining text.",
    "url": "https://github.com/cursor/plugins/blob/main/pstack/skills/no-prose/SKILL.md"
  },
  {
    "id": "unslop",
    "author": "Lauren Tan · pstack",
    "section": "Improve the next run",
    "summary": "Edits repetitive or formulaic prose while preserving intended meaning and tone.",
    "url": "https://github.com/cursor/plugins/blob/main/pstack/skills/unslop/SKILL.md"
  }
]
