# api-anything-docker

[api-anything](https://github.com/goodnight000/api-anything) and Chrome in one Docker image. Your other containers call it over HTTP to search websites, including ones that refuse plain requests and need a real browser.

## What's inside

| Part | From |
|---|---|
| Node.js 24 on Debian | `node:24-bookworm-slim` |
| Chromium | Debian packages |
| api-anything | npm, the newest version each time the image is built |
| `site-login` | [site-login.mjs](site-login.mjs), gives a site your login |
| Extra sites | one file each in [sites/](sites), listed in [its README](sites/README.md) |

api-anything comes with about 200 sites, such as eBay, Amazon and Reddit, and they're all in this image: see [the full list](https://github.com/goodnight000/api-anything/blob/main/docs/REFERENCE.md#bundled-sites). Some need a login or block servers, so try the one you want first.

The [sites/](sites) folder is only for sites api-anything doesn't come with. Add your own as described [below](#add-a-site).

## Set it up

**1. Add it to your compose file**, next to the container that will call it:

```yaml
services:
  api-anything:
    image: ghcr.io/duox371/api-anything-docker:latest
    pull_policy: always
    init: true
    environment:
      - API_ANYTHING_TOKEN=${API_ANYTHING_TOKEN} # password for calling the API
      - API_ANYTHING_KEY=${API_ANYTHING_KEY} # encrypts saved logins, don't change it later
    mem_limit: 1200m
    shm_size: 256m
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    volumes:
      - api-anything-data:/home/node/.api-anything
    tmpfs:
      - /home/node/.api-anything/profile:uid=1000,gid=1000,mode=0700,size=256m

volumes:
  api-anything-data:
```

The volume keeps your site logins, encrypted, when the container is updated. `tmpfs` keeps Chrome's own copy of them in memory, so it's never written to disk. Don't publish port 8787 to the internet. Keep `cap_drop` and `security_opt`, because Chrome runs without its own sandbox here.

**2. Make a token and a key.** Put two different long random texts in a `.env` file next to the compose file, or in your panel's environment variables. Callers send the token as a bearer token. The key encrypts saved logins: keep a copy somewhere safe, because without it you have to log in again.

```sh
echo "API_ANYTHING_TOKEN=$(openssl rand -hex 32)" >> .env
echo "API_ANYTHING_KEY=$(openssl rand -hex 32)" >> .env
```

**3. Start it** with `docker compose up -d`, or deploy it from your panel.

**4. Call it** from another container in the same compose file:

```sh
curl http://api-anything:8787/v1/call/carousell/search \
  -H "Authorization: Bearer $API_ANYTHING_TOKEN" -H "Content-Type: application/json" \
  -d '{"args": {"query": "rtx 4070"}}'
```

The address is always `/v1/call/<site>/<operation>`. The server only answers to the name `api-anything`; if you call the container something else, change `--public-url` in the Dockerfile.

If the answer has `"class":"auth"`, the site wants a login.

## Log in to a site

Most sites need no login. For one that does:

1. On your own computer, open a private browser window and sign in to the site.
2. Press F12 and open **Application → Cookies** (**Storage → Cookies** in Firefox). [sites/README.md](sites/README.md) says which cookies the extra sites need.
3. Open a terminal in the container, from your panel or with `docker compose exec api-anything sh`, and run:

   ```sh
   site-login facebook-marketplace
   ```

4. Paste each value it asks for. It worked if you see `"loggedIn":true`, which means the login was saved. Call the site to find out if it accepts it.
5. Close the private window **without logging out**, because logging out ends the login here too.

For a site that doesn't list its cookies, add their names: `site-login <site> <cookie> <cookie>`. `site-login --help` shows these steps in the terminal.

- **Treat these values like a password.** Never put them in this repo, the image, a compose file or a chat.
- **Use a spare account if you have one.** Sites can lock accounts that are used by programs.
- **When it stops working,** the answer has `"class":"auth"` again. Sign in and run `site-login` again.
- **After a restart or update,** sites that need the real browser may ask for the login again, because Chrome's own data is only kept in memory.
- **To remove a login,** run `api-anything logout <site>`, then end the session in the site's own settings.

### If your server is hacked

Encryption protects a stolen backup, disk or volume. It can't stop someone who has taken over the running server, because the container needs the key to use the logins, so they can read it too. If that happens, end the sessions in each site's own settings straight away: that makes the stolen logins useless. Keep the key out of the backups that hold the volume.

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

3. **Publish it.** Add the site to [sites/README.md](sites/README.md), then commit and push. GitHub checks the image and publishes it.

4. **Redeploy your container** so it downloads the new image, then call the site:

   ```sh
   curl http://api-anything:8787/v1/call/quotes/search \
     -H "Authorization: Bearer $API_ANYTHING_TOKEN" -H "Content-Type: application/json" \
     -d '{"args": {"tag": "life"}}'
   ```

If you turned on sharing when you set up api-anything, it also adds what it learns from public pages to its shared catalog. Set `API_ANYTHING_LOCAL_ONLY=1` first to stop that.

### Good to know

- **Logins:** never put a login, cookie or session in this repo or the image. If the site needs one, add its cookie names to the site's file, such as `"loginCookies": ["session_id"]` under `baseUrl`, so `site-login` can ask for them. Names only, never values.
- **Works on your computer but not on your server:** some sites block servers more than home connections.
- **Searches start coming back empty:** the site has probably changed its pages. Learn it again and replace its file.
- **Be polite:** keep searches few, and check the site's robots.txt and terms.

## Licence

[MIT](LICENSE). api-anything and Chromium have their own licences.
