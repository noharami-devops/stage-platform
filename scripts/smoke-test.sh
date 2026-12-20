
#!/usr/bin/env bash

set -Eeuo pipefail

# ==========================================
# StageConnect - Kubernetes Smoke Tests
# ==========================================

if [[ $# -ne 2 ]]; then
    echo "Usage: $0 <dev|prod> <expected-image>"
    exit 1
fi

ENVIRONMENT="$1"
EXPECTED_IMAGE="$2"

case "$ENVIRONMENT" in
    dev)
        NAMESPACE="dev"
        EXPECTED_REPLICAS=1
        ;;
    prod)
        NAMESPACE="prod"
        EXPECTED_REPLICAS=2
        ;;
    *)
        echo "ERROR: Invalid environment."
        exit 1
        ;;
esac

echo "=========================================="
echo "StageConnect Smoke Tests"
echo "Environment: $ENVIRONMENT"
echo "=========================================="

echo "[1/5] Checking deployment availability..."

kubectl rollout status deployment/stage-app \
    -n "$NAMESPACE" \
    --timeout=300s

echo "[2/5] Checking replicas..."

READY_REPLICAS=$(kubectl get deployment stage-app \
    -n "$NAMESPACE" \
    -o jsonpath='{.status.readyReplicas}')

if [[ "$READY_REPLICAS" != "$EXPECTED_REPLICAS" ]]; then
    echo "ERROR: Unexpected number of ready replicas."
    echo "Expected: $EXPECTED_REPLICAS"
    echo "Actual: $READY_REPLICAS"
    exit 1
fi

echo "Ready replicas: $READY_REPLICAS"

echo "[3/5] Checking deployed image..."

ACTUAL_IMAGE=$(kubectl get deployment stage-app \
    -n "$NAMESPACE" \
    -o jsonpath='{.spec.template.spec.containers[0].image}')

if [[ "$ACTUAL_IMAGE" != "$EXPECTED_IMAGE" ]]; then
    echo "ERROR: Incorrect application image."
    echo "Expected: $EXPECTED_IMAGE"
    echo "Actual: $ACTUAL_IMAGE"
    exit 1
fi

echo "Deployed image: $ACTUAL_IMAGE"

echo "[4/5] Checking frontend availability..."

kubectl exec -n "$NAMESPACE" deployment/stage-app -- \
    node -e '
        fetch("http://stage-app:3000/", {
            signal: AbortSignal.timeout(10000)
        })
        .then(response => {
            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }
            console.log("Frontend: UP");
        })
        .catch(error => {
            console.error(error.message);
            process.exit(1);
        });
    '

echo "[5/5] Checking API and database..."

kubectl exec -n "$NAMESPACE" deployment/stage-app -- \
    node -e '
        fetch("http://stage-app:3000/api/health", {
            signal: AbortSignal.timeout(10000)
        })
        .then(async response => {
            const data = await response.json();

            console.log(JSON.stringify(data));

            if (
                !response.ok ||
                data.status !== "UP" ||
                data.database !== "CONNECTED"
            ) {
                throw new Error("Health check failed");
            }

            console.log("API: UP");
            console.log("Database: CONNECTED");
        })
        .catch(error => {
            console.error(error.message);
            process.exit(1);
        });
    '

echo "=========================================="
echo "All 5 smoke tests passed."
echo "Environment: $ENVIRONMENT"
echo "=========================================="
