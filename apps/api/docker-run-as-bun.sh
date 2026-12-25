#!/bin/sh
# The container starts as root only for the time of this script, then the API runs as `bun`, a user without rights.
set -e

# The Firebase key is mounted from the server, possibly readable by root alone: the API then gets its own copy.
FIREBASE_KEY="${FIREBASE_SERVICE_ACCOUNT_KEY_PATH:-/app/apps/api/firebase/firebase-config.json}"
if [ -f "$FIREBASE_KEY" ] && ! su-exec bun test -r "$FIREBASE_KEY"; then
  install -o bun -g bun -m 400 "$FIREBASE_KEY" /run/firebase-config.json
  export FIREBASE_SERVICE_ACCOUNT_KEY_PATH=/run/firebase-config.json
fi

exec su-exec bun "$@"
