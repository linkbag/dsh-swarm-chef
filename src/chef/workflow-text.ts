import type { ChefStep, Workflow, Kind } from './types.js'

type Step = Pick<ChefStep, 'title' | 'instructions' | 'evidence'> & { methods?: string[] }
type Template = { why: string; review: Step } & Partial<Record<Kind,Step>>

// A shortcut that writes the expected state can hide a broken user journey.
const userPath = 'For an interactive app, use ordinary controls in a real browser when available. Verify the visible result during the interaction. If persistence is promised, earn or change data through those controls, reload or reopen and confirm it survives without test hooks or injected state.'
const reviewPath = userPath + ' Separate checks that used internal helpers from user-facing evidence. Report skipped paths and any mismatch explicitly.'

// Instructions and required evidence belong to the host. A recommendation
// can select from available methods, never replace this acceptance contract.
export const templates: Record<Workflow, Template> = {
  investigate: {
    why: 'Examine the evidence and return a diagnosis without an implementation step.',
    review: { title:'Review the findings', instructions:'Compare the proposed explanation to the evidence. Identify alternatives and remaining unknowns without modifying files.', evidence:'Report supported findings and the next decision. Do not implement changes.' },
  },
  create: {
    why: 'Agree on the first runnable user journey before building its smallest useful version.',
    plan: {
      title: 'Define the first working slice',
      instructions: 'Inspect the starting directory. Define one user journey, its public interface, data lifecycle, success state and exclusions. Describe an interaction for a UI, or a sample call for a library. Order the work so the first milestone can be launched and exercised end to end. Flag unresolved product decisions.',
      evidence: 'A runnable example, one invalid input and the expected outcomes for both.',
      methods: ['codebase-design'],
    },
    build: {
      title: 'Build a runnable first version',
      instructions: 'Use the agreed stack and conventions. Establish a runnable path through the actual entry point early. For an interactive app, get the first input and visible response working before expanding subsystems. Smoke-test that path, report the checkpoint, then finish all approved requirements and error handling. Include reproducible setup and a focused test at the public interface. ' + userPath,
      evidence: 'Show clean startup, a successful operation, invalid input handling and persistence after restart if promised.',
      methods: ['tdd'],
    },
    review: {
      title: 'Verify a clean start',
      instructions: 'Check that the entry point exists. Launch it using the documented steps with fresh test data. Check error handling, accessibility and anything still needed for a clean installation. ' + reviewPath,
      evidence: 'Report setup steps, expected and observed outcomes, skipped environments and release blockers.',
    },
  },
  feature: {
    why: 'Trace the existing behavior, deliver a compatible change and check that nearby paths still work.',
    plan: {
      title: 'Map existing behavior',
      instructions: 'Follow the affected action from the public interface to its state owner. Note current conventions, relevant callers, existing failures, compatibility constraints and the smallest testable change.',
      evidence: 'Identify the current behavior, a concrete new acceptance example and one existing behavior to preserve.',
      methods: ['codebase-design'],
    },
    build: {
      title: 'Implement the requested behavior',
      instructions: 'Use existing components and conventions. Demonstrate the missing behavior at the agreed boundary, then implement the smallest compatible change. Exercise repeated actions or error paths where relevant. ' + userPath,
      evidence: 'Provide the failing and passing acceptance check and a regression result for the existing path.',
      methods: ['tdd'],
    },
    review: {
      title: 'Check compatibility',
      instructions: 'Trace the change against the original request. Independently exercise the new path, an existing control case and the relevant edge case. Inspect state after repeated input when applicable. ' + reviewPath,
      evidence: 'Show the observed user result, preserved behavior, any data or accessibility risks and how to revert.',
    },
  },
  bug: {
    why: 'Establish a repeatable failure and its cause before changing behavior. Replay the same case afterward.',
    plan: {
      title: 'Reproduce the defect',
      instructions: 'Reproduce safely using synthetic inputs. Minimize the failing sequence and compare it with a working control. Trace the cause. Stop and report the missing evidence if the cause cannot be established.',
      evidence: 'Give the exact reproduction, expected and observed results, frequency if intermittent, and evidence for the cause.',
      methods: ['diagnosing-bugs', 'systematic-debugging'],
    },
    build: {
      title: 'Repair the cause',
      instructions: 'Require the reproduction and causal evidence before editing. Make the original failure a regression check, show it fail on the baseline, then fix only the cause. Keep public behavior outside the fix intact.',
      evidence: 'Show a failing baseline and passing candidate for the same check, plus the working control.',
      methods: ['tdd'],
    },
    review: {
      title: 'Replay the failure independently',
      instructions: 'Repeat the original timing and inputs on the candidate. Try an adjacent counterexample. For a retry, include a late response and inspect actual side effects such as job and file counts.',
      evidence: 'Record the replay result, side effects, normal control and any remaining reproduction rate.',
    },
  },
  optimize: {
    why: 'Establish a comparable baseline, change one measured cause and confirm output equivalence.',
    plan: {
      title: 'Measure the baseline',
      instructions: 'Fix the representative workload, build, warm-up, environment and sample count. Profile the suspected bottleneck and identify the target metric, threshold and correctness guardrails. Flag an undefined target.',
      evidence: 'Provide reproducible benchmark conditions, baseline samples, the expensive path and the intended improvement.',
      methods: ['diagnosing-bugs', 'systematic-debugging'],
    },
    build: {
      title: 'Optimize one measured cause',
      instructions: 'Use the agreed target and profile evidence. Change one bottleneck, keep the workload and checks intact, and compare equivalent runs. Avoid unrelated rewrites.',
      evidence: 'Report baseline and candidate samples, elapsed time, memory impact and a correctness comparison.',
    },
    review: {
      title: 'Repeat the benchmark',
      instructions: 'Repeat paired measurements under comparable conditions without competing jobs. Compare results and ordering, variance, startup and memory. Identify noise or regressions that undermine the claim.',
      evidence: 'Report sample counts, distributions, output equivalence and whether the measured change meets the agreed target.',
    },
  },
  refactor: {
    why: 'Protect current behavior, simplify ownership and check each caller after migration.',
    plan: {
      title: 'Identify the behavior to preserve',
      instructions: 'Map callers and the current state owner. Compare two possible boundaries, choose the smaller migration and describe the required behavior and rollback path.',
      evidence: 'List affected callers, one ownership decision and examples characterizing existing behavior.',
      methods: ['codebase-design'],
    },
    build: {
      title: 'Migrate callers incrementally',
      instructions: 'Add characterization coverage first. Move one caller at a time, rerun the same checks and remove the obsolete path only after its remaining uses are accounted for. Exclude new features.',
      evidence: 'Show unchanged behavior before and after, callers migrated and any intentional compatibility path.',
      methods: ['tdd'],
    },
    review: {
      title: 'Check behavior and ownership',
      instructions: 'Look for abandoned callers, duplicate ownership, altered public behavior and migration gaps. Independently repeat the characterization checks.',
      evidence: 'Report before and after observations, remaining references, interface simplification and rollback risks.',
    },
  },
  small: {
    why: 'A small change can stay in chat. Start this short plan only if you want tracking and a fresh review.',
    build: {
      title: 'Make one focused edit',
      instructions: 'Inspect the current state, make only the requested edit and run the nearest relevant check. Report if this requires a wider change.',
      evidence: 'Show the small diff and the targeted check or exact rendered result.',
    },
    review: {
      title: 'Check the focused diff',
      instructions: 'Compare the complete diff with the request. Verify the result and confirm that unrelated content and behavior are unchanged.',
      evidence: 'Identify changed files, the observed result and any unintended changes.',
    },
  },
}

export const extra: Partial<Record<Kind,Step>> = {
  plan: {
    title:'Define the scope', instructions:'Inspect the relevant files and constraints. Specify the questions to resolve and the smallest checks that would answer them. Do not change any files.',
    evidence:'Report the scope, known constraints, open questions and reproducible checks for the next step.',
  },
  investigate: {
    title:'Examine existing behavior', instructions:'Inspect the actual project and relevant evidence. Identify a falsifiable hypothesis, affected interfaces, counterexamples and unknowns. Do not edit or implement.',
    evidence:'Give reproducible observations, locations and limitations. Distinguish facts from hypotheses.',
  },
  verify: {
    title:'Verify independently', instructions:'Repeat the acceptance path independently with fresh inputs. Try to disprove the reported result. Check actual artifacts and outputs. ' + reviewPath,
    evidence:'Show the starting state, actions, expected and observed results, including any unavailable environment.',
  },
  visual: {
    title:'Inspect the visual experience', instructions:'Use actual rendered views at representative sizes. Look through the whole interaction, including transitions and failure states. Pixel counts and geometry checks alone cannot prove visual quality. Without image inspection mark UNVERIFIED.',
    evidence:'Identify the views inspected and what was visible. Give capture locations and reproduction steps for any issue.',
  },
}
