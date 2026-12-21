
# Images sources des outils DevOps
FROM node:22-bookworm-slim AS node
FROM docker:29-cli AS docker-cli
FROM alpine/helm:4.3.3 AS helm-cli

# Image officielle Jenkins
FROM jenkins/jenkins:lts-jdk21

USER root

# Outils systeme
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        curl \
        ca-certificates \
        git \
        jq \
        unzip \
    && rm -rf /var/lib/apt/lists/*

# Installation de Node.js et npm
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules

RUN ln -sf /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -sf /usr/local/lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

# Installation de Docker CLI
COPY --from=docker-cli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=docker-cli /usr/local/libexec/docker/cli-plugins/ /usr/local/libexec/docker/cli-plugins/

# Installation de kubectl avec verification SHA256
ARG KUBECTL_VERSION=v1.37.0
ARG TARGETARCH

RUN curl -fsSLo /tmp/kubectl \
        "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/${TARGETARCH}/kubectl" \
    && curl -fsSLo /tmp/kubectl.sha256 \
        "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/${TARGETARCH}/kubectl.sha256" \
    && echo "$(cat /tmp/kubectl.sha256)  /tmp/kubectl" | sha256sum --check \
    && install -m 0755 /tmp/kubectl /usr/local/bin/kubectl \
    && rm /tmp/kubectl /tmp/kubectl.sha256

# Installation de Helm
COPY --from=helm-cli /usr/bin/helm /usr/local/bin/helm

# Verification des outils
RUN java -version \
    && git --version \
    && node --version \
    && npm --version \
    && docker --version \
    && docker buildx version \
    && kubectl version --client \
    && helm version

USER jenkins
