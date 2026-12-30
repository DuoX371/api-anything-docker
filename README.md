# api-anything-docker

[api-anything](https://github.com/goodnight000/api-anything) and Chrome in one Docker image. Your other containers call it over HTTP to search websites, including ones that refuse plain requests and need a real browser.

## What's inside

| Part | From |
|---|---|
| Node.js 24 on Debian | `node:24-bookworm-slim` |
| Chromium | Debian packages |
| api-anything | npm, the newest version each time the image is built |
| Extra sites | one file each in [sites/](sites) |

api-anything comes with about 200 sites, such as eBay, Amazon and Reddit, and they're all in this image: see [the full list](https://github.com/goodnight000/api-anything/blob/main/docs/REFERENCE.md#bundled-sites). Some need a login or block servers, so try the one you want first.

The [sites/](sites) folder is only for sites api-anything doesn't come with. Add your own as described [below](#add-a-site).

| Extra site | Searches |
|---|---|
| `carousell` | Listings on Carousell Malaysia (carousell.com.my). For another country, learn it again from that country's site |
| `facebook-marketplace` | Listings on Facebook Marketplace near a `city`, without a login. See [below](#facebook-marketplace) |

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

### Facebook Marketplace

```sh
curl http://api-anything:8787/v1/call/facebook-marketplace/search \
  -H "Authorization: Bearer $API_ANYTHING_TOKEN" -H "Content-Type: application/json" \
  -d '{"args": {"city": "kualalumpur", "query": "rtx 4070"}}'
```

- **City:** pick your location on Marketplace and copy what comes after `/marketplace/` in the address, such as `kualalumpur`, `johorbahru` or a number. Some names you'd expect don't work, such as `penang`.
- **Results:** the first 24 or so, including nearby towns and similar items. A listing's page is `https://www.facebook.com/marketplace/item/<id>`.
- **"No results for these args":** either nothing matched or Facebook doesn't know that city.

## Fork it

Forks build and publish their own image, `ghcr.io/<your username>/<repo name>:latest`, with nothing to change. GitHub turns Actions off in new forks, so turn them on in the **Actions** tab, then run **Build image**. Use your own image name in the compose file, and make the package public or log your server in to `ghcr.io`.

## Add a site

You need [Node.js](https://nodejs.org) and Chrome on your own computer. The example uses quotes.toscrape.com, a site made for practising.

1. **Teach api-anything the site.** Take the address of the site's search page and put a name in `{ }` where the search word goes. Give it three different words that all have results.

   ```sh
   npx -y api-anything@latest learn "https://quotes.toscrape.com/tag/{tag}/" --site quotes --op search --args tag=love --args2 tag=humor --args3 tag=life
   ```

   `--site` names the site and `--op` names the action. It prints what it found: check that it has what you want before you go on.

2. **Export it into this repo.** Run this from the repo folder. It refuses to write the file if it finds a live login in it.

   ```sh
   npx -y api-anything@latest export quotes --out sites/quotes.json
   ```

3. **Publish it.** Add the site to the table above, then commit and push. GitHub checks the image and publishes it.

4. **Redeploy your container** so it downloads the new image, then call the site:

   ```sh
   curl http://api-anything:8787/v1/call/quotes/search \
     -H "Authorization: Bearer $API_ANYTHING_TOKEN" -H "Content-Type: application/json" \
     -d '{"args": {"tag": "life"}}'
   ```

If you turned on sharing when you set up api-anything, it also adds what it learns from public pages to its shared catalog. Set `API_ANYTHING_LOCAL_ONLY=1` first to stop that.

### Good to know

- **Logins:** never put a login, cookie or session in this repo or the image if either is public. Sites that need one won't work with these steps alone.
- **Works on your computer but not on your server:** some sites block servers more than home connections.
- **Searches start coming back empty:** the site has probably changed its pages. Learn it again and replace its file.
- **Be polite:** keep searches few, and check the site's robots.txt and terms. Carousell's robots.txt asks bots not to fetch `/search/`. Facebook's says automated collection needs its written permission.

## Licence

[MIT](LICENSE). api-anything and Chromium have their own licences.
