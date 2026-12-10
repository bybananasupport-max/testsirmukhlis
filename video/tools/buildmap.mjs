// Precompute projected SVG paths for the Southeast Asia map (world-atlas 50m).
import fs from "node:fs";
import { feature } from "topojson-client";
import { geoMercator, geoPath } from "d3-geo";

const topo = JSON.parse(fs.readFileSync("node_modules/world-atlas/countries-50m.json", "utf8"));
const all = feature(topo, topo.objects.countries).features;
const GRAB = { "458": "Malaysia", "702": "Singapore", "360": "Indonesia", "764": "Thailand", "704": "Vietnam", "608": "Philippines", "104": "Myanmar", "116": "Cambodia" };
// frame the region inside the right part of a 1920x1080 canvas (presenter sits on the left)
const box = { type: "Feature", geometry: { type: "MultiPoint", coordinates: [[92, -11], [127, 23.5]] } };
const proj = geoMercator().fitExtent([[640, 70], [1860, 1010]], box);
const path = geoPath(proj).digits(1);
const countries = all
  .map((f) => {
    const [[x0, y0], [x1, y1]] = path.bounds(f);
    return { id: f.id, name: f.properties.name, grab: !!GRAB[f.id], d: path(f), bb: [x0, y0, x1, y1] };
  })
  .filter((c) => c.d && c.bb[2] > 0 && c.bb[0] < 2400 && c.bb[3] > -200 && c.bb[1] < 1300);
const city = (name, lon, lat, id) => ({ name, id, xy: proj([lon, lat]).map((v) => Math.round(v * 10) / 10) });
const pins = [
  city("Malaysia", 101.69, 3.14, "458"),
  city("Indonesia", 106.85, -6.2, "360"),
  city("Thailand", 100.5, 13.75, "764"),
  city("Vietnam", 105.85, 21.03, "704"),
  city("Philippines", 120.98, 14.6, "608"),
  city("Myanmar", 96.16, 16.87, "104"),
  city("Cambodia", 104.92, 11.56, "116"),
];
const hq = city("Singapore", 103.82, 1.35, "702");
fs.writeFileSync("video/src/data/sea-map.json", JSON.stringify({ countries, pins, hq }));
console.log(countries.length, "countries;", "SG at", hq.xy, "; grab:", countries.filter((c) => c.grab).map((c) => c.name).join(", "));
