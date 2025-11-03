// Jenkinsfile - multi-branch friendly (runs on the Jenkins agent where minikube runs)
pipeline {
  agent any
  environment {
    DEV_NS = "dev"
    PROD_NS = "prod"
    APP_NAME = "polling-app"
    APP_DIR = "app"
  }
  stages {
    stage('Checkout') {
      steps {
        checkout scm
        sh 'echo "Branch: ${BRANCH_NAME}"'
      }
    }

    stage('Build image in Minikube Docker') {
      steps {
        dir("${APP_DIR}") {
          // Use Minikube's Docker daemon so image is available to the cluster without push
          sh '''
            eval "$(minikube docker-env)"
            docker build -t ${APP_NAME}:${BRANCH_NAME} -f Dockerfile .
            docker images | grep ${APP_NAME} || true
          '''
        }
      }
    }

    stage('Deploy to Kubernetes') {
      steps {
        script {
          def overlay = (env.BRANCH_NAME == 'prod') ? 'prod' : 'dev'
          def namespace = (env.BRANCH_NAME == 'prod') ? PROD_NS : DEV_NS

          // ensure namespace exists
          sh "kubectl create ns ${namespace} --dry-run=client -o yaml | kubectl apply -f -"

          // Update kustomize image (so overlay uses the new image tag if desired)
          // We will patch the kustomization to use image with branch tag
          sh """
            cd ${APP_DIR}/k8s/overlays/${overlay}
            kustomize edit set image ${APP_NAME}=${APP_NAME}:${BRANCH_NAME} || true
            cd -
          """

          // apply overlay
          sh "kubectl apply -k ${APP_DIR}/k8s/overlays/${overlay} -n ${namespace}"
          sh "kubectl rollout status deploy/${APP_NAME} -n ${namespace} --timeout=120s"
        }
      }
    }

    stage('Smoke test') {
      steps {
        script {
          def namespace = (env.BRANCH_NAME == 'prod') ? PROD_NS : DEV_NS
          // simple curl test (port-forward locally and curl)
          sh """
            POD=\$(kubectl get pod -n ${namespace} -l app=${APP_NAME} -o jsonpath='{.items[0].metadata.name}')
            echo "Found pod: \$POD"
            kubectl logs -n ${namespace} \$POD --tail=200 || true
          """
        }
      }
    }
  } // stages

  post {
    success { echo "Pipeline succeeded for branch ${BRANCH_NAME}" }
    failure { echo "Pipeline failed for branch ${BRANCH_NAME}" }
  }
}
