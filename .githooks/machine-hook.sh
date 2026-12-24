# This repository sets its own core.hooksPath, which hides the machine's global hooks.
# Run the global hook of the same name first, so they keep working here.
run_machine_hook() {
  name="$1"
  shift
  folder="$(git config --global --type=path core.hooksPath || true)"
  if [ -n "$folder" ] && [ -x "$folder/$name" ]; then
    "$folder/$name" "$@"
  fi
}
