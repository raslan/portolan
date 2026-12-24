#!/bin/sh
# Scans for secrets. Without arguments it covers the whole history; --staged covers the next commit.
exec docker run --rm --network none --user "$(id -u):$(id -g)" \
  --volume "$PWD:/repo:ro" --workdir /repo \
  zricethezav/gitleaks:v8.30.1 git --redact --no-banner --log-level warn --verbose "$@"
