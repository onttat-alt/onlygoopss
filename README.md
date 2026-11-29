# OnlyGoops

Fan site for [Goopy](https://www.youtube.com/@GoopyGD). Plain HTML/CSS/JS, no build step. Hosted on GitHub Pages.

## Structure

```
index.html  streams.html  stats.html  guestbook.html  offline.html
config.js            channel handles + API keys
css/style.css
js/main.js           button goo/splat effects, PWA install + service worker registration
js/stats.js          YouTube stats (live with an API key, otherwise the MANUAL numbers at the top)
js/twitch.js         Twitch player + clip embeds
js/guestbook.js      guestbook form (sends via web3forms) + renders approved entries
js/filter.js         slur filter used by the guestbook
data/clips.js        clip links shown on streams.html
data/guestbook.js    approved guestbook entries
sw.js                offline caching
```

## Config

Everything lives in `config.js`.

- **`youtubeApiKey`**: optional. Create one in Google Cloud (enable *YouTube Data API v3*), then restrict it to
  this site's domain and to that one API. Without it, `stats.html` falls back to `MANUAL` in `js/stats.js`.   *CREATED*
- **`web3formsKey`**: get one at [web3forms.com](https://web3forms.com). It's meant to be public; it can only
  send mail to the address you signed up with. *CREATED*

## Guestbook workflow

*Submissions are emailed, not published. Each email has a `paste_this` line; paste it into `data/guestbook.js`
to approve it, delete the line to remove it. The client-side checks (honeypots, timing, cooldown, link + slur
filter) can be bypassed by posting straight to web3forms, so manual approval is the real gate.* /*completely changed*/

Guestbook submissions are routed to the repo's issues page, where it is possible to simply put the "approved" tag on them to make them visible on the site.

## Clips

Add Twitch clip links to `data/clips.js`. Embeds only work over HTTPS on the real domain since Twitch requires
the page hostname as `parent`. *still manual labour, going to find a way to automate it*

## Deploying changes

`sw.js` serves cached assets first and refreshes them in the background, so app users see changes on their
second load. If you add or rename files, update `PRECACHE` and bump `CACHE`.
