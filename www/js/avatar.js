// ========================================================================
// 👤 3D Q版卡通頭像產生器（純 SVG 繪製，離線可用）
// ========================================================================

const AVATAR_IMAGE_CACHE = {};
const AVATAR_VERSION = 2;
const AVATAR_BITMAP_SIZE = 192;
const SKIN_TONES = ['#ffdcc0', '#f9cda8', '#e9b48a', '#ffe4cf'];
const MALE_HAIR_COLORS = ['#2f211c', '#3b2820', '#6b4423', '#8a4b25', '#2c3e50'];
const FEMALE_HAIR_COLORS = ['#5c3317', '#a0522d', '#3e2723', '#c0562b', '#4a235a'];
const EYE_COLORS = ['#5a3a22', '#4a2a1a', '#2f6f4f', '#31589a'];
const ITEM_COLORS = ['#f43f5e', '#f59e0b', '#14b8a6', '#3b82f6', '#8b5cf6', '#22a06b'];
const SHIRT_COLORS = ['#1e40af', '#f97316', '#15803d', '#475569', '#fb7185', '#0ea5e9', '#8b5cf6', '#f59e0b'];
const MALE_BG = ['#bfe3fb', '#cfe8b0', '#fde3a7', '#ddd6fe'];
const FEMALE_BG = ['#fbcfe8', '#fed7aa', '#c7eadf', '#e9d5ff'];
const MALE_STYLES = ['short', 'spiky', 'curly'];
const FEMALE_STYLES = ['bob', 'twin', 'bun', 'curly'];
// 空字串代表不戴配件
const MALE_HATS = ['', '', '', 'straw', 'santa', 'beanie', 'cap', 'phones'];
const FEMALE_HATS = ['', '', 'bow', 'flower', 'straw', 'santa', 'beanie', 'cap', 'phones'];
let avatarGradSeq = 0;

function createRandomAvatar(gender = 'male', random = Math.random) {
    const pick = arr => arr[Math.floor(random() * arr.length)];
    const female = gender === 'female';
    return {
        v: AVATAR_VERSION,
        gender,
        skin: pick(SKIN_TONES),
        hair: pick(female ? FEMALE_HAIR_COLORS : MALE_HAIR_COLORS),
        bg: pick(female ? FEMALE_BG : MALE_BG),
        style: pick(female ? FEMALE_STYLES : MALE_STYLES),
        hat: pick(female ? FEMALE_HATS : MALE_HATS),
        iris: pick(EYE_COLORS),
        item: pick(ITEM_COLORS),
        shirt: pick(SHIRT_COLORS),
        mouth: pick(['smile', 'open'])
    };
}

// 以固定字串產生亂數：舊版名單升級後，同一個人每次看到的造型相同
function seededRandom(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return () => {
        h = Math.imul(h ^ (h >>> 15), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        h ^= h >>> 16;
        return (h >>> 0) / 4294967296;
    };
}

function getAvatarSvg(p) {
    if (!p.avatar || p.avatar.v !== AVATAR_VERSION) {
        p.avatar = createRandomAvatar(p.gender || 'male', seededRandom(String(p.id || p.name)));
    }
    return buildAvatarSvg(p.avatar);
}

function shade(hex, f) { // f<0 darker, f>0 lighter
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
function buildAvatarSvg(a) {
  const u = 'av' + (++avatarGradSeq) + '_';
  const ball = (id, c, lo = -0.28, hi = 0.35) =>
    `<radialGradient id="${u}${id}" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="${shade(c, hi)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, lo)}"/></radialGradient>`;
  const f = id => `url(#${u}${id})`;
  const fem = a.gender === 'female';
  const hat = a.hat;
  const fullHat = ['straw', 'santa', 'beanie', 'cap'].includes(hat);
  const style = fullHat && (a.style === 'spiky' || a.style === 'bun') ? 'short' : a.style;

  let back = '', front = '';
  // 後髮
  if (style === 'bob') back = `<path d="M22 66 C16 18,112 18,106 66 L109 94 Q96 108 84 96 L44 96 Q32 108 19 94 Z" fill="${f('hair')}"/>`;
  if (style === 'twin') back = `<ellipse cx="20" cy="84" rx="13" ry="19" fill="${f('hair')}" transform="rotate(18 20 84)"/><ellipse cx="108" cy="84" rx="13" ry="19" fill="${f('hair')}" transform="rotate(-18 108 84)"/>`;
  if (style === 'bun') back = `<circle cx="64" cy="22" r="17" fill="${f('hair')}"/>`;
  if (style === 'curly') back = [[28,50,15],[23,68,13],[100,50,15],[105,68,13],[42,33,16],[64,28,18],[86,33,16]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="${f('hair')}"/>`).join('');
  // 前髮
  const cap = {
    short: 'M26 66 C20 20,108 20,102 66 C98 52,92 47,84 46 C72 56,52 56,38 50 C32 54,29 58,26 66 Z',
    spiky: 'M26 66 C22 36,34 28,44 30 L48 17 L58 27 L68 13 L76 27 L90 21 L90 34 C102 40,105 52,102 66 C96 48,86 46,76 50 L70 42 L62 52 L52 44 L44 54 L38 48 C32 52,28 58,26 66 Z',
    bob:   'M25 70 C16 16,112 16,103 70 C100 54,96 48,90 47 C76 52,52 52,38 47 C32 50,28 56,25 70 Z',
    twin:  'M26 66 C18 18,110 18,102 66 C96 46,78 42,66 40 C60 52,42 56,32 54 C29 57,27 61,26 66 Z',
    bun:   'M26 66 C20 22,108 22,102 66 C94 44,78 40,64 40 C50 40,34 44,26 66 Z',
    curly: 'M28 62 C26 40,36 34,46 40 C50 30,62 32,66 40 C72 30,86 32,86 42 C96 38,104 48,100 62 C94 50,88 50,84 53 C78 46,70 47,66 52 C60 46,52 46,47 53 C42 48,34 50,28 62 Z'
  }[style];
  front = `<path d="${cap}" fill="${f('hair')}"/><path d="M40 37 Q56 27 76 31" stroke="#fff" stroke-opacity=".28" stroke-width="5" fill="none" stroke-linecap="round"/>`;

  let top = '';
  if (hat === 'straw') top = `<ellipse cx="64" cy="44" rx="55" ry="17" fill="${f('straw')}"/>
    <path d="M32 43 C30 2,98 2,96 43 Q64 56 32 43 Z" fill="${f('straw')}"/>
    <path d="M32 34 Q64 45 96 34 L96 43 Q64 56 32 43 Z" fill="#8a5a32"/>
    <g stroke="#a9772f" stroke-opacity=".45" fill="none"><path d="M39 22 Q64 30 89 22"/><path d="M47 14 Q64 19 81 14"/><path d="M16 46 Q64 66 112 46"/></g>`;
  if (hat === 'santa') top = `<path d="M28 46 C30 12,82 0,104 24 Q116 36 112 56 Q104 34 96 38 L100 46 Z" fill="${f('red')}"/>
    <rect x="24" y="37" width="80" height="16" rx="8" fill="${f('fur')}"/><circle cx="112" cy="58" r="10" fill="${f('fur')}"/>`;
  if (hat === 'beanie') top = `<path d="M28 48 C26 6,102 6,100 48 Z" fill="${f('item')}"/><rect x="25" y="40" width="78" height="15" rx="7.5" fill="${f('item')}"/>
    <path d="M36 43v10M46 43v10M56 43v10M66 43v10M76 43v10M86 43v10M96 43v10" stroke="#000" stroke-opacity=".12" stroke-width="3"/><circle cx="64" cy="14" r="10" fill="${f('fur')}"/>`;
  if (hat === 'cap') top = `<path d="M29 48 C28 8,100 8,99 48 Q64 38 29 48 Z" fill="${f('item')}"/><path d="M34 45 Q64 32 94 45 Q92 57 64 56 Q36 57 34 45 Z" fill="${f('item')}"/><circle cx="64" cy="18" r="4" fill="#fff" opacity=".85"/>`;
  if (hat === 'phones') top = `<path d="M24 70 C16 8,112 8,104 70" fill="none" stroke="#374151" stroke-width="7" stroke-linecap="round"/>
    <rect x="12" y="60" width="17" height="30" rx="8.5" fill="${f('item')}"/><rect x="99" y="60" width="17" height="30" rx="8.5" fill="${f('item')}"/>`;
  if (hat === 'bow') top = `<g transform="translate(88 36) rotate(18)"><path d="M0 0 C-22 -16,-24 14,0 4 Z" fill="${f('item')}"/><path d="M0 0 C22 -16,24 14,0 4 Z" fill="${f('item')}"/><circle cy="2" r="6" fill="${f('item')}"/></g>`;
  if (hat === 'flower') top = `<g transform="translate(94 40)">${[0,72,144,216,288].map(d => `<circle cx="0" cy="-8" r="7" fill="${f('fur')}" transform="rotate(${d})"/>`).join('')}<circle r="5.5" fill="#fbbf24"/></g>`;

  const eye = x => `<ellipse cx="${x}" cy="70" rx="8.6" ry="10.6" fill="#fff"/>
    <ellipse cx="${x}" cy="71" rx="6.8" ry="8.8" fill="${f('iris')}"/>
    <ellipse cx="${x}" cy="72" rx="3.6" ry="5" fill="#140b08"/>
    <circle cx="${x - 2.4}" cy="66.5" r="2.8" fill="#fff"/><circle cx="${x + 2.6}" cy="75.5" r="1.3" fill="#fff" opacity=".85"/>
    <path d="M${x - 9} 65 Q${x} 56.5 ${x + 9} 65" fill="none" stroke="#3a2418" stroke-width="${fem ? 3 : 2.2}" stroke-linecap="round"/>
    ${fem ? `<path d="M${x < 64 ? x - 8 : x + 8} 63 l${x < 64 ? -4 : 4} -3" stroke="#3a2418" stroke-width="2.2" stroke-linecap="round"/>` : ''}`;
  const mouth = a.mouth === 'open'
    ? `<path d="M55 87 Q64 86 73 87 Q71 98 64 98 Q57 98 55 87 Z" fill="#8c2f2a"/><path d="M59 95 Q64 91 69 95 Q64 99 59 95Z" fill="#f4827a"/>`
    : `<path d="M55 88 Q64 96 73 88" fill="none" stroke="#8a3b23" stroke-width="3" stroke-linecap="round"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs>
    ${ball('bg', a.bg, -0.14, 0.6)}${ball('skin', a.skin, -0.2, 0.45)}${ball('hair', a.hair, -0.42, 0.28)}${ball('item', a.item)}
    ${ball('shirt', a.shirt)}${ball('iris', a.iris, -0.55, 0.3)}${ball('straw', '#e6bd68', -0.3, 0.45)}${ball('red', '#d62f36')}${ball('fur', '#f8f4ee', -0.16, 0.9)}
    <radialGradient id="${u}blush"><stop offset="0" stop-color="#ff6f7d" stop-opacity=".6"/><stop offset="1" stop-color="#ff6f7d" stop-opacity="0"/></radialGradient>
    <radialGradient id="${u}soft"><stop offset="0" stop-color="#4a2410" stop-opacity=".38"/><stop offset="1" stop-color="#4a2410" stop-opacity="0"/></radialGradient>
    <clipPath id="${u}c"><circle cx="64" cy="64" r="62"/></clipPath></defs>
    <circle cx="64" cy="64" r="62" fill="${f('bg')}"/>
    <g clip-path="url(#${u}c)">
      ${back}
      <path d="M30 130 C32 100,96 100,98 130 Z" fill="${f('shirt')}"/>
      <ellipse cx="64" cy="105" rx="24" ry="9" fill="${f('soft')}"/>
      <circle cx="26" cy="74" r="10" fill="${f('skin')}"/><circle cx="102" cy="74" r="10" fill="${f('skin')}"/>
      <circle cx="26" cy="74" r="5" fill="${f('soft')}"/><circle cx="102" cy="74" r="5" fill="${f('soft')}"/>
      <path d="M26 68 C26 38,44 32,64 32 C84 32,102 38,102 68 C102 96,86 108,64 108 C42 108,26 96,26 68 Z" fill="${f('skin')}"/>
      <ellipse cx="64" cy="${hat ? 55 : 49}" rx="36" ry="9" fill="${f('soft')}"/>
      ${front}
      ${eye(48)}${eye(80)}
      <ellipse cx="38" cy="85" rx="9" ry="6" fill="url(#${u}blush)"/><ellipse cx="90" cy="85" rx="9" ry="6" fill="url(#${u}blush)"/>
      <ellipse cx="64" cy="81" rx="4" ry="3" fill="${shade(a.skin, -0.12)}"/><ellipse cx="63" cy="80" rx="2" ry="1.3" fill="#fff" opacity=".6"/>
      ${mouth}
      ${top}
    </g>
    <circle cx="64" cy="64" r="62" fill="none" stroke="#fff" stroke-width="3.5"/>
  </svg>`;
}

// 畫布用：每個頭像只把 SVG 轉成點陣圖一次，之後重複貼圖
function getAvatarImage(id) {
    if (AVATAR_IMAGE_CACHE[id]) return AVATAR_IMAGE_CACHE[id];
    const p = participants.find(x => x.id === id);
    if (!p) return null;
    const bitmap = document.createElement('canvas');
    bitmap.width = bitmap.height = AVATAR_BITMAP_SIZE;
    bitmap.complete = false;
    const img = new Image();
    img.onload = () => {
        bitmap.getContext('2d').drawImage(img, 0, 0, AVATAR_BITMAP_SIZE, AVATAR_BITMAP_SIZE);
        bitmap.complete = true;
        if (stage === 2 && !isPlaying) {
            if (currentMode === 'roulette') drawRoulette();
            else if (currentMode === 'wheel') drawWheel();
            else if (currentMode === 'ladder') drawLadder(null, null);
            else if (currentMode === 'pinball') drawPinballFrame(null, 0, null);
        }
    };
    const svg = getAvatarSvg(p).replace('<svg ', `<svg width="${AVATAR_BITMAP_SIZE}" height="${AVATAR_BITMAP_SIZE}" `);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    AVATAR_IMAGE_CACHE[id] = bitmap;
    return bitmap;
}
