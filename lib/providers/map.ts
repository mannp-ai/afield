// MapProvider: where tiles come from. Public values only; this file is bundled for the browser.
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export const tiles = {
  url: process.env.NEXT_PUBLIC_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  attribution:
    (process.env.NEXT_PUBLIC_TILE_ATTRIBUTION || OSM) +
    ' · <a href="https://www.openstreetmap.org/fixthemap">Fix the map</a>',
  maxZoom: 19,
};
