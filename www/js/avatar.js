// ========================================================================
// 👤 動物森友會風 Q版卡通頭像產生器
// ========================================================================

const AVATAR_IMAGE_CACHE = {};
const SKIN_TONES = ['#FFE0BD', '#FCD5B5', '#F1C27D', '#FFE7D1'];
const MALE_HAIR_COLORS = ['#3B2820', '#4A3728', '#2C3E50', '#6B4423', '#5D4037'];
const FEMALE_HAIR_COLORS = ['#5C3317', '#8B4513', '#3E2723', '#A0522D', '#4A235A', '#C0392B'];
const MALE_BG = ['#BAE6FD', '#BBF7D0', '#FDE68A', '#DDD6FE'];
const FEMALE_BG = ['#FBCFE8', '#FED7AA', '#FECDD3', '#E9D5FF'];
let avatarGradSeq = 0;

function createRandomAvatar(gender = 'male') {
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    return {
        gender,
        skin: pick(SKIN_TONES),
        hair: pick(gender === 'female' ? FEMALE_HAIR_COLORS : MALE_HAIR_COLORS),
        bg: pick(gender === 'female' ? FEMALE_BG : MALE_BG),
        style: Math.floor(Math.random() * 3)
    };
}

function getAvatarSvg(p) {
    const av = p.avatar || createRandomAvatar(p.gender || 'male');
    const isFemale = av.gender === 'female';
    const gid = 'fg_' + (++avatarGradSeq);
    const hairBack = isFemale
        ? `<circle cx="32" cy="36" r="22" fill="${av.hair}"/><rect x="10" y="34" width="44" height="22" rx="11" fill="${av.hair}"/>`
        : `<circle cx="32" cy="30" r="21" fill="${av.hair}"/>`;
    const hairFront = isFemale
        ? `<path d="M12 29 C12 13, 52 13, 52 29 C46 21, 36 20, 32 24 C26 20, 18 22, 12 29 Z" fill="${av.hair}"/>
           ${av.style === 0 ? `<circle cx="15" cy="18" r="6" fill="${av.hair}"/><circle cx="49" cy="18" r="6" fill="${av.hair}"/>` : ''}
           ${av.style === 1 ? `<circle cx="48" cy="20" r="4" fill="#F43F5E"/>` : ''}`
        : `<path d="M13 28 C13 13, 51 13, 51 28 C46 22, 40 19, 32 22 C24 19, 18 22, 13 28 Z" fill="${av.hair}"/>
           ${av.style === 0 ? `<path d="M27 14 L32 8 L37 14 Z" fill="${av.hair}"/>` : ''}`;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <defs>
            <radialGradient id="${gid}" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.38"/>
                <stop offset="100%" stop-color="#D97706" stop-opacity="0.18"/>
            </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="31" fill="${av.bg}" stroke="#FFFFFF" stroke-width="2.5"/>
        ${hairBack}
        <circle cx="13" cy="36" r="5" fill="${av.skin}"/>
        <circle cx="51" cy="36" r="5" fill="${av.skin}"/>
        <ellipse cx="32" cy="35" rx="19" ry="17" fill="${av.skin}"/>
        <ellipse cx="32" cy="35" rx="19" ry="17" fill="url(#${gid})"/>
        ${hairFront}
        <ellipse cx="24" cy="35" rx="2.7" ry="3.4" fill="#2D1B14"/>
        <circle cx="23" cy="33.5" r="1.1" fill="#FFFFFF"/>
        <ellipse cx="40" cy="35" rx="2.7" ry="3.4" fill="#2D1B14"/>
        <circle cx="39" cy="33.5" r="1.1" fill="#FFFFFF"/>
        <ellipse cx="19.5" cy="40.5" rx="3.8" ry="2.3" fill="#FF8FA3" opacity="0.65"/>
        <ellipse cx="44.5" cy="40.5" rx="3.8" ry="2.3" fill="#FF8FA3" opacity="0.65"/>
        <path d="M27.5 41.5 Q32 45.5 36.5 41.5" fill="none" stroke="#9A3412" stroke-width="2" stroke-linecap="round"/>
        <circle cx="32" cy="38.5" r="1.8" fill="#F4A261" opacity="0.7"/>
    </svg>`;
}

function getAvatarImage(id) {
    if (AVATAR_IMAGE_CACHE[id]) return AVATAR_IMAGE_CACHE[id];
    const p = participants.find(x => x.id === id);
    if (!p) return null;
    const img = new Image();
    img.onload = () => {
        if (stage === 2 && !isPlaying) {
            if (currentMode === 'roulette') drawRoulette();
            else if (currentMode === 'wheel') drawWheel();
            else if (currentMode === 'ladder') drawLadder(null, null);
            else if (currentMode === 'pinball') drawPinballFrame(null, 0, null);
        }
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(getAvatarSvg(p));
    AVATAR_IMAGE_CACHE[id] = img;
    return img;
}
