# Afield

**Take the long way.** Say where you are headed, whether you are walking or cycling, and how long you have. Afield offers the direct route, a longer one and a sidequest past places mapped nearby, then ends the outing with a few questions for your own notebook.

No accounts, database, analytics or saved history. Everything lives in the open tab.

## Run it

Needs Node 22.18 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # types, lint, tests, production build
```

No keys or `.env` file are required. To change providers, copy [.env.example](.env.example) to `.env.local`.

## How it is put together

| Part | Where | Default | Swap with |
|---|---|---|---|
| Map tiles (MapProvider) | `lib/providers/map.ts` | tile.openstreetmap.org via Leaflet | `NEXT_PUBLIC_TILE_URL`, `NEXT_PUBLIC_TILE_ATTRIBUTION` |
| Routing (RoutingProvider) | `lib/providers/routing.ts` | FOSSGIS OSRM, foot and bike | `ROUTING_PROVIDER`, `OSRM_*_URL`, `ORS_API_KEY` |
| Search (GeocodingProvider) | `lib/providers/geocoding.ts` | Nominatim | `NOMINATIM_URL` |
| Places | `lib/providers/places.ts` | Overpass, with fallbacks | `OVERPASS_URLS` |
| Route planning | `lib/planner.ts` | | |
| Screens | `components/` | | |

The browser talks to two small Next.js routes (`/api/geocode`, `/api/plan`) and to the tile server. The routes hide keys, identify the app to map services, space out requests and cache answers in memory.

## Away from the screen

Setting off opens a quiet "Put me away" page with one thing to look for; the map is one tap behind it. The reflection screen asks about that same thing first. The prompts are in [lib/questions.ts](lib/questions.ts) and, like everything else, are never saved.

## Motion

Motion tokens and every animation live in [app/motion.css](app/motion.css), with script timings in [lib/motion.ts](lib/motion.ts). No animation library is used.

- Only opacity, translate, scale, transform and SVG strokes move.
- The first-screen illustration fades in once and then stays still.
- The waiting line loops while a request is in flight. It shows activity, not progress.
- Route lines are inked in by animating the stroke only; the geometry is the router's.
- With "reduce motion" turned on, entrances become short fades and nothing else moves.

## How routes are chosen

All lines come from the routing engine on mapped ways. Nothing is drawn by hand.

- **The usual:** the router's preferred route.
- **The long way:** a router alternative, or a route recalculated through a point off to one side. It must take at least 12% and 2 minutes longer, fit your time and not double back much.
- **The sidequest:** routed through up to three named OpenStreetMap places. A place is listed only if the final line passes within 60 m of it.

Afield does not claim a route is scenic, quiet or safe. If something cannot be built, it says why. Times are moving time and exclude stops.

## Services, limits and cost

Checked November 2026. Free services can change; check before you launch. None of the defaults needs an account or a payment method.

| Service | Terms that matter | Attribution |
|---|---|---|
| [OSM tiles](https://operations.osmfoundation.org/policies/tiles/) | Best effort, no guarantee, may block heavy use. No prefetching or offline download. Needs a `Referer`. | On the map |
| [FOSSGIS OSRM](https://routing.openstreetmap.de/about.html) | At most 1 request per second, no heavy use. One plan makes several requests. | On the map, with "Fix the map" |
| [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) | At most 1 request per second for the whole app. No autocomplete. Cache results. | Under search results |
| [Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API) | Shared, often overloaded. Main instance guideline: under 10,000 queries a day, far fewer for regular use. | OpenStreetMap, ODbL |
| [openrouteservice](https://openrouteservice.org/) (optional) | Free account and key; quotas shown in your HeiGIT account. Host is now `api.heigit.org`. | On the map |
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Non-commercial personal use only. Monthly caps (about 1M function calls, 100 GB transfer); features pause if exceeded. | |

`maps.mail.ru`, one of the Overpass fallbacks, is run by VK in Russia. Remove it from `OVERPASS_URLS` if you would rather not send route areas there.

**This setup suits a small, personal, non-commercial project.** The one-per-second spacing and the cache are held per server instance. If Vercel runs several instances, or the app gets popular, the combined traffic can break the community limits and get you blocked. Before that happens, move to a keyed or self-hosted provider.

## Deploy to Vercel (free)

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project**, import it and keep the detected Next.js settings. Pick the Hobby plan.
3. Set `APP_USER_AGENT` to something that identifies you, for example `Afield/0.1 (+https://your-app.vercel.app)`.
4. Deploy. The free `*.vercel.app` address is enough, and its HTTPS is what lets phones share location.

For openrouteservice, also set `ROUTING_PROVIDER=openrouteservice` and `ORS_API_KEY`.

## Privacy

- Afield writes nothing to cookies, local storage or a database.
- Search text and route points are sent by POST to this app's server, then to the map services above, which keep their own logs.
- The server caches answers in memory for up to 24 hours (search), 1 hour (places) and 10 minutes (routes). It does not log queries or coordinates.
- The tile server sees which map areas your browser loads.
- Fonts are downloaded at build time and served from your own site.

## Known limitations

- Not turn-by-turn navigation. No voice, rerouting or off-route warnings.
- Your position updates only while the page is on screen. There is no background tracking.
- Reloading, swiping back or the phone discarding the tab ends the session.
- Place coverage depends on what volunteers have mapped. Opening hours and access are not checked.
- "Independent cafés" means cafés with no chain brand recorded in OpenStreetMap.
- Straight-line distance is limited to 8 km walking and 20 km cycling.
- Planning usually takes 5 to 15 seconds and can take longer when place servers are busy.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
