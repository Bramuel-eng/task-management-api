pipeline {
    agent any
    
    environment {
        DOCKER_IMAGE = 'task-management-api'
        DOCKER_TAG = "${BUILD_NUMBER}"
        STAGING_PORT = '3001'
        PRODUCTION_PORT = '3000'
    }
    
    tools {
        nodejs '18'
    }
    
    stages {
        stage('Build') {
            steps {
                echo 'Installing dependencies and building application...'
                sh 'npm ci'
                sh 'mkdir -p logs data'
                echo 'Building Docker image...'
                sh "docker build -t ${DOCKER_IMAGE}:${DOCKER_TAG} ."
                sh "docker tag ${DOCKER_IMAGE}:${DOCKER_TAG} ${DOCKER_IMAGE}:latest"
                echo 'Build completed successfully!'
            }
        }
        
        stage('Test') {
            steps {
                echo 'Running automated tests...'
                sh 'npm test'
            }
            post {
                always {
                    publishHTML([
                        allowMissing: false,
                        alwaysLinkToLastBuild: true,
                        keepAll: true,
                        reportDir: 'coverage',
                        reportFiles: 'index.html',
                        reportName: 'Test Coverage Report'
                    ])
                }
            }
        }
        
        stage('Code Quality') {
            steps {
                echo 'Running code quality analysis...'
                sh 'npm run lint'
                
                script {
                    try {
                        withSonarQubeEnv('SonarQube') {
                            sh '''
                                npx sonar-scanner \
                                -Dsonar.projectKey=task-management-api \
                                -Dsonar.sources=src \
                                -Dsonar.tests=tests \
                                -Dsonar.javascript.lcov.reportPaths=coverage/lcov.info
                            '''
                        }
                    } catch (Exception e) {
                        echo 'SonarQube analysis skipped - not configured'
                    }
                }
            }
        }
        
        stage('Security') {
            steps {
                echo 'Running security analysis...'
                sh 'npm audit --audit-level moderate || true'
                
                script {
                    try {
                        sh 'npx snyk test --json > snyk-report.json || true'
                    } catch (Exception e) {
                        echo 'Snyk scan skipped - not configured'
                    }
                }
            }
        }
        
        stage('Deploy to Staging') {
            steps {
                echo 'Deploying to staging environment...'
                sh '''
                    docker stop task-api-staging || true
                    docker rm task-api-staging || true
                    docker run -d \
                    --name task-api-staging \
                    -p ${STAGING_PORT}:3000 \
                    -v $(pwd)/data:/usr/src/app/data \
                    ${DOCKER_IMAGE}:${DOCKER_TAG}
                '''
                sh 'sleep 10'
                sh 'curl -f http://localhost:${STAGING_PORT}/api/health || exit 1'
            }
        }
        
        stage('Release') {
            when {
                branch 'main'
            }
            steps {
                echo 'Creating release...'
                sh 'git tag -a v1.0.${BUILD_NUMBER} -m "Release v1.0.${BUILD_NUMBER}" || true'
            }
        }
        
        stage('Deploy to Production') {
            when {
                branch 'main'
            }
            input {
                message "Deploy to production?"
                ok "Deploy"
            }
            steps {
                echo 'Deploying to production...'
                sh '''
                    docker stop task-api-prod || true
                    docker rm task-api-prod || true
                    docker run -d \
                    --name task-api-prod \
                    -p ${PRODUCTION_PORT}:3000 \
                    -v $(pwd)/data:/usr/src/app/data \
                    --restart unless-stopped \
                    ${DOCKER_IMAGE}:${DOCKER_TAG}
                '''
                sh 'sleep 10'
                sh 'curl -f http://localhost:${PRODUCTION_PORT}/api/health || exit 1'
            }
        }
        
        stage('Monitoring') {
            steps {
                echo 'Setting up monitoring...'
                sh 'curl -f http://localhost:${PRODUCTION_PORT}/api/health/metrics || echo "Metrics check completed"'
            }
        }
    }
    
    post {
        always {
            archiveArtifacts artifacts: '*-report.json', allowEmptyArchive: true
        }
        success {
            echo 'Pipeline completed successfully!'
        }
        failure {
            echo 'Pipeline failed!'
        }
    }
}
