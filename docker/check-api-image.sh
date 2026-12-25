#!/bin/bash
# Starts a built API image as in production, next to the test services, and waits until `GET /health` answers.
# Usage: docker/check-api-image.sh <image> <version>
set -euo pipefail

IMAGE=$1
VERSION=$2

export COMPOSE_PROJECT_NAME="wishlist-image-check"
CONTAINER="${COMPOSE_PROJECT_NAME}-api"
COMPOSE=(docker compose -f "$(dirname "$0")/docker-compose.yml")

cleanup() {
  docker rm -f "$CONTAINER" > /dev/null 2>&1 || true
  "${COMPOSE[@]}" down
}
trap cleanup EXIT

"${COMPOSE[@]}" up -d --wait db valkey

# Only what the API requires to start. A new required variable fails here: add it to the server before the merge.
docker run -d --name "$CONTAINER" --network "${COMPOSE_PROJECT_NAME}_default" \
  -e FRONTEND_BASE_URL=http://localhost:4200 \
  -e DB_HOST=db -e DB_PORT=5432 -e DB_USERNAME=service -e DB_PASSWORD=service -e DB_NAME=wishlist-api \
  -e VALKEY_HOST=valkey -e VALKEY_PORT=6379 -e VALKEY_DB=0 \
  -e SCHEDULED_JOBS_ENABLED=false \
  -e AUTH_ISSUER="Wishlist API" \
  -e AUTH_ACCESS_TOKEN_SECRET=only-for-the-image-check-only-for-the-image-check-only-for-the-check \
  -e AUTH_ACCESS_TOKEN_DURATION=15m -e AUTH_ACCESS_TOKEN_ALGORITHM=HS512 -e AUTH_REFRESH_TOKEN_DURATION=30d \
  -e GOOGLE_OAUTH_CLIENT_ID=none -e GOOGLE_OAUTH_CLIENT_SECRET=none \
  -e RESET_PASSWORD_TOKEN_DURATION_IN_MIN=15 -e EMAIL_CHANGE_VERIFICATION_TOKEN_DURATION_IN_MIN=15 \
  -e MAIL_PROVIDER=maildev \
  -e FIREBASE_BUCKET_MOCK=true \
  "$IMAGE" > /dev/null

for _ in $(seq 1 30); do
  # From inside the container: the same request as a health check of the server
  HEALTH=$(docker exec "$CONTAINER" wget -qO- -T 2 http://127.0.0.1:3000/health 2> /dev/null || true)
  if [[ "$HEALTH" == *'"status":"ok"'* && "$HEALTH" == *"\"version\":\"${VERSION}\""* ]]; then
    echo "The image starts: ${HEALTH}"
    exit 0
  fi
  if [ "$(docker inspect -f '{{.State.Running}}' "$CONTAINER")" != "true" ]; then break; fi
  sleep 1
done

echo "The image does not start. Last answer of /health: ${HEALTH:-none}"
docker logs --tail 100 "$CONTAINER"
exit 1
