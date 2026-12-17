#!/bin/zsh
# Default action is a temporary offline-model rehearsal. No ordinary profile edits.
set -eu
cd "${0:A:h}"
export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$HOME/Library/pnpm:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'const [a,b,c] = process.versions.node.split(".").map(Number); process.exit(a>24 || a===24 && (b>22 || b===22 && c>=3) ? 0 : 1)' ; then
  print 'Swarm Chef needs Node 24.22.3 or newer.'
  exit 1
fi
cli="${DSH_CLI:-}"
if [[ -z "$cli" ]]; then
  for candidate in "$HOME"/.npm/_npx/*/node_modules/@deepseek-ai/dsh/lib/bin.js(Nom); do
    if node -e 'process.exit(require(process.argv[1]).version === "0.3.0-rc.2" ? 0 : 1)' "${candidate:h:h}/package.json"; then
      cli=$candidate
      break
    fi
  done
fi
if [[ -z "$cli" && -x "${commands[dsh]:-}" ]]; then
  cli="${commands[dsh]:A}"
fi
if [[ ! -f "$cli" ]]; then
  print 'No compatible DSH CLI found. Set DSH_CLI to the installed dsh/lib/bin.js path.'
  exit 1
fi
skill="$HOME/.dsh/skills/tdd"
tdd=()
if [[ -f "$skill/SKILL.md" && -f "$skill/tests.md" && -f "$skill/mocking.md" && -f "$skill/agents/openai.yaml" ]]; then
  tdd=(--tdd "$skill")
fi
case "${1:-}" in
  --install|--remove)
    package="$PWD/../dsh-swarm-chef-0.4.3.tgz"
    if [[ "$1" == --install ]]; then
      if [[ ! -f "$package" ]]; then print 'Keep the built tarball next to this folder.'; exit 1; fi
      exec node "$cli" plugin --profile web add "$package"
    fi
    exec node "$cli" plugin --profile web remove dsh-swarm-chef
    ;;
  --check)
    if (( ${#tdd} )); then
      exec node scripts/preview-local.mjs --dsh "$cli" "${tdd[@]}" --check --exercise
    fi
    exec node scripts/preview-local.mjs --dsh "$cli" --check
    ;;
  ''|--no-open)
    print 'Swarm Chef  ·  local rehearsal'
    print 'Send “Hello” to the Rehearsal model, open the Swarm Chef tab and try Bug fix.'
    print 'The simulated model does not change code. Stop with Control-C to remove the preview.'
    open=()
    if [[ -z "${1:-}" ]]; then open=(--open); fi
    exec node scripts/preview-local.mjs --dsh "$cli" "${tdd[@]}" --demo "${open[@]}"
    ;;
  *) print 'Use no arguments for the rehearsal, or --check, --install or --remove.'; exit 1;;
esac
