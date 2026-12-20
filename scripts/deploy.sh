
#!/usr/bin/env bash

set -Eeuo pipefail

# ==========================================
# StageConnect - Kubernetes Deployment
# ==========================================

if [[ $# -ne 3 ]]; then
    echo "Usage: $0 <dev|prod> <image-repository> <image-tag>"
    exit 1
fi

ENVIRONMENT="$1"
IMAGE_REPOSITORY="$2"
IMAGE_TAG="$3"

CHART_PATH="helm/stage-platform"

case "$ENVIRONMENT" in
    dev)
        NAMESPACE="dev"
        RELEASE_NAME="stage-dev"
        VALUES_FILE="$CHART_PATH/values-dev.yaml"
        ;;
    prod)
        NAMESPACE="prod"
        RELEASE_NAME="stage-prod"
        VALUES_FILE="$CHART_PATH/values-prod.yaml"
        ;;
    *)
        echo "ERROR: Environment must be dev or prod."
        exit 1
        ;;
esac

if [[ -z "$IMAGE_REPOSITORY" || -z "$IMAGE_TAG" ]]; then
    echo "ERROR: Image repository and tag are required."
    exit 1
fi

echo "=========================================="
echo "StageConnect Kubernetes Deployment"
echo "=========================================="
echo "Environment : $ENVIRONMENT"
echo "Namespace   : $NAMESPACE"
echo "Release     : $RELEASE_NAME"
echo "Image       : $IMAGE_REPOSITORY:$IMAGE_TAG"
echo "Values      : $VALUES_FILE"
echo "=========================================="

echo "Checking required tools..."

command -v kubectl >/dev/null
command -v helm >/dev/null

echo "Checking Kubernetes connectivity..."

kubectl get nodes

echo "Validating Helm chart..."

helm lint "$CHART_PATH" \
    -f "$VALUES_FILE" \
    --set-string image="$IMAGE_REPOSITORY" \
    --set-string tag="$IMAGE_TAG"

echo "Checking namespace..."

if ! kubectl get namespace "$NAMESPACE" >/dev/null 2>&1; then
    echo "ERROR: Namespace $NAMESPACE is missing."
    echo "Prepare the Kubernetes environment first."
    exit 1
fi

echo "Checking required Kubernetes secret..."

if ! kubectl get secret stage-secrets \
    -n "$NAMESPACE" >/dev/null 2>&1; then
    echo "ERROR: Required secret stage-secrets is missing."
    exit 1
fi

echo "Deploying StageConnect with Helm..."

helm upgrade --install "$RELEASE_NAME" "$CHART_PATH" \
    --namespace "$NAMESPACE" \
    -f "$VALUES_FILE" \
    --set-string image="$IMAGE_REPOSITORY" \
    --set-string tag="$IMAGE_TAG" \
    --wait \
    --wait-for-jobs \
    --timeout 10m \
    --rollback-on-failure \
    --history-max 5

echo "Checking application rollout..."

kubectl rollout status deployment/stage-app \
    -n "$NAMESPACE" \
    --timeout=300s

echo "Checking deployed resources..."

kubectl get deployments,statefulsets,pods,svc,pvc \
    -n "$NAMESPACE"

echo "Checking Helm release..."

helm status "$RELEASE_NAME" \
    -n "$NAMESPACE"

echo "=========================================="
echo "Deployment to $ENVIRONMENT successful."
echo "=========================================="
