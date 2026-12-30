FROM node:24-bookworm-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends chromium ca-certificates fonts-liberation \
 && rm -rf /var/lib/apt/lists/* \
 && npm install -g api-anything@latest

COPY --chmod=755 chrome.sh /usr/local/bin/chrome
COPY --chmod=755 site-login.mjs /usr/local/bin/site-login
COPY --chmod=755 start.sh /usr/local/bin/start
COPY sites/ /opt/sites/
ENV API_ANYTHING_BROWSER=/usr/local/bin/chrome API_ANYTHING_LOCAL_ONLY=1 API_ANYTHING_PLAINTEXT=1

USER node
RUN mkdir -p /home/node/.api-anything

EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=5 \
CMD ["node", "-e", "fetch('http://127.0.0.1:8787/v1/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
ENTRYPOINT ["start"]
CMD ["api-anything", "serve", "--host", "0.0.0.0", "--public-url", "http://api-anything:8787", "--no-learn", "--max-concurrent", "2", "--wait", "55s"]
