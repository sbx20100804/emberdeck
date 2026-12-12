// art.js — all of EMBERDECK's visuals are drawn in code: SVG glyph icons
// for cards and relics, hand-shaped SVG creatures, and a painted canvas
// backdrop for each act of the spire. No image files anywhere.

// ---------- glyph icons (64x64 viewBox, drawn with currentColor) ----------
const P = {
  flame: '<path d="M32 4 C38 16 50 22 50 38 a18 18 0 1 1 -36 0 C14 22 26 16 32 4z"/><path d="M32 26 c4 6 9 8 9 15 a9 9 0 1 1 -18 0 c0-7 5-9 9-15z" fill="#ffe9b0"/>',
  sword: '<path d="M46 4 L60 4 L60 18 L34 44 L26 36 Z"/><path d="M24 34 L34 44 L26 52 L16 42Z"/><rect x="8" y="48" width="14" height="7" rx="3" transform="rotate(45 15 51)"/>',
  shield: '<path d="M32 4 L54 12 V30 C54 46 44 55 32 60 C20 55 10 46 10 30 V12 Z"/><path d="M32 12 L46 17 V30 C46 41 40 48 32 52 C24 48 18 41 18 30 V17Z" fill="rgba(255,255,255,.28)"/>',
  slash: '<path d="M10 52 C24 30 40 16 56 8 C46 26 32 42 14 56Z"/><path d="M8 34 C20 18 34 8 50 4 C40 18 26 30 12 38Z" opacity=".65"/>',
  fangs: '<path d="M14 8 C16 26 20 40 26 54 C28 38 28 22 26 8Z"/><path d="M38 8 C36 22 36 38 38 54 C44 40 48 26 50 8Z"/>',
  dart: '<path d="M54 6 L38 34 L30 26Z"/><path d="M30 26 L14 52 L20 54 L34 34Z"/><path d="M38 34 L52 30 L40 44Z" opacity=".7"/>',
  maul: '<rect x="28" y="24" width="8" height="34" rx="3"/><path d="M10 6 H54 V26 H10Z"/><path d="M10 6 L4 16 L10 26Z M54 6 L60 16 L54 26Z"/>',
  wind: '<path d="M8 22 H42 a9 9 0 1 0 -9-13" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M6 36 H50 a9 9 0 1 1 -9 13" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  brand: '<circle cx="32" cy="32" r="17" fill="none" stroke="currentColor" stroke-width="6"/><path d="M32 4 V20 M32 44 V60 M4 32 H20 M44 32 H60" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  shiv: '<path d="M50 4 L26 40 L18 32Z"/><path d="M18 32 L10 56 L16 58 L26 40Z"/><path d="M44 14 L56 26 L48 30 L38 20Z" opacity=".6"/>',
  fist: '<path d="M18 30 V16 a6 6 0 0 1 12 0 V12 a6 6 0 0 1 12 0 v4 a6 6 0 0 1 10 5 v14 a16 16 0 0 1 -16 16 h-4 a16 16 0 0 1 -16-16 v-9 a6 6 0 0 1 2-4z"/>',
  stance: '<path d="M32 6 L48 16 V34 L32 58 L16 34 V16Z"/><circle cx="32" cy="30" r="8" fill="rgba(255,255,255,.35)"/>',
  boot: '<path d="M20 6 h16 v26 l18 8 v10 H14 V38 h6Z"/><rect x="12" y="50" width="46" height="7" rx="3"/>',
  wire: '<path d="M6 48 C20 20 30 44 40 24 C46 12 52 16 58 10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="58" cy="10" r="5"/><circle cx="6" cy="48" r="5"/>',
  eye: '<path d="M4 32 C16 14 48 14 60 32 C48 50 16 50 4 32Z"/><circle cx="32" cy="32" r="11" fill="#1a0f1e"/><circle cx="32" cy="32" r="5" fill="#ffe9b0"/>',
  breath: '<circle cx="32" cy="32" r="10"/><path d="M32 6 a26 26 0 0 1 22 13 M58 32 a26 26 0 0 1 -13 22 M32 58 a26 26 0 0 1 -22-13 M6 32 a26 26 0 0 1 13-22" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  wall: '<path d="M8 14 h14 v10 h12 V14 h14 v10 h8 v32 H8Z"/><path d="M8 36 h48 M22 24 v12 M42 24 v12 M32 36 v20" stroke="rgba(0,0,0,.35)" stroke-width="4"/>',
  heart: '<path d="M32 56 C10 40 6 26 12 16 C18 6 30 8 32 18 C34 8 46 6 52 16 C58 26 54 40 32 56Z"/>',
  spark: '<path d="M36 4 L14 38 H30 L26 60 L52 24 H36Z"/>',
  wave: '<path d="M6 44 C14 22 26 12 40 12 C52 12 58 22 58 32 C58 24 50 20 44 24 C36 29 38 40 46 44 L58 52 H6Z"/>',
  drop: '<path d="M32 4 C38 18 50 26 50 40 a18 18 0 1 1 -36 0 C14 26 26 18 32 4z"/><circle cx="25" cy="40" r="5" fill="rgba(255,255,255,.4)"/>',
  charge: '<path d="M8 18 L34 32 L8 46 L16 32Z"/><path d="M30 12 L58 32 L30 52 L40 32Z"/>',
  sigil: '<circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="5"/><path d="M32 14 L44 42 H20Z"/><circle cx="32" cy="34" r="5"/>',
  dice: '<rect x="10" y="10" width="44" height="44" rx="9"/><circle cx="22" cy="22" r="5" fill="#1a0f1e"/><circle cx="42" cy="22" r="5" fill="#1a0f1e"/><circle cx="32" cy="32" r="5" fill="#1a0f1e"/><circle cx="22" cy="42" r="5" fill="#1a0f1e"/><circle cx="42" cy="42" r="5" fill="#1a0f1e"/>',
  mirror: '<ellipse cx="32" cy="28" rx="19" ry="24"/><ellipse cx="32" cy="28" rx="12" ry="17" fill="rgba(255,255,255,.35)"/><rect x="28" y="50" width="8" height="11" rx="3"/>',
  core: '<circle cx="32" cy="32" r="13"/><path d="M32 4 L38 18 H26Z M32 60 L26 46 H38Z M4 32 L18 26 V38Z M60 32 L46 38 V26Z M12 12 L24 20 L16 28Z M52 12 L48 28 L40 20Z M12 52 L16 36 L24 44Z M52 52 L40 44 L48 36Z"/>',
  veil: '<path d="M14 58 C10 34 18 12 32 6 C46 12 54 34 50 58 C42 50 38 58 32 52 C26 58 22 50 14 58Z"/><circle cx="25" cy="28" r="3.5" fill="#1a0f1e"/><circle cx="39" cy="28" r="3.5" fill="#1a0f1e"/>',
  drum: '<ellipse cx="32" cy="18" rx="22" ry="9"/><path d="M10 18 v24 c0 5 10 9 22 9 s22-4 22-9 V18 c0 5-10 9-22 9 s-22-4-22-9z"/><path d="M14 4 L28 16 M50 4 L36 16" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  thorns: '<path d="M32 60 C30 40 30 24 34 6 L40 22 L52 12 L46 28 L58 26 L44 38 L54 46 L38 46 L42 60Z"/>',
  skin: '<path d="M32 4 L52 14 V32 C52 46 43 54 32 60 C21 54 12 46 12 32 V14Z"/><path d="M32 14 L43 19 V32 C43 41 38 47 32 50 C26 47 21 41 21 32 V19Z" fill="rgba(255,255,255,.3)"/>',
  pyre: '<path d="M14 56 L50 30 M50 56 L14 30" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M32 2 C37 12 46 16 46 27 a14 14 0 1 1 -28 0 C18 16 27 12 32 2z"/>',
  lunge: '<path d="M6 50 L40 16 L34 10 L52 6 L58 24 L52 18 L18 52Z"/><path d="M6 58 L20 44 L26 50 L14 60Z"/>',
  nova: '<circle cx="32" cy="32" r="11"/><path d="M32 2 L37 20 H27Z M32 62 L27 44 H37Z M2 32 L20 27 V37Z M62 32 L44 37 V27Z M10 10 L24 20 L17 27Z M54 10 L47 27 L40 20Z M10 54 L17 37 L24 44Z M54 54 L40 44 L47 37Z"/>',
  kindling: '<path d="M12 52 L44 36 M52 52 L20 36" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M32 4 C36 13 44 17 44 26 a12 12 0 1 1 -24 0 C20 17 28 13 32 4z"/>',
  star: '<path d="M32 4 L39 24 L60 24 L43 37 L49 58 L32 45 L15 58 L21 37 L4 24 L25 24Z"/>',
  hourglass: '<path d="M18 6 h28 M18 58 h28" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M22 6 C22 24 42 26 42 6 M22 58 C22 40 42 38 42 58" fill="none" stroke="currentColor" stroke-width="5"/><path d="M26 52 L32 40 L38 52Z"/>',
  colossus: '<circle cx="32" cy="14" r="9"/><path d="M12 60 V34 a20 14 0 0 1 40 0 V60 h-12 V42 h-16 v18Z"/>',
  scythe: '<path d="M18 60 C16 36 24 14 46 6 C34 20 28 38 30 58Z"/><path d="M46 6 C52 14 56 22 57 30 C48 24 40 14 38 8Z"/>',
  phoenix: '<path d="M32 58 C26 44 12 40 6 22 C16 26 22 24 26 16 C24 8 28 3 32 2 C36 3 40 8 38 16 C42 24 48 26 58 22 C52 40 38 44 32 58Z"/><circle cx="32" cy="20" r="4" fill="#ffe9b0"/>',
  lantern: '<rect x="22" y="14" width="20" height="34" rx="5"/><path d="M26 14 a6 6 0 0 1 12 0 M20 54 h24" stroke="currentColor" stroke-width="5" fill="none"/><path d="M32 22 C35 28 39 30 39 36 a7 7 0 1 1 -14 0 C25 30 29 28 32 22z" fill="#ffe9b0"/>',
  arc: '<path d="M10 56 A34 34 0 0 1 54 8 L58 22 A24 24 0 0 0 24 50Z"/><path d="M54 8 L44 12 L56 20Z"/>',
  charm: '<circle cx="32" cy="38" r="17"/><path d="M32 27 C35 33 39 35 39 41 a7 7 0 1 1 -14 0 C25 35 29 33 32 27z" fill="#ffe9b0"/><path d="M18 6 L32 22 L46 6" fill="none" stroke="currentColor" stroke-width="5"/>',
  kettle: '<path d="M18 26 h28 v18 a12 12 0 0 1 -12 12 h-4 a12 12 0 0 1 -12-12Z"/><path d="M46 30 L58 22 L56 34 L46 38Z M18 32 L8 26 L12 40 L18 40Z"/><path d="M24 26 a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="5"/>',
  stone: '<path d="M12 44 L22 18 L44 12 L56 34 L46 54 L20 56Z"/><path d="M22 18 L34 34 L46 54 M34 34 L56 34" stroke="rgba(0,0,0,.3)" stroke-width="4" fill="none"/>',
  cloak: '<path d="M32 4 C44 10 52 24 54 58 L40 50 L32 58 L24 50 L10 58 C12 24 20 10 32 4Z"/><circle cx="32" cy="18" r="7" fill="rgba(0,0,0,.35)"/>',
  purse: '<path d="M24 14 h16 l4 10 c8 6 10 12 8 20 a20 14 0 0 1 -40 0 c-2-8 0-14 8-20Z"/><rect x="22" y="8" width="20" height="8" rx="3"/><circle cx="32" cy="38" r="7" fill="#ffe9b0"/>',
  oil: '<path d="M28 6 h8 v10 l8 10 v26 a6 6 0 0 1 -6 6 H26 a6 6 0 0 1 -6-6 V26 l8-10Z"/><path d="M20 38 h24 v14 a6 6 0 0 1 -6 6 H26 a6 6 0 0 1 -6-6Z" fill="rgba(255,233,176,.75)"/>',
  pauldron: '<path d="M8 40 a24 20 0 0 1 48 0 l-4 12 H12Z"/><path d="M20 24 L14 8 L28 18 M44 24 L50 8 L36 18" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="round"/>',
  feather: '<path d="M50 6 C30 10 14 28 12 52 L8 58 L14 56 C38 54 54 36 56 14 C56 9 54 6 50 6Z"/><path d="M14 52 C24 36 38 22 52 12" stroke="rgba(0,0,0,.3)" stroke-width="4" fill="none"/>',
  seal: '<circle cx="32" cy="30" r="20"/><path d="M32 18 L36 27 L45 27 L38 33 L41 42 L32 36 L23 42 L26 33 L19 27 L28 27Z" fill="#ffe9b0"/><path d="M22 46 L16 60 L28 54 M42 46 L48 60 L36 54"/>',
  idol: '<rect x="20" y="18" width="24" height="34" rx="6"/><circle cx="27" cy="32" r="3.5" fill="#ffe9b0"/><circle cx="37" cy="32" r="3.5" fill="#ffe9b0"/><path d="M26 44 h12" stroke="#ffe9b0" stroke-width="4" stroke-linecap="round"/><path d="M24 18 L18 6 M40 18 L46 6" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  vial: '<path d="M27 6 h10 v14 l10 16 a16 16 0 1 1 -30 0 l10-16Z"/><circle cx="27" cy="42" r="4" fill="#ffe9b0"/><circle cx="38" cy="48" r="3" fill="#ffe9b0"/>',
  cinder: '<circle cx="32" cy="34" r="20"/><path d="M20 26 a14 14 0 0 1 20-6 M44 42 a14 14 0 0 1 -20 6" stroke="#ffe9b0" stroke-width="5" fill="none" stroke-linecap="round"/>',
  shrine: '<path d="M10 26 h44 l-6 16 a18 12 0 0 1 -32 0Z"/><path d="M32 2 C36 9 42 12 42 19 a10 8 0 1 1 -20 0 C22 12 28 9 32 2z"/><rect x="24" y="50" width="16" height="8" rx="2"/>',
  anvil: '<path d="M6 22 h40 l12-8 v12 l-14 6 v10 h8 v10 H14 V42 h10 V32 L6 30Z"/>',
  pilgrim: '<circle cx="32" cy="14" r="8"/><path d="M20 58 C20 40 24 26 32 24 C40 26 44 40 44 58Z"/><path d="M46 8 v50" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  sprite: '<circle cx="32" cy="30" r="15"/><path d="M20 20 L8 8 L24 12 M44 20 L56 8 L40 12" /><circle cx="26" cy="28" r="3" fill="#1a0f1e"/><circle cx="38" cy="28" r="3" fill="#1a0f1e"/><path d="M26 38 a8 6 0 0 0 12 0" stroke="#1a0f1e" stroke-width="4" fill="none" stroke-linecap="round"/>',
  coin: '<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="17" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="4"/><path d="M32 20 v24 M25 26 a7 5 0 0 1 14 0 a7 5 0 0 1 -14 7 a7 5 0 0 0 14 0" stroke="rgba(0,0,0,.35)" stroke-width="4" fill="none"/>',
  campfire: '<path d="M12 54 L52 40 M52 54 L12 40" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M32 4 C38 15 48 20 48 32 a16 16 0 1 1 -32 0 C16 20 26 15 32 4z"/>',
  shop: '<path d="M12 24 L18 8 h28 l6 16 a8 8 0 0 1 -13 6 a9 9 0 0 1 -14 0 a8 8 0 0 1 -13-6Z"/><path d="M16 36 v20 h32 V36 h-9 a9 9 0 0 1 -14 0Z"/>',
  question: '<path d="M22 22 a11 11 0 1 1 16 10 c-4 2-6 4-6 10" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><circle cx="32" cy="54" r="5"/>',
  skull: '<path d="M32 4 a24 22 0 0 1 24 22 c0 10-5 15-10 18 v10 H18 V44 C13 41 8 36 8 26 A24 22 0 0 1 32 4Z"/><circle cx="22" cy="30" r="6" fill="#1a0f1e"/><circle cx="42" cy="30" r="6" fill="#1a0f1e"/><path d="M32 38 l-4 8 h8Z" fill="#1a0f1e"/>',
  crown: '<path d="M8 48 L12 18 L26 32 L32 12 L38 32 L52 18 L56 48Z"/><rect x="8" y="50" width="48" height="7" rx="3"/>',
  deck: '<rect x="14" y="8" width="34" height="46" rx="5" transform="rotate(-8 31 31)"/><rect x="18" y="8" width="34" height="46" rx="5" transform="rotate(7 35 31)" opacity=".75"/>',
  book: '<path d="M32 14 C24 8 14 8 8 10 V54 C14 52 24 52 32 58 C40 52 50 52 56 54 V10 C50 8 40 8 32 14Z"/><path d="M32 14 V58" stroke="rgba(0,0,0,.3)" stroke-width="4"/>',
};

export function icon(name, hue = 32, size = 64) {
  const body = P[name] || P.flame;
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="color:hsl(${hue} 85% 66%)" fill="hsl(${hue} 85% 62%)" aria-hidden="true">${body}</svg>`;
}

// Art window backdrop for a card: layered radial glow in the card's hue.
export function cardArtBg(hue) {
  return `background:radial-gradient(circle at 50% 78%, hsl(${hue} 90% 55% / .85), transparent 62%),` +
    `radial-gradient(circle at 22% 18%, hsl(${(hue + 50) % 360} 80% 60% / .45), transparent 55%),` +
    `linear-gradient(180deg, hsl(${hue} 45% 20%), hsl(${hue} 55% 9%))`;
}

// ---------- creatures ----------
// Each foe is a layered silhouette: body, features, glowing eyes.
// `h` is the foe's hue; shapes are authored in a 200x200 box.
function eyes(x1, x2, y, r = 5, color = '#ffd98a') {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${color}"/>`;
}
const CREATURES = {
  imp: h => `<path d="M100 178 C62 178 48 140 56 104 C40 92 30 66 38 44 C52 58 64 62 74 58 C78 40 88 28 100 24 C112 28 122 40 126 58 C136 62 148 58 162 44 C170 66 160 92 144 104 C152 140 138 178 100 178Z" fill="hsl(${h} 62% 34%)"/>
    <path d="M70 66 L52 34 L84 52Z M130 66 L148 34 L116 52Z" fill="hsl(${h} 70% 46%)"/>
    <path d="M62 150 q38 22 76 0 l-6 26 q-32 12-64 0Z" fill="hsl(${h} 55% 24%)"/>${eyes(84, 116, 96, 6)}
    <path d="M84 124 q16 12 32 0 l-5 12 h-7 l-4-8-4 8 h-7Z" fill="#ffe9c4"/>`,
  rat: h => `<ellipse cx="100" cy="138" rx="62" ry="42" fill="hsl(${h} 45% 36%)"/>
    <circle cx="52" cy="112" r="17" fill="hsl(${h} 45% 42%)"/><circle cx="52" cy="112" r="9" fill="hsl(${h} 70% 62%)"/>
    <path d="M146 128 C176 118 188 96 184 70 C196 104 182 140 150 150Z" fill="hsl(${h} 60% 50%)"/>
    <path d="M38 140 L14 152 L40 156Z" fill="hsl(${h} 40% 30%)"/>${eyes(66, 92, 130, 5.5, '#ff9a5a')}
    <path d="M30 158 h18 M34 166 h14" stroke="#ffe9c4" stroke-width="4" stroke-linecap="round"/>
    <path d="M70 96 q30-16 58-4" stroke="hsl(${h} 85% 58%)" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  cultist: h => `<path d="M100 14 C132 14 148 44 146 78 L158 182 H42 L54 78 C52 44 68 14 100 14Z" fill="hsl(${h} 42% 30%)"/>
    <ellipse cx="100" cy="66" rx="30" ry="36" fill="#12081c"/>${eyes(88, 112, 62, 4.5, '#c9a8ff')}
    <path d="M64 182 L76 104 M136 182 L124 104" stroke="hsl(${h} 55% 44%)" stroke-width="7"/>
    <circle cx="100" cy="128" r="13" fill="none" stroke="#ffb066" stroke-width="5"/>
    <path d="M100 118 c4 6 8 8 8 13 a8 8 0 1 1 -16 0 c0-5 4-7 8-13z" fill="#ff9a3d"/>`,
  slime: h => `<path d="M34 178 C26 118 52 66 100 60 C148 66 174 118 166 178Z" fill="hsl(${h} 55% 38%)"/>
    <path d="M52 168 C48 124 66 88 100 82 C134 88 152 124 148 168Z" fill="hsl(${h} 60% 48%)"/>
    <circle cx="72" cy="120" r="10" fill="hsl(${h} 70% 62% / .8)"/><circle cx="128" cy="104" r="7" fill="hsl(${h} 70% 62% / .8)"/>
    <circle cx="112" cy="146" r="12" fill="hsl(${h} 70% 62% / .65)"/>${eyes(84, 118, 112, 6, '#eaffea')}
    <path d="M86 140 q14 10 28 0" stroke="#12301c" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  bat: h => `<path d="M100 84 C76 52 40 38 8 48 C22 66 20 84 10 100 C28 100 38 110 42 126 C56 110 76 104 92 112 L100 96 L108 112 C124 104 144 110 158 126 C162 110 172 100 190 100 C180 84 178 66 192 48 C160 38 124 52 100 84Z" fill="hsl(${h} 48% 32%)"/>
    <ellipse cx="100" cy="122" rx="26" ry="34" fill="hsl(${h} 52% 40%)"/>
    <path d="M84 94 L76 66 L96 84Z M116 94 L124 66 L104 84Z" fill="hsl(${h} 55% 44%)"/>${eyes(90, 110, 114, 5, '#ff8a7a')}
    <path d="M90 134 l5 10 5-10 5 10 5-10" fill="#ffe9c4"/>`,
  knight: h => `<path d="M58 182 L66 104 H134 L142 182Z" fill="hsl(${h} 30% 34%)"/>
    <path d="M66 104 L100 88 L134 104 L128 140 H72Z" fill="hsl(${h} 34% 44%)"/>
    <path d="M72 84 a28 30 0 0 1 56 0 v22 H72Z" fill="hsl(${h} 28% 52%)"/>
    <rect x="80" y="78" width="40" height="8" rx="4" fill="#0e1420"/>${eyes(90, 110, 82, 3.5, '#ffb066')}
    <path d="M100 54 C108 34 124 24 142 26 C130 38 124 48 122 60Z" fill="#e8563a"/>
    <path d="M140 96 L178 60 L186 68 L152 108Z" fill="#cfd8e8"/><path d="M46 100 h26 v44 a13 16 0 0 1 -26 0Z" fill="hsl(${h} 45% 50%)" stroke="#ffb066" stroke-width="4"/>`,
  spider: h => `<path d="M64 120 L18 84 M60 142 L10 132 M66 162 L26 182 M136 120 L182 84 M140 142 L190 132 M134 162 L174 182" stroke="hsl(${h} 45% 28%)" stroke-width="11" stroke-linecap="round"/>
    <ellipse cx="100" cy="134" rx="46" ry="44" fill="hsl(${h} 52% 34%)"/>
    <circle cx="100" cy="88" r="27" fill="hsl(${h} 55% 40%)"/>
    <path d="M84 150 q16-34 32 0 q-16 12-32 0" fill="#ffb066"/>${eyes(88, 112, 84, 5.5, '#ff6a5a')}
    <circle cx="76" cy="96" r="3.5" fill="#ff6a5a"/><circle cx="124" cy="96" r="3.5" fill="#ff6a5a"/>
    <path d="M86 106 l6 14 6-12 6 12 6-14" fill="#ffe9c4"/>`,
  golem: h => `<path d="M56 182 L50 96 L74 62 H126 L150 96 L144 182Z" fill="hsl(${h} 22% 38%)"/>
    <path d="M74 62 L100 44 L126 62 L118 88 H82Z" fill="hsl(${h} 24% 46%)"/>
    <path d="M50 96 L18 130 L34 182 L56 182Z M150 96 L182 130 L166 182 L144 182Z" fill="hsl(${h} 20% 32%)"/>
    <circle cx="100" cy="128" r="17" fill="#ff7a2f"/><circle cx="100" cy="128" r="9" fill="#ffd98a"/>${eyes(88, 112, 72, 4.5, '#ffb066')}
    <path d="M64 108 l18 14 M136 108 l-18 14" stroke="hsl(${h} 90% 58%)" stroke-width="5" stroke-linecap="round"/>`,
  witch: h => `<path d="M100 66 C126 66 140 92 138 122 L148 182 H52 L62 122 C60 92 74 66 100 66Z" fill="hsl(${h} 45% 30%)"/>
    <ellipse cx="100" cy="96" rx="24" ry="28" fill="#e8c8b0"/>${eyes(91, 109, 94, 3.8, '#3a1440')}
    <path d="M52 74 C70 40 88 22 118 8 C112 30 118 44 132 56 C150 58 158 68 156 76 C124 64 78 64 52 74Z" fill="hsl(${h} 50% 24%)"/>
    <circle cx="148" cy="128" r="14" fill="#b48aff"/><circle cx="143" cy="122" r="5" fill="#e8dcff"/>
    <path d="M84 122 q16 10 32 0" stroke="#8a4a6a" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  hound: h => `<ellipse cx="102" cy="132" rx="58" ry="40" fill="hsl(${h} 58% 34%)"/>
    <path d="M52 118 L16 132 L44 152 L66 140Z" fill="hsl(${h} 58% 40%)"/>
    <path d="M58 104 L44 66 L78 88Z M84 96 L82 58 L104 86Z" fill="hsl(${h} 62% 44%)"/>
    <path d="M156 116 C178 104 186 82 180 58 C194 92 184 128 158 140Z" fill="#ff7a2f"/>
    <path d="M66 104 q40-22 78-6" stroke="#ff9a3d" stroke-width="9" fill="none" stroke-linecap="round"/>${eyes(58, 84, 118, 5.5, '#ffd98a')}
    <path d="M24 146 l8 12 7-11 7 11 6-12" fill="#ffe9c4"/>`,
  revenant: h => `<path d="M100 20 C130 20 144 48 142 80 L154 182 L132 162 L118 184 L100 164 L82 184 L68 162 L46 182 L58 80 C56 48 70 20 100 20Z" fill="hsl(${h} 38% 26%)"/>
    <ellipse cx="100" cy="64" rx="27" ry="33" fill="#0c0a18"/>${eyes(88, 112, 60, 5, '#a8c8ff')}
    <path d="M84 88 q16 10 32 0" stroke="#a8c8ff" stroke-width="4" fill="none"/>
    <path d="M142 96 L184 52 L192 62 L152 110Z" fill="#cfd8f0"/>
    <circle cx="100" cy="126" r="12" fill="none" stroke="#a8c8ff" stroke-width="5"/>`,
  oracle: h => `<path d="M100 30 C128 30 142 56 140 88 L150 182 H50 L60 88 C58 56 72 30 100 30Z" fill="hsl(${h} 40% 28%)"/>
    <ellipse cx="100" cy="72" rx="26" ry="32" fill="#d8c8e0"/>
    <circle cx="100" cy="66" r="10" fill="#fff"/><circle cx="100" cy="66" r="5" fill="#2a1440"/>
    <path d="M78 92 q22 12 44 0" stroke="#5a3a6a" stroke-width="5" fill="none"/>
    <path d="M64 140 h72 M72 158 h56" stroke="hsl(${h} 60% 52%)" stroke-width="6" stroke-linecap="round"/>
    <circle cx="52" cy="118" r="9" fill="#ffb066"/><circle cx="148" cy="118" r="9" fill="#ffb066"/>`,
  serpent: h => `<path d="M44 182 C40 140 84 138 92 108 C98 84 76 72 84 48 C90 28 112 18 130 28 L122 52 C108 46 100 56 104 72 C110 96 140 104 144 134 C148 164 124 182 96 182Z" fill="hsl(${h} 62% 36%)"/>
    <path d="M130 28 L164 44 L138 62 C128 52 126 40 130 28Z" fill="hsl(${h} 66% 44%)"/>${eyes(132, 148, 42, 4.5, '#ffe9b0')}
    <path d="M158 52 l18 4-16 8" stroke="#ff5a6a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M58 160 q36 14 72 0" stroke="#ffb066" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  choir: h => `<ellipse cx="100" cy="118" rx="64" ry="66" fill="hsl(${h} 48% 30%)"/>
    <ellipse cx="100" cy="122" rx="42" ry="40" fill="#1c0812"/>
    <path d="M62 96 l8 20 8-18 8 20 8-20 8 20 8-18 8 20 8-16" fill="#ffe9c4"/>
    <path d="M66 152 l8-18 8 16 8-18 8 18 8-16 8 18 8-14" fill="#ffe9c4"/>${eyes(66, 134, 62, 6, '#ff8a7a')}
    <path d="M44 60 L26 30 L56 44Z M156 60 L174 30 L144 44Z" fill="hsl(${h} 55% 40%)"/>`,
  brute: h => `<path d="M48 182 L42 104 C42 70 68 50 100 50 C132 50 158 70 158 104 L152 182Z" fill="hsl(${h} 58% 32%)"/>
    <path d="M42 104 L8 140 L26 182 L50 182Z M158 104 L192 140 L174 182 L150 182Z" fill="hsl(${h} 55% 26%)"/>
    <circle cx="100" cy="82" r="30" fill="hsl(${h} 60% 40%)"/>
    <path d="M74 62 L58 30 L88 50Z M126 62 L142 30 L112 50Z" fill="#e8d8c0"/>${eyes(88, 112, 80, 5.5, '#ffd98a')}
    <path d="M82 104 q18 12 36 0 l-6 14 h-8 l-4-9-4 9 h-8Z" fill="#ffe9c4"/>
    <path d="M70 140 h60" stroke="#ff9a3d" stroke-width="8" stroke-linecap="round"/>`,
  widow: h => `<path d="M58 116 L8 70 M54 140 L4 128 M62 162 L20 188 M142 116 L192 70 M146 140 L196 128 M138 162 L180 188" stroke="hsl(${h} 40% 30%)" stroke-width="10" stroke-linecap="round"/>
    <ellipse cx="100" cy="136" rx="48" ry="46" fill="hsl(${h} 45% 38%)"/>
    <path d="M66 112 a40 34 0 0 1 68 0 l-10 44 h-48Z" fill="hsl(${h} 60% 62% / .55)"/>
    <circle cx="100" cy="84" r="26" fill="#e8eef4"/>${eyes(90, 110, 82, 4.5, '#20303e')}
    <path d="M88 100 q12 8 24 0" stroke="#5a7a8a" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M78 140 q22-26 44 0 q-22 14-44 0" fill="#ff5a6a"/>`,
  wraith: h => `<path d="M100 16 C132 16 148 46 146 82 L156 182 L134 160 L118 184 L100 162 L82 184 L66 160 L44 182 L54 82 C52 46 68 16 100 16Z" fill="hsl(${h} 42% 30%)"/>
    <ellipse cx="100" cy="62" rx="28" ry="34" fill="#100a20"/>${eyes(88, 112, 58, 5, '#ffd98a')}
    <path d="M146 60 v110" stroke="#8a6a4a" stroke-width="7" stroke-linecap="round"/>
    <path d="M146 64 h44 l-10 16 10 16 h-44Z" fill="#c22e3e"/>
    <circle cx="164" cy="80" r="7" fill="#ffd98a"/>`,
  mother: h => `<path d="M100 26 C140 26 160 62 156 104 L170 190 H30 L44 104 C40 62 60 26 100 26Z" fill="hsl(${h} 52% 28%)"/>
    <path d="M44 104 C20 92 8 66 14 40 C32 58 44 64 54 60Z M156 104 C180 92 192 66 186 40 C168 58 156 64 146 60Z" fill="hsl(${h} 58% 36%)"/>
    <ellipse cx="100" cy="76" rx="31" ry="38" fill="#1c0a10"/>${eyes(87, 113, 72, 6, '#ffb066')}
    <path d="M70 40 L58 8 L86 30Z M130 40 L142 8 L114 30Z" fill="#e8d8c0"/>
    <path d="M100 118 c8 12 16 16 16 27 a16 16 0 1 1 -32 0 c0-11 8-15 16-27z" fill="#ff7a2f"/>
    <path d="M100 132 c4 6 8 8 8 13 a8 8 0 1 1 -16 0 c0-5 4-7 8-13z" fill="#ffe9b0"/>
    <path d="M60 168 q40 18 80 0" stroke="#ff9a3d" stroke-width="7" fill="none" stroke-linecap="round"/>`,
};

export function foeArt(art, hue, size = 200) {
  const draw = CREATURES[art] || CREATURES.imp;
  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" aria-hidden="true">${draw(hue)}</svg>`;
}

// The Ashwarden: hooded figure with a lantern and a short blade.
export function heroArt(size = 210) {
  return `<svg viewBox="0 0 200 200" width="${size}" height="${size}" aria-hidden="true">
    <path d="M100 18 C130 18 146 46 144 80 L156 186 H44 L56 80 C54 46 70 18 100 18Z" fill="#3a2438"/>
    <path d="M56 80 L44 186 H76 L74 92Z M144 80 L156 186 H124 L126 92Z" fill="#2c1a2e"/>
    <ellipse cx="100" cy="64" rx="27" ry="32" fill="#140a18"/>
    <circle cx="90" cy="62" r="4.5" fill="#ffd98a"/><circle cx="110" cy="62" r="4.5" fill="#ffd98a"/>
    <path d="M100 96 L88 150 h24Z" fill="#571f2e"/>
    <rect x="138" y="104" width="26" height="38" rx="6" fill="#241222" stroke="#a06a45" stroke-width="4"/>
    <path d="M151 112 c5 7 9 9 9 15 a9 9 0 1 1 -18 0 c0-6 4-8 9-15z" fill="#ffb347"/>
    <path d="M144 104 a7 7 0 0 1 14 0" fill="none" stroke="#a06a45" stroke-width="4"/>
    <path d="M54 110 L22 146 L30 152 L60 124Z" fill="#aebdd2"/>
    <path d="M72 186 q28-14 56 0" stroke="#ff9a3d" stroke-width="6" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// ---------- painted backdrop ----------
export function paintBackground(ctx, screen, act) {
  const W = 1280, H = 720;
  const skies = [
    ['#24101e', '#4a1a22', '#7a3018'],
    ['#140e2a', '#34163c', '#5e2036'],
    ['#090c24', '#1a1842', '#37204c'],
  ];
  const [top, mid, low] = skies[act] || skies[0];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // A pale moon and drifting ash bands.
  const moon = ctx.createRadialGradient(1050, 120, 8, 1050, 120, 130);
  moon.addColorStop(0, 'rgba(255,233,190,.95)'); moon.addColorStop(0.32, 'rgba(255,200,140,.5)');
  moon.addColorStop(1, 'rgba(255,180,110,0)');
  ctx.fillStyle = moon; ctx.beginPath(); ctx.arc(1050, 120, 130, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe9c4'; ctx.beginPath(); ctx.arc(1050, 120, 42, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(210,170,140,.5)';
  ctx.beginPath(); ctx.arc(1036, 108, 8, 0, 7); ctx.arc(1064, 132, 6, 0, 7); ctx.fill();

  // The spire itself, a jagged silhouette behind everything.
  ctx.fillStyle = 'rgba(12,6,16,.72)';
  ctx.beginPath();
  ctx.moveTo(430, H); ctx.lineTo(520, 330); ctx.lineTo(566, 352); ctx.lineTo(606, 190);
  ctx.lineTo(640, 84); ctx.lineTo(674, 190); ctx.lineTo(714, 352); ctx.lineTo(760, 330);
  ctx.lineTo(850, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,170,90,.85)';
  for (const [x, y] of [[628, 210], [652, 262], [618, 318], [664, 372], [600, 430], [686, 452], [640, 150]]) {
    ctx.fillRect(x, y, 7, 11);
  }

  // Broken arches framing the stage.
  ctx.fillStyle = 'rgba(8,4,12,.88)';
  for (const x of [0, 1216]) ctx.fillRect(x, 0, 64, H);
  ctx.fillStyle = 'rgba(255,170,90,.16)';
  ctx.fillRect(64, 0, 3, H); ctx.fillRect(1213, 0, 3, H);
  ctx.fillStyle = 'rgba(8,4,12,.88)';
  ctx.fillRect(0, 0, W, 40);

  // Ground: cracked stone with ember seams.
  const ground = ctx.createLinearGradient(0, 540, 0, H);
  ground.addColorStop(0, 'rgba(20,10,18,0)'); ground.addColorStop(0.35, 'rgba(16,8,16,.88)');
  ground.addColorStop(1, '#0a0510');
  ctx.fillStyle = ground; ctx.fillRect(0, 540, W, 180);
  ctx.strokeStyle = 'rgba(255,120,50,.4)'; ctx.lineWidth = 2;
  const seams = [[80, 664, 300, 648], [420, 690, 700, 672], [820, 656, 1120, 676], [240, 706, 560, 700]];
  for (const [x1, y1, x2, y2] of seams) {
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo((x1 + x2) / 2, y1 - 9); ctx.lineTo(x2, y2); ctx.stroke();
  }

  if (screen === 'title' || screen === 'end') {
    const glow = ctx.createRadialGradient(640, 330, 40, 640, 330, 520);
    glow.addColorStop(0, 'rgba(255,120,45,.30)'); glow.addColorStop(1, 'rgba(255,120,45,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  }
  // Vignette.
  const v = ctx.createRadialGradient(640, 360, 380, 640, 360, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
