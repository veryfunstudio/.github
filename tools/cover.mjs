import { boards, directions, marked, tiles } from "./studio.mjs";

const faces = {
  D: ["#ffbd92", "#ff865b", "#ad4325"],
  L: ["#e1ceff", "#ae94f8", "#7152b7"],
  R: ["#fff4a2", "#f8cb55", "#b27921"],
  U: ["#adf7d3", "#51d6a7", "#248663"],
};

const palettes = {
  light: {
    base: "#faf5e9", halo: "#f6d9bd", ink: "#132322", secondary: "#435552", orbit: "#dbb080",
    accent: "#d94720", dot: "#ba7449", chip: "#113e36", glyph: "#f7ffee", edge: "#d5cdbb",
  },
  dark: {
    base: "#11191c", halo: "#183c37", ink: "#fff7e8", secondary: "#bdd1c9", orbit: "#33695a",
    accent: "#ff905f", dot: "#5a887c", chip: "#9bf4cf", glyph: "#10241d", edge: "#2d4943",
  },
};
const fonts = "Arial, Helvetica, sans-serif";
const mono = "ui-monospace, Menlo, Consolas, monospace";

export const covers = Object.keys(palettes).flatMap((theme) =>
  ["desktop", "mobile"].map((layout) => ({
    theme, layout, path: `assets/veryfun-first-light/studio-${theme}-${layout}.svg`,
  })),
);

function gradients() {
  return Object.entries(faces).map(([key, [top, bottom]]) =>
    `<linearGradient id="face-${key}" x1="0" y1="0" x2=".18" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`
  ).join("\n");
}

function tile({ id, x, y, direction }) {
  return `<g id="tile-${id}" transform="translate(${(x - 2) * 92} ${(y - 2) * 92})">
  <rect x="-43" y="-33" width="86" height="83" rx="22" fill="#03090b" opacity=".75"/>
  <rect x="-42" y="-37" width="84" height="82" rx="21" fill="${faces[direction][2]}"/>
  <rect x="-42" y="-44" width="84" height="82" rx="21" fill="url(#face-${direction})" stroke="#ffffff" stroke-opacity=".75" stroke-width="2"/>
  <path d="M-35 -32Q-31 -41 -19 -41H20Q32 -41 36 -31" stroke="#fff" stroke-opacity=".65" stroke-width="3" stroke-linecap="round" fill="none"/>
  <path d="M0 18V-18M-17 -1L0 -18 17 -1" fill="none" stroke="#16222d" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" transform="translate(0 -3) rotate(${directions[direction].turn})"/>
</g>`;
}

function marker(t, i, color) {
  const vertical = t.y === 0;
  const sign = Math.sign(t.x - 2);
  const x = vertical ? 0 : 299 * sign;
  const y = vertical ? -295 : -3;
  return `<g id="choice-${i + 1}-${t.id}" transform="translate(${x} ${y})">
  <path d="${vertical ? "M0 24V51" : `M${-24 * sign} 0H${-56 * sign}`}" stroke="${color.ink}" stroke-width="5" stroke-linecap="round"/>
  <circle r="33" fill="${color.ink}" stroke="${color.base}" stroke-width="5"/>
  <text y="13" font-family="${fonts}" font-weight="700" font-size="37" fill="${color.base}" text-anchor="middle">${i + 1}</text>
</g>`;
}

function board(palette, cx, cy, zoom) {
  const cells = tiles();
  const unoccupied = Array.from({ length: 25 }, (_, index) => index).filter((id) => !cells.some((cell) => cell.id === id));
  const pads = unoccupied.map((id) =>
    `<circle cx="${(id % 5 - 2) * 92}" cy="${(Math.floor(id / 5) - 2) * 92}" r="5" fill="#35494a"/>`
  );
  return `<g transform="translate(${cx} ${cy}) scale(${zoom})">
  <rect x="-248" y="-228" width="496" height="491" rx="48" fill="#060d11" opacity=".17"/>
  <rect x="-246" y="-240" width="492" height="492" rx="44" fill="#28433e" stroke="#162825" stroke-width="3"/>
  <rect x="-246" y="-248" width="492" height="492" rx="44" fill="url(#felt)" stroke="#43655b" stroke-width="3"/>
  <rect x="-236" y="-238" width="472" height="472" rx="36" fill="none" stroke="#263e39" stroke-width="2"/>
  ${pads.join("\n  ")}
  ${cells.map(tile).join("\n  ")}
  ${marked.map((id, i) => marker(cells.find((t) => t.id === id), i, palette)).join("\n  ")}
</g>`;
}

function play(color, x, y, scale, label) {
  const wide = label !== "Play";
  const width = wide ? 436 : 200;
  return `<g transform="translate(${x} ${y}) scale(${scale})">
  <rect width="${width}" height="92" rx="46" fill="${color.chip}"/>
  <path d="M42 29Q37 26 37 33V59Q37 66 43 62L67 48Q71 46 66 43Z" fill="${color.glyph}"/>
  <text x="84" y="59" fill="${color.glyph}" font-size="${wide ? 36 : 40}" font-weight="700" letter-spacing="-1">${label}</text>${wide ? `
  <path d="M365 60 393 32M365 32H393V60" fill="none" stroke="${color.glyph}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
</g>`;
}

function brand(color, x, y, scale) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
  <path d="M0 0H16L43 48H27Z" fill="#ed7038"/>
  <path d="M37 0H68L62 12H49V19H59L53 30H49L43 48 34 32 41 23 30 11Z" fill="${color.ink}"/>
  <circle cx="55" cy="44" r="3.5" fill="#efa829"/><circle cx="65" cy="44" r="3.5" fill="#8ba77d"/>
  <text x="84" y="36" fill="${color.ink}" font-size="34" letter-spacing="-1.35" font-weight="700">VeryFun Studio</text>
</g>`;
}

function title(p, mobile) {
  const x = mobile ? 32 : 69;
  const y = mobile ? 128 : 312;
  const size = mobile ? 87 : 153;
  return `<text x="${x}" y="${y}" fill="${p.ink}" font-size="${size}" font-weight="750" letter-spacing="${mobile ? -5 : -9}">Arrow<tspan dx="${mobile ? 15 : 26}" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-weight="600" letter-spacing="${mobile ? -4 : -8}" fill="${p.accent}">Out</tspan></text>`;
}

function sky(palette, x, y, zoom) {
  return `<g transform="translate(${x} ${y}) scale(${zoom})">
  <circle r="580" fill="url(#halo)"/>
  <circle r="493" fill="url(#dots)"/>
  <g fill="none" stroke="${palette.orbit}" stroke-width="2">
    <circle r="368" opacity=".64"/><circle r="415" stroke-dasharray="6 13" opacity=".72"/>
    <path d="M-306 -204A368 368 0 0 1 -242 -277M304 206A368 368 0 0 1 245 275" stroke-width="5" stroke-linecap="round"/>
  </g>
  <g fill="${palette.accent}">
    <path d="M-314 -195Q-313 -166 -289 -164Q-314 -164 -314 -134Q-315 -164 -339 -164Q-314 -166 -314 -195"/>
    <circle cx="303" cy="209" r="8"/>
  </g>
  <path d="M290 -234Q290 -209 312 -209Q290 -209 290 -184Q290 -209 268 -209Q290 -209 290 -234" fill="${palette.ink}"/>
</g>`;
}

export function cover({ theme, layout }) {
  const p = palettes[theme], mobile = layout === "mobile";
  const [w, h, cx, cy, zoom] = mobile ? [720, 738, 360, 464, 0.98] : [1600, 672, 1178, 362, 1.04];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="name description" font-family="${fonts}">
<title id="name">VeryFun Studio · Arrow Out</title>
<desc id="description">First light. Which marked arrow has a clear path out of the board?</desc>
<defs>
  <clipPath id="frame"><rect width="${w}" height="${h}" rx="32"/></clipPath>
  <linearGradient id="felt" x1="0" y1="0" x2=".4" y2="1"><stop stop-color="#1b302e"/><stop offset="1" stop-color="#091315"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="${p.halo}"/><stop offset="1" stop-color="${p.halo}" stop-opacity="0"/></radialGradient>
  <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.65" fill="${p.dot}" opacity=".36"/></pattern>
  ${gradients()}
</defs>
<g clip-path="url(#frame)">
  <rect width="${w}" height="${h}" fill="${p.base}"/>
  ${sky(p, cx, cy, zoom)}
  ${board(p, cx, cy, zoom)}
  ${brand(p, mobile ? 36 : 82, mobile ? 18 : 69, mobile ? 0.73 : 1.1)}
  ${title(p, mobile)}
  ${mobile ? play(p, 478, 45, 1.03, "Play") : `<text x="84" y="391" font-size="39" letter-spacing="-1.2" fill="${p.secondary}">Which marked arrow can leave?</text>
  ${play(p, 83, 477, 1.08, "Play in browser")}
  <text x="597" y="536" font-family="${mono}" font-weight="600" font-size="24" letter-spacing="2" fill="${p.secondary}">01 / ${String(boards).padStart(2, "0")}</text>`}
</g>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="31" fill="none" stroke="${p.edge}" stroke-width="2"/>
</svg>
`;
}
