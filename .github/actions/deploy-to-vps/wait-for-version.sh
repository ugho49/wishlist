#!/bin/bash
# Waits until a version is the only one that answers a public health check.
# Usage: wait-for-version.sh <health-url> <version>
set -euo pipefail

HEALTH_URL=$1
VERSION=$2

# The containers are replaced one after the other, and any of them can answer. Requests sent together
# reach them all, where a single one could keep reaching the same.
REQUESTS=10
# About 30 seconds without the previous version: it would be back if the new one had been rolled back.
NEEDED=6
TRIES=60

ANSWERS=$(mktemp -d)
trap 'rm -rf "$ANSWERS"' EXIT

in_a_row=0
seen=""
for _ in $(seq 1 "$TRIES"); do
  rm -f "$ANSWERS"/*
  for i in $(seq 1 "$REQUESTS"); do
    curl -s --max-time 5 -o "$ANSWERS/$i" "$HEALTH_URL" &
  done
  wait

  now=$(cat "$ANSWERS"/* 2> /dev/null | jq -r '.version // "without a version"' 2> /dev/null | sort | uniq -c | xargs || true)
  if [ "$now" != "$seen" ]; then
    echo "Answers: ${now:-none}"
    seen=$now
  fi

  if jq -es --arg version "$VERSION" --argjson requests "$REQUESTS" \
    'length == $requests and all(.status == "ok" and .version == $version)' "$ANSWERS"/* > /dev/null 2>&1; then
    in_a_row=$((in_a_row + 1))
    if [ "$in_a_row" -eq "$NEEDED" ]; then
      echo "Version ${VERSION} is running everywhere"
      exit 0
    fi
  else
    in_a_row=0
  fi
  sleep 5
done

echo "::error::Version ${VERSION} is not the only one to answer after 5 minutes. Last answers: ${seen:-none}"
echo "An older version in the answers means that a new container did not start: see its logs in Dokploy."
exit 1
