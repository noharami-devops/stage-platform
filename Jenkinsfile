
pipeline {
    agent any

    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()

        buildDiscarder(
            logRotator(numToKeepStr: '10')
        )

        timeout(time: 45, unit: 'MINUTES')
    }

    environment {
        IMAGE_REPOSITORY = 'noharami/stage-platform'
        NEXT_TELEMETRY_DISABLED = '1'
        CI = 'true'
    }

    stages {

        stage('Checkout SCM') {
            steps {
                checkout scm

                script {
                    env.GIT_SHORT_COMMIT = sh(
                        script: 'git rev-parse --short HEAD',
                        returnStdout: true
                    ).trim()

                    env.IMAGE_TAG =
                        "1.0.0-${env.BUILD_NUMBER}-${env.GIT_SHORT_COMMIT}"

                    env.DOCKER_IMAGE =
                        "${env.IMAGE_REPOSITORY}:${env.IMAGE_TAG}"
                }

                echo "Commit: ${env.GIT_SHORT_COMMIT}"
                echo "Docker image: ${env.DOCKER_IMAGE}"
            }
        }

        stage('Install Dependencies') {
            steps {
                sh '''
                    npm ci --no-audit --no-fund
                '''
            }
        }

        stage('Code Quality') {
            steps {
                sh '''
                    npm run lint
                '''
            }
        }

        stage('Dependency Audit') {
            steps {
                sh '''
                    npm audit --audit-level=high
                '''
            }
        }

        stage('Build Application') {
            steps {
                sh '''
                    npm run build
                '''
            }
        }

        stage('Docker Build') {
            steps {
                sh '''
                    docker build -t "$DOCKER_IMAGE" .
                '''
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
                        docker login \
                            -u "$DOCKER_USER" \
                            --password-stdin

                        docker push "$DOCKER_IMAGE"

                        docker logout
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'CI pipeline completed successfully.'
            echo "Published image: ${env.DOCKER_IMAGE}"
        }

        failure {
            echo 'Pipeline failed. Check the failed stage.'
            echo 'Deployment must not proceed.'
        }

        always {
            echo 'Pipeline execution completed.'
        }
    }
}
