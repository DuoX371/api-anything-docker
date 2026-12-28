# api-anything-docker

[api-anything](https://github.com/goodnight000/api-anything) and Chrome in one Docker image. Other containers, such as n8n, call it over HTTP to search websites, including ones that refuse plain requests and need a real browser.

## What's inside

| Part | From |
|---|---|
| Node.js 24 on Debian | `node:24-bookworm-slim` |
| Chromium | Debian packages |
| api-anything | npm, version set in the [Dockerfile](Dockerfile) |
| Sites | one file each in [sites/](sites) |

Sites included so far. Add your own as described [below](#add-a-site).

| Site | Searches |
|---|---|
| `carousell` | Listings on Carousell Malaysia (carousell.com.my). For another country, learn it again from that country's site |

## Use it

Add it to a compose file, next to the container that will call it:

```yaml
  api-anything:
    image: ghcr.io/duox371/api-anything-docker:latest
    pull_policy: always
    init: true
    environment:
      - API_ANYTHING_TOKEN=${API_ANYTHING_TOKEN}
    mem_limit: 1200m
    shm_size: 256m
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
```

`API_ANYTHING_TOKEN` is any long random text; callers send it as a bearer token. Don't publish port 8787 to the internet. Keep `cap_drop` and `security_opt`, because Chrome runs without its own sandbox here.

```sh
curl http://api-anything:8787/v1/call/carousell/search \
  -H "Authorization: Bearer $API_ANYTHING_TOKEN" -H "Content-Type: application/json" \
  -d '{"args": {"query": "rtx 4070"}}'
```

The address is always `/v1/call/<site>/<operation>`. The server only answers to the name `api-anything`; if you call the container something else, change `--public-url` in the Dockerfile.

## Fork it

Forks build and publish their own image, `ghcr.io/<your username>/<repo name>:latest`, with nothing to change. GitHub turns Actions off in new forks, so turn them on in the **Actions** tab, then run **Build image**. Use your own image name in the compose file, and make the package public or log your server in to `ghcr.io`.

## Add a site

1. On your own computer, teach api-anything the site: `npx api-anything learn --help`.
2. Copy `~/.api-anything/sites/<site>.json` into `sites/`, and check it holds nothing private.
3. Add it to the table above and push. GitHub builds and publishes the image; redeploy to use it.

Never put a login, cookie or session in this repo or the image: both are public.

If a site's searches start coming back empty, it has probably changed its pages. Learn it again and replace its file. Keep searches few, and check the site's robots.txt and terms: Carousell's robots.txt asks bots not to fetch `/search/`.

## Licence

[MIT](LICENSE). api-anything and Chromium have their own licences.
