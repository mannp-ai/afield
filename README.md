<div align="center">

# Afield

**Take the long way.**

### [Try it live → afield-kappa.vercel.app](https://afield-kappa.vercel.app)

A small web app that turns an ordinary journey into a little adventure.<br>
No account. No tracking. No paid APIs. No key needed to run it.

[![Checks](https://github.com/mannp-ai/afield/actions/workflows/ci.yml/badge.svg)](https://github.com/mannp-ai/afield/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-94492c)](LICENSE)
![Next.js](https://img.shields.io/badge/Next.js-16-292820)
![Cost](https://img.shields.io/badge/running%20cost-%E2%82%B90-79836a)

[Live demo](https://afield-kappa.vercel.app) · [Run it](#try-it-in-a-minute) · [Take something from it](#take-something-from-it) · [How routes are chosen](#how-routes-are-chosen) · [Contribute](CONTRIBUTING.md)

<img src="docs/landing.jpg" alt="Afield's first screen: 'Got somewhere to be? Or just somewhere to go?' above a drawing of someone resting under a fig tree with a paper map." width="860">

</div>

## Why

Navigation apps are very good at getting you there quickly, and that is all they try to do. Afield asks a different question: **what if the way there was the point?**

Tell it where you are headed, whether you are walking or cycling, and how long you have. Then put your phone away.

## What happens on an outing

<table>
  <tr>
    <td width="33%" valign="top"><img src="docs/routes.jpg" alt="A map with three routes: the usual in 24 minutes, the long way in 44 and the sidequest in 35."></td>
    <td width="33%" valign="top"><img src="docs/pocket.jpg" alt="A quiet screen reading 'Put me away', with one thing to look for."></td>
    <td width="33%" valign="top"><img src="docs/reflect.jpg" alt="Three reflection questions after the walk."></td>
  </tr>
  <tr>
    <td valign="top"><b>Pick your way.</b> The usual, the long way, or a sidequest past places mapped nearby.</td>
    <td valign="top"><b>Put me away.</b> One small thing to look for. The map is a tap behind it when you need a turning.</td>
    <td valign="top"><b>Look back.</b> A few questions for your own notebook. Nothing to type, nothing saved.</td>
  </tr>
</table>

### A postcard, if you want one

At the end you can make a postcard of what you went looking for, and save or share it. It is drawn in your browser and never uploaded. The optional line is the shape of your way, turned around, with everything within 150 m of both ends left out.

## Try it in a minute

You need Node 22.18 or newer.

```bash
git clone https://github.com/mannp-ai/afield.git
cd afield
npm install
npm run dev
```

Open http://localhost:3000. No keys or `.env` file are required.

### Put your own copy online, free

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmannp-ai%2Fafield)

Pick the Hobby plan and keep the detected Next.js settings. Then set `APP_USER_AGENT` to something that identifies you, for example `Afield/0.1 (+https://your-app.vercel.app)`. The free `*.vercel.app` address is enough, and its HTTPS is what lets phones share location. Please [replace the illustration](#license) in your copy.

## Take something from it

The code is MIT licensed, so lift whatever helps. These pieces stand fairly well on their own:

| If you want | Look at |
|---|---|
| A longer or more interesting route from any routing engine, without inventing lines | [`lib/planner.ts`](lib/planner.ts): router and place finder are passed in, so it is easy to test |
| A way to spot routes that double back on themselves | `retraced()` in [`lib/geo.ts`](lib/geo.ts) |
| Polite use of community map servers (request spacing and a small cache) | [`lib/providers/http.ts`](lib/providers/http.ts) |
| Swappable adapters for routing, search, places and tiles | [`lib/providers/`](lib/providers) |
| Place search that respects a "no autocomplete" policy | [`components/PlaceField.tsx`](components/PlaceField.tsx) |
| Calm CSS motion with a reduced-motion path and no animation library | [`app/motion.css`](app/motion.css), [`components/motion.ts`](components/motion.ts) |
| Route lines that ink themselves in on a Leaflet map | `ActiveRoute` in [`components/MapView.tsx`](components/MapView.tsx) |
| A share card drawn on the device that hides where a route began and ended | [`lib/postcard.ts`](lib/postcard.ts), [`components/Postcard.tsx`](components/Postcard.tsx) |
| Prompts that make people look around | [`lib/questions.ts`](lib/questions.ts) |

## How routes are chosen

All lines come from a routing engine on mapped ways.

- **The usual:** the router's preferred route.
- **The long way:** a router alternative, or a route recalculated through a point off to one side. It must take at least 12% and 2 minutes longer, fit your time and not double back much.
- **The sidequest:** routed through up to three named OpenStreetMap places, preferring what you picked and falling back to everyday ones such as places of worship, parks and sweet shops. A place is listed only if the final line passes within 60 m of it.
- **When no places can be used** (thin map data or a busy server), the sidequest is a *wander*: a longer way and one thing to look for, labelled as having no listed places.

Afield does not claim a route is scenic, quiet or safe. If something cannot be built, it says why. Times are moving time and exclude stops.

## How it is put together

Next.js (App Router), React, TypeScript, Tailwind CSS and Leaflet.

```text
app/          pages, styles, motion, and two small API routes
components/   the screens: plan, choose, explore, reflect
lib/          route planning, geometry, prompts
lib/providers/ one adapter per outside service
test/         planner and adapter tests
```

The browser talks to `/api/geocode`, `/api/plan` and the tile server. The API routes keep keys private, identify the app to map services, space out requests and cache answers in memory.

| Part | Default | Swap with |
|---|---|---|
| Map tiles | tile.openstreetmap.org | `NEXT_PUBLIC_TILE_URL`, `NEXT_PUBLIC_TILE_ATTRIBUTION` |
| Routing | FOSSGIS OSRM, foot and bike | `ROUTING_PROVIDER`, `OSRM_FOOT_URL`, `OSRM_BIKE_URL`, `ORS_API_KEY` |
| Search | Nominatim | `NOMINATIM_URL` |
| Places | Overpass, with fallbacks | `OVERPASS_URLS` |

To change providers, copy [.env.example](.env.example) to `.env.local`. Run `npm run check` for types, lint, tests and a production build.

## Free services, and their limits

Checked November 2026. Free services can change, so check before you launch. None of the defaults needs an account or a payment method.

| Service | Terms that matter |
|---|---|
| [OpenStreetMap tiles](https://operations.osmfoundation.org/policies/tiles/) | Best effort, may block heavy use. No prefetching or offline download. Needs a `Referer`. |
| [FOSSGIS OSRM](https://routing.openstreetmap.de/about.html) | At most 1 request per second, no heavy use. One plan makes several requests. |
| [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) | At most 1 request per second for the whole app. No autocomplete. |
| [Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API) | Shared and often busy. |
| [openrouteservice](https://openrouteservice.org/) (optional) | Free account and key, with quotas. |
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Non-commercial personal use only, with monthly caps. |

`maps.mail.ru`, one of the Overpass fallbacks, is run by VK in Russia. Remove it from `OVERPASS_URLS` if you would rather not send route areas there.

**This setup suits a small, personal, non-commercial project.** Request spacing and caching are held per server instance, so a popular deployment could exceed community limits and be blocked. Move to a keyed or self-hosted provider before that.

## Privacy

- Nothing is written to cookies, local storage or a database.
- Search text and route points go by POST to the app's server, then to the map services above, which keep their own logs.
- The server caches answers in memory for up to 24 hours (search), 1 hour (places) and 10 minutes (routes). It does not log queries or coordinates.
- The tile server sees which map areas your browser loads.

## Honest status

This is an early personal project. The [live demo](https://afield-kappa.vercel.app) runs on free community services, so it can be slow.

- The free place servers sometimes fail to answer. When that happens there is no sidequest route; try again in a minute.

- Not turn-by-turn navigation: no voice, rerouting or off-route warnings.
- Your position updates only while the page is on screen.
- Reloading, swiping back or the phone discarding the tab ends the outing.
- Place coverage depends on what volunteers have mapped. Opening hours and access are not checked.
- Straight-line distance is limited to 8 km walking and 20 km cycling.
- It has not been tested on a real iPhone or Safari.

Ideas next: a loop for when you have nowhere in particular to be. [Contributions are welcome](CONTRIBUTING.md).

## License

Code is [MIT](LICENSE) © 2026 mannp-ai.

**The illustration (`public/slow-street.webp`) and the screenshots showing it are not covered by that license.** Please use your own artwork in your copy.

Map data in the app and screenshots © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
