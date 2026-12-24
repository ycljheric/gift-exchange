// ========================================================================
// 🔔 UI 輔助：Toast、確認對話框、開關按鈕
// ========================================================================

let toastTimer = null;

function showToast(msg, icon = '✨') {
    const toast = document.getElementById('toast');
    document.getElementById('toastMsg').textContent = msg;
    document.getElementById('toastIcon').textContent = icon;
    toast.classList.remove('opacity-0', '-translate-y-4');
    toast.classList.add('opacity-100', 'translate-y-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('opacity-100', 'translate-y-0');
        toast.classList.add('opacity-0', '-translate-y-4');
    }, 2200);
}

let confirmCb = null;

function openConfirm(title, desc, cb) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmDesc').textContent = desc;
    confirmCb = cb;
    document.getElementById('confirmDialog').classList.remove('hidden');
}

function closeConfirm() {
    document.getElementById('confirmDialog').classList.add('hidden');
    confirmCb = null;
}

document.getElementById('confirmOkBtn').addEventListener('click', () => {
    if (typeof confirmCb === 'function') confirmCb();
    closeConfirm();
});

function updateSettingsToggleUI() {
    const muteBtn = document.getElementById('muteBtn');
    const muteIcon = document.getElementById('muteIcon');
    if (muteBtn && muteIcon) {
        muteBtn.classList.toggle('is-off', isMuted);
        muteIcon.innerHTML = isMuted ? getIcon('volume-xmark') : getIcon('volume-high');
        document.getElementById('muteText').textContent = isMuted ? '關閉' : '開啟';
    }
    const hapticBtn = document.getElementById('hapticBtn');
    const hapticIcon = document.getElementById('hapticIcon');
    if (hapticBtn && hapticIcon) {
        hapticBtn.classList.toggle('is-off', !isHapticOn);
        hapticIcon.innerHTML = isHapticOn ? getIcon('mobile-screen-button') : getIcon('ban');
        document.getElementById('hapticText').textContent = isHapticOn ? '開啟' : '關閉';
    }
}

function toggleMute() {
    isMuted = !isMuted;
    savePrefs();
    updateSettingsToggleUI();
    if (!isMuted) SoundManager.play('ui_click', { volume: 0.7 });
    showToast(isMuted ? '音效已靜音' : '音效已開啟', isMuted ? '🔇' : '🔊');
}

function toggleHaptic() {
    isHapticOn = !isHapticOn;
    savePrefs();
    updateSettingsToggleUI();
    if (isHapticOn) {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            try { navigator.vibrate(25); } catch (e) {}
        }
        showToast('震動回饋已開啟', '📳');
    } else {
        showToast('震動回饋已關閉', '📴');
    }
}

function triggerHaptic(pattern = 18) {
    if (!isHapticOn) return;
    try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(pattern);
        }
    } catch (e) {}
}

// Height of the app area (the phone frame on wide screens), used to size canvases
function appHeight() {
    const shell = document.querySelector('.app-shell');
    return Math.min(window.innerHeight, shell ? shell.clientHeight : window.innerHeight);
}

// ======================== 依手機畫面撐滿遊戲舞台 ========================
// 舞台可用高度；尚未顯示時以畫面高度估算
function gameStageHeight() {
    const el = document.getElementById('gameStage');
    return el && el.clientHeight ? el.clientHeight : Math.floor(appHeight() * 0.6);
}

// 遊戲畫布該有多高：舞台高度扣掉機台外框（先把畫布縮成 0，量到的才是外框本身）
function fitCanvasHeight(canvas, min, max) {
    canvas.style.height = '0px';
    const card = canvas.closest('.game-card');
    const chrome = card ? card.offsetHeight : 60;
    return Math.max(min, Math.min(max, Math.floor(gameStageHeight() - chrome)));
}

// ======================== 設定視窗 ========================
const DURATION_ITEMS = [
    ['roulette', '🎡 俄羅斯輪盤'], ['wheel', '🎯 射飛鏢轉盤'], ['mole', '🔨 隨機打地鼠'], ['ladder', '🪜 爬梯子'],
    ['slot', '🎰 小瑪莉機台'], ['pinball', '🔮 夜市彈珠台'], ['claw', '🧸 夾娃娃機'], ['fish', '🎣 捕魚模式']
];

// 輪盤與夾娃娃需要較長的動畫時間
function minDuration(mode) {
    return (mode === 'roulette' || mode === 'claw') ? 5 : 2;
}

function formatDuration(mode, value) {
    return mode === 'pinball' ? `${value} 排` : `${value} 秒`;
}

function renderDurationSettings() {
    document.getElementById('durationLockedHint').classList.toggle('hidden', !isPlaying);
    document.getElementById('durationSettings').innerHTML = DURATION_ITEMS.map(([mode, name]) => {
        const rows = mode === 'pinball';
        const value = rows ? pinballRows : modeDurations[mode];
        return `<label class="block py-1.5">
            <span class="flex justify-between text-xs font-bold text-stone-700">
                <span>${name}${rows ? '（釘子排數）' : ''}</span>
                <span id="duration-${mode}" class="text-festive-darkRed font-black">${formatDuration(mode, value)}</span>
            </span>
            <input type="range" min="${rows ? 3 : minDuration(mode)}" max="${rows ? 15 : 30}" step="1" value="${value}"
                ${isPlaying ? 'disabled' : ''} oninput="onDurationChange('${mode}', this.value)"
                class="w-full accent-festive-red cursor-pointer">
        </label>`;
    }).join('');
}

function onDurationChange(mode, val) {
    const value = parseInt(val, 10);
    if (mode === 'pinball') {
        pinballRows = value;
        if (stage === 2 && currentMode === 'pinball' && !isPlaying) initPinballView();
    } else {
        modeDurations[mode] = value;
    }
    document.getElementById(`duration-${mode}`).textContent = formatDuration(mode, value);
    savePrefs();
}

function openSettings() {
    renderDurationSettings();
    updateSettingsToggleUI();
    document.getElementById('settingsModal').classList.remove('hidden');
}

function closeSettings() {
    document.getElementById('settingsModal').classList.add('hidden');
}
