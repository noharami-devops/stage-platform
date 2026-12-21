
pipeline {
    agent any

    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timeout(time: 120, unit: 'MINUTES')
    }

    parameters {
        booleanParam(
            name: 'DEPLOY_DEV',
            defaultValue: false,
            description: 'Deploy the tested image to DEV'
        )

        booleanParam(
            name: 'DEPLOY_PROD',
            defaultValue: false,
            description: 'Promote the DEV image to PROD after approval'
        )
    }

    environment {
        IMAGE_REPOSITORY = 'noharami/stage-platform'
        NEXT_TELEMETRY_DISABLED = '1'
        CI = 'true'
    }

    stages {

        // ======================================
        // CONTINUOUS INTEGRATION
        // ======================================

        stage('Checkout SCM') {
            steps {
                checkout scm

                script {
                    if (params.DEPLOY_PROD && !params.DEPLOY_DEV) {
                        error('Production deployment requires DEV validation.')
                    }

                    env.GIT_SHORT_COMMIT = sh(
                        script: 'git rev-parse --short HEAD',
                        returnStdout: true
                    ).trim()

                    env.IMAGE_TAG = "1.0.0-${env.BUILD_NUMBER}-${env.GIT_SHORT_COMMIT}"

                    env.DOCKER_IMAGE = "${env.IMAGE_REPOSITORY}:${env.IMAGE_TAG}"
                }

                echo "Commit: ${env.GIT_SHORT_COMMIT}"
                echo "Docker image: ${env.DOCKER_IMAGE}"
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm ci --no-audit --no-fund'
            }
        }

               stage('Code Quality') {
            steps {
                sh 'npm run lint'
            }
        }

        stage('Unit Tests') {
            steps {
                sh '''
                    node --experimental-strip-types --test \
                        tests/auth.test.mjs \
                        tests/validation.test.mjs
                '''
            }
        }

        stage('Dependency Audit') {
            steps {
                retry(3) {
                    sh 'npm audit --audit-level=high --registry=https://registry.npmjs.org/'
                }
            }
        }

        stage('Build Application') {
            steps {
                sh 'npm run build'
            }
        }

        stage('Docker Build') {
            steps {
                sh 'docker build -t "$DOCKER_IMAGE" .'
            }
        }

        stage('Integration Tests') {
            steps {
                sh '''
                    TEST_IMAGE="$DOCKER_IMAGE" \
                        bash tests/run-integration.sh
                '''
            }
        }

        stage('Docker Push') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'dockerhub-credentials',
                        usernameVariable: 'DOCKER_USER',
                        passwordVariable: 'DOCKER_TOKEN'
                    )
                ]) {
                    sh '''
                        set +x

                        export DOCKER_CONFIG=$(mktemp -d)

                        trap 'rm -rf "$DOCKER_CONFIG"' EXIT

                        printf '%s' "$DOCKER_TOKEN" | \
                            docker login -u "$DOCKER_USER" --password-stdin

                        docker push "$DOCKER_IMAGE"

                        docker logout
                    '''
                }
            }
        }

        // ======================================
        // CONTINUOUS DELIVERY / DEPLOYMENT
        // ======================================

        stage('Validate Helm Chart') {
            steps {
                sh '''
                    set -e

                    CHART_PATH="helm/stage-platform"

                    echo "===== Validate deployment scripts ====="

                    bash -n scripts/deploy.sh
                    bash -n scripts/smoke-test.sh

                    echo "===== Validate DEV chart ====="

                    helm lint "$CHART_PATH" \
                        -f "$CHART_PATH/values-dev.yaml" \
                        --set-string image="$IMAGE_REPOSITORY" \
                        --set-string tag="$IMAGE_TAG"

                    helm template stage-dev "$CHART_PATH" \
                        --namespace dev \
                        -f "$CHART_PATH/values-dev.yaml" \
                        --set-string image="$IMAGE_REPOSITORY" \
                        --set-string tag="$IMAGE_TAG" \
                        > /dev/null

                    echo "===== Validate PROD chart ====="

                    helm lint "$CHART_PATH" \
                        -f "$CHART_PATH/values-prod.yaml" \
                        --set-string image="$IMAGE_REPOSITORY" \
                        --set-string tag="$IMAGE_TAG"

                    helm template stage-prod "$CHART_PATH" \
                        --namespace prod \
                        -f "$CHART_PATH/values-prod.yaml" \
                        --set-string image="$IMAGE_REPOSITORY" \
                        --set-string tag="$IMAGE_TAG" \
                        > /dev/null

                    echo "Both Helm configurations are valid."
                '''
            }
        }

        stage('Deploy DEV') {
            when {
                expression {
                    return params.DEPLOY_DEV
                }
            }

            steps {
                withCredentials([
                    file(
                        credentialsId: 'minikube-kubeconfig',
                        variable: 'KUBECONFIG'
                    )
                ]) {
                    sh '''
                        bash scripts/deploy.sh \
                            dev \
                            "$IMAGE_REPOSITORY" \
                            "$IMAGE_TAG"
                    '''
                }
            }
        }

        stage('Smoke Tests DEV') {
            when {
                expression {
                    return params.DEPLOY_DEV
                }
            }

            steps {
                withCredentials([
                    file(
                        credentialsId: 'minikube-kubeconfig',
                        variable: 'KUBECONFIG'
                    )
                ]) {
                    sh '''
                        bash scripts/smoke-test.sh \
                            dev \
                            "$DOCKER_IMAGE"
                    '''
                }
            }
        }

        stage('Production Approval') {
            when {
                expression {
                    return params.DEPLOY_DEV && params.DEPLOY_PROD
                }
            }

            steps {
                timeout(time: 30, unit: 'MINUTES') {
                    input(
                        message: "DEV validation successful. Promote ${env.DOCKER_IMAGE} to PROD?",
                        ok: 'Approve Production Deployment'
                    )
                }
            }
        }

        stage('Deploy PROD') {
            when {
                expression {
                    return params.DEPLOY_DEV && params.DEPLOY_PROD
                }
            }

            steps {
                withCredentials([
                    file(
                        credentialsId: 'minikube-kubeconfig',
                        variable: 'KUBECONFIG'
                    )
                ]) {
                    sh '''
                        bash scripts/deploy.sh \
                            prod \
                            "$IMAGE_REPOSITORY" \
                            "$IMAGE_TAG"
                    '''
                }
            }
        }

        stage('Smoke Tests PROD') {
            when {
                expression {
                    return params.DEPLOY_DEV && params.DEPLOY_PROD
                }
            }

            steps {
                withCredentials([
                    file(
                        credentialsId: 'minikube-kubeconfig',
                        variable: 'KUBECONFIG'
                    )
                ]) {
                    sh '''
                        bash scripts/smoke-test.sh \
                            prod \
                            "$DOCKER_IMAGE"
                    '''
                }
            }
        }
    }

    // ======================================
    // PIPELINE RESULTS
    // ======================================

    post {
        success {
            echo 'StageConnect pipeline completed successfully.'
            echo "Published image: ${env.DOCKER_IMAGE}"

            script {
                if (params.DEPLOY_PROD) {
                    echo 'DEV and PROD deployments validated.'
                } else if (params.DEPLOY_DEV) {
                    echo 'DEV deployment validated.'
                } else {
                    echo 'CI and Helm validation completed.'
                    echo 'Kubernetes deployment disabled.'
                }
            }
        }

        failure {
            echo 'Pipeline failed. Check the failed stage.'
            echo 'Remaining deployment stages must not proceed.'
        }

        aborted {
            echo 'Pipeline aborted or approval timeout reached.'
        }

        always {
            echo 'StageConnect pipeline execution completed.'
        }
    }
}
