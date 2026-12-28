FROM node:24-bookworm-slim
LABEL org.opencontainers.image.source=https://github.com/DuoX371/api-anything-docker

RUN apt-get update \
 && apt-get install -y --no-install-recommends chromium ca-certificates fonts-liberation \
 && rm -rf /var/lib/apt/lists/* \
 && npm install -g api-anything@0.12.0

COPY --chmod=755 chrome.sh /usr/local/bin/chrome
ENV API_ANYTHING_BROWSER=/usr/local/bin/chrome API_ANYTHING_LOCAL_ONLY=1 API_ANYTHING_PLAINTEXT=1

USER node
RUN mkdir -p /home/node/.api-anything/sites
COPY --chown=node:node sites/ /home/node/.api-anything/sites/

EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=5 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:8787/v1/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["api-anything", "serve", "--host", "0.0.0.0", "--public-url", "http://api-anything:8787", "--no-learn", "--max-concurrent", "2", "--wait", "55s"]
