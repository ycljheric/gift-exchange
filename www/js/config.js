// ========================================================================
// 🎯 共用常數與全域狀態（從 index.html 拆分而來）
// ========================================================================

const STORAGE_KEY = 'gift_exchange_party_v2';
const PREFS_KEY = 'gift_exchange_prefs_v2';

const WHEEL_COLORS = ['#C62828', '#E6A100', '#1E704C', '#D85E3F', '#334155', '#2A8A7B', '#B45309', '#6D28D9'];
const ROULETTE_COLORS = ['#B91C1C', '#18181B', '#047857', '#B45309', '#6B21A8', '#0F766E', '#9D174D', '#1D4ED8'];

// 應用狀態
let stage = 1;
let participants = [];
let results = [];
let remainingDrawers = [];
let availableGifts = [];
let firstDrawerId = null;
let currentDrawerId = null;
let lastWinnerId = null;
let currentMode = 'roulette';
// 超過此人數時，畫面容不下的玩法會停用
const CROWD_LIMIT = 25;
const CROWD_LIMITED_MODES = ['roulette', 'pinball'];
const CROWD_FALLBACK_MODE = 'mole';
// 目前這一局使用的秒數；各玩法的設定值存在 modeDurations
let gameDurationSec = 10;
const modeDurations = { roulette: 10, wheel: 10, mole: 10, ladder: 10, slot: 10, claw: 10, fish: 10 };
let pinballRows = 7;
let isPlaying = false;
let isMuted = false;
let isHapticOn = true;

// 動畫控制器（切換模式/返回時統一清除）
const activeRafIds = { roulette: null, wheel: null, ladder: null, slot: null, pinball: null, claw: null, fish: null };
let activeMoleTimer = null;

// 輪盤與飛鏢狀態
let currentRotation = 0;
let currentWheelSpeed = 0;
let bulbPhase = 0;
let dartState = null;
let wheelWinnerPop = null;
let wheelParticles = [];

// 俄羅斯輪盤（滾球）狀態
let rouletteRotation = 0;
let rouletteBallAngle = 0;
let rouletteBallRadiusRatio = 0.84;
let rouletteShowBall = true;
let rouletteWinnerPop = null;
let rouletteTrail = [];
let rouletteCache = { key: '', canvas: null };

// 彈珠台狀態
let pinballBumpers = [];
let pinballFlashes = [];
let pinballTrail = [];
let pinballSparks = [];
let pinballCache = { key: '', canvas: null };
let pinballCombo = 0;

// 夾娃娃機狀態
const clawState = {
    balls: [],
    particles: [],
    clawX: 0.52,
    clawY: 0.14,
    prevMoveDir: 0,
    moveDir: 0,
    swayAngle: 0,
    swayVel: 0,
    openRatio: 0.9,
    flapAngle: 0,
    shakeTimer: 0,
    phase: 'idle',
    attempts: 0,
    grabbedBall: null,
    winnerId: null,
    rafId: null,
    deadline: 0,
    lastTime: 0,
    idleRafId: null
};

// 捕魚狀態
const fishState = {
    fishes: [],
    ripples: [],
    bubbles: [],
    splashes: [],
    hoverPt: null,
    net: null,
    rafId: null,
    active: false,
    winnerId: null,
    lastTime: 0,
    bedCache: { key: '', canvas: null }
};

// ========================================================================
// 🎨 錦鯉配色（供 fish.js 使用）
// ========================================================================
const KOI_PALETTES = [
    { body: '#FFF7ED', patch: '#EA580C', fin: 'rgba(255,237,213,0.78)' },
    { body: '#F97316', patch: '#FEF08A', fin: 'rgba(254,215,170,0.82)' },
    { body: '#FDE047', patch: '#FFFFFF', fin: 'rgba(254,249,195,0.78)' },
    { body: '#FB7185', patch: '#FFF1F2', fin: 'rgba(254,205,211,0.8)' },
    { body: '#38BDF8', patch: '#E0F2FE', fin: 'rgba(186,230,253,0.78)' },
    { body: '#C084FC', patch: '#FAF5FF', fin: 'rgba(233,213,255,0.8)' },
    { body: '#4ADE80', patch: '#ECFDF5', fin: 'rgba(187,247,208,0.78)' },
    { body: '#EF4444', patch: '#1E293B', fin: 'rgba(254,202,202,0.78)' },
];

// ========================================================================
// 🎵 音效檔案設定（供 sound.js 使用）
// ========================================================================
const SOUND_BASE_PATH = 'assets/sounds/';
const SOUND_FILES = {
    roulette_tick:  'roulette_tick.mp3',
    roulette_drop:  'roulette_drop.mp3',
    wheel_tick:     'wheel_tick.mp3',
    dart_throw:     'dart_throw.mp3',
    dart_hit:       'dart_hit.mp3',
    mole_pop:       'mole_pop.mp3',
    mole_whack:     'mole_whack.mp3',
    ladder_fuse:    'ladder_fuse.mp3',
    ladder_ignite:  'ladder_ignite.mp3',
    ladder_pop:     'ladder_pop.mp3',
    ladder_boom:    'ladder_boom.mp3',
    slot_step:      'slot_step.mp3',
    slot_win:       'slot_win.mp3',
    pinball_launch: 'pinball_launch.mp3',
    pinball_peg:    'pinball_peg.mp3',
    pinball_bumper: 'pinball_bumper.mp3',
    pinball_slot:   'pinball_slot.mp3',
    claw_button:    'claw_button.mp3',
    claw_coin:      'claw_coin.mp3',
    claw_drop:      'claw_drop.mp3',
    claw_grab:      'claw_grab.mp3',
    claw_slip:      'claw_slip.mp3',
    claw_chute:     'claw_chute.mp3',
    claw_bonk:      'claw_bonk.mp3',
    claw_beep:      'claw_beep.mp3',
    claw_win:       'claw_win.mp3',
    fish_splash:    'fish_splash.mp3',
    fish_catch:     'fish_catch.mp3',
    reveal:         'reveal.mp3',
    win:            'win.mp3',
    ui_click:       'ui_click.mp3',
};

// ========================================================================
// 🎰 小瑪莉環狀索引（供 slot.js 使用）
// ========================================================================
const SLOT_RING_INDICES = [0, 1, 2, 3, 7, 11, 15, 14, 13, 12, 8, 4];
