
#!/usr/bin/env bash

set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

export MSYS_NO_PATHCONV=1

RUN_ID="$(date +%s)-$$"

NETWORK="stage-ci-net-${RUN_ID}"
DB_CONTAINER="stage-ci-db-${RUN_ID}"
APP_CONTAINER="stage-ci-app-${RUN_ID}"

IMAGE="${TEST_IMAGE:-stage-platform:ci-test}"

DB_NAME="stage_test"
DB_USER="stage_test"

random_secret() {
    node -e "console.log(require('node:crypto').randomBytes(24).toString('hex'))"
}

DB_ROOT_PASSWORD="$(random_secret)"
DB_PASSWORD="$(random_secret)"
JWT_SECRET="$(random_secret)"
ADMIN_PASSWORD="$(random_secret)"

ADMIN_EMAIL="admin-ci@example.com"

cleanup() {
    echo "Cleaning temporary test resources..."

    docker rm -f -v "$APP_CONTAINER" \
        >/dev/null 2>&1 || true

    docker rm -f -v "$DB_CONTAINER" \
        >/dev/null 2>&1 || true

    docker network rm "$NETWORK" \
        >/dev/null 2>&1 || true
}

trap cleanup EXIT

echo "===== 1. Docker image ====="

if [ -z "${TEST_IMAGE:-}" ]; then
    docker build -t "$IMAGE" .
fi

echo "===== 2. Isolated Docker network ====="

docker network create "$NETWORK"

echo "===== 3. Temporary MySQL database ====="

docker run -d \
    --name "$DB_CONTAINER" \
    --network "$NETWORK" \
    --network-alias db \
    -e MYSQL_ROOT_PASSWORD="$DB_ROOT_PASSWORD" \
    -e MYSQL_DATABASE="$DB_NAME" \
    -e MYSQL_USER="$DB_USER" \
    -e MYSQL_PASSWORD="$DB_PASSWORD" \
    mysql:8.4

echo "Waiting for MySQL..."

DB_READY=false

for i in $(seq 1 60); do
    if docker exec "$DB_CONTAINER" sh -c \
        'MYSQL_PWD="$MYSQL_PASSWORD" mysql \
        -h 127.0.0.1 -u "$MYSQL_USER" \
        "$MYSQL_DATABASE" -e "SELECT 1"' \
        >/dev/null 2>&1; then

        DB_READY=true
        break
    fi

    sleep 3
done

if [ "$DB_READY" != "true" ]; then
    docker logs --tail 50 "$DB_CONTAINER"
    echo "ERROR: MySQL is not ready"
    exit 1
fi

echo "MySQL is ready"

echo "===== 4. Database initialization ====="

docker exec -i "$DB_CONTAINER" sh -c \
    'MYSQL_PWD="$MYSQL_PASSWORD" mysql \
    -u "$MYSQL_USER" "$MYSQL_DATABASE"' \
    < database/init.sql

echo "===== 5. Temporary application ====="

docker run -d \
    --name "$APP_CONTAINER" \
    --network "$NETWORK" \
    -e NODE_ENV=production \
    -e DB_HOST=db \
    -e DB_PORT=3306 \
    -e DB_NAME="$DB_NAME" \
    -e DB_USER="$DB_USER" \
    -e DB_PASSWORD="$DB_PASSWORD" \
    -e DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true \
    -e JWT_SECRET="$JWT_SECRET" \
    -e ADMIN_NAME="CI Administrator" \
    -e ADMIN_EMAIL="$ADMIN_EMAIL" \
    -e ADMIN_PASSWORD="$ADMIN_PASSWORD" \
    "$IMAGE"

echo "===== 6. Test administrator ====="

docker exec "$APP_CONTAINER" \
    node scripts/seed-admin.mjs

echo "===== 7. Application readiness ====="

APP_READY=false

for i in $(seq 1 60); do
    if docker exec "$APP_CONTAINER" node -e \
        "fetch('http://127.0.0.1:3000/api/health')
        .then(r => process.exit(r.ok ? 0 : 1))
        .catch(() => process.exit(1))" \
        >/dev/null 2>&1; then

        APP_READY=true
        break
    fi

    sleep 2
done

if [ "$APP_READY" != "true" ]; then
    docker logs --tail 50 "$APP_CONTAINER"
    echo "ERROR: Application is not ready"
    exit 1
fi

echo "Application is ready"

echo "===== 8. Automated API tests ====="

docker cp tests/api.test.mjs \
    "$APP_CONTAINER:/tmp/api.test.mjs"

docker exec \
    -e BASE_URL=http://127.0.0.1:3000 \
    "$APP_CONTAINER" \
    node --test /tmp/api.test.mjs

echo "===== ALL INTEGRATION TESTS PASSED ====="
