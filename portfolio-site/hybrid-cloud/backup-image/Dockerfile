FROM gcr.io/google.com/cloudsdktool/google-cloud-cli:574.0.0-slim
ARG KUBECTL_VERSION=v1.36.2
RUN apt-get update \
    && apt-get install -y --no-install-recommends age ca-certificates curl jq \
    && curl -fsSLo /usr/local/bin/kubectl "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl" \
    && curl -fsSLo /tmp/kubectl.sha256 "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl.sha256" \
    && echo "$(cat /tmp/kubectl.sha256)  /usr/local/bin/kubectl" | sha256sum --check \
    && chmod 0755 /usr/local/bin/kubectl \
    && rm -rf /var/lib/apt/lists/* /tmp/kubectl.sha256
COPY --chown=65532:65532 scripts/backup-k3s.sh /app/backup-k3s.sh
RUN chmod 0555 /app/backup-k3s.sh
USER 65532:65532
ENTRYPOINT ["/app/backup-k3s.sh"]
