# Extra sites

Sites this image adds to the ones api-anything comes with. Call them as shown in [Set it up](../README.md#set-it-up).

| Site | Searches | Args |
|---|---|---|
| [`carousell`](#carousell) | Carousell Malaysia | `query` |
| [`facebook-marketplace`](#facebook-marketplace) | Facebook Marketplace near a city (login may be required) | `city`, `query` |

## carousell

- **Country:** carousell.com.my only. For another country, learn it again from that country's site.
- **robots.txt:** asks bots not to fetch `/search/`.

## facebook-marketplace

```json
{"args": {"city": "kualalumpur", "query": "rtx 4070"}}
```

- **Login:** usually not needed from a home connection, but Facebook may ask servers for one. Run `site-login facebook-marketplace` as described in [Log in to a site](../README.md#log-in-to-a-site). It asks for the cookies `c_user` and `xs`.
- **City:** pick your location on Marketplace and copy what comes after `/marketplace/` in the address, such as `kualalumpur`, `johorbahru` or a number. Some names you'd expect don't work, such as `penang`.
- **Results:** the first 24 or so within about 65 km, including nearby towns and similar items. A listing's page is `https://www.facebook.com/marketplace/item/<id>`.
- **"No results for these args":** either nothing matched or Facebook doesn't know that city.
- **robots.txt:** says automated collection needs Facebook's written permission.
