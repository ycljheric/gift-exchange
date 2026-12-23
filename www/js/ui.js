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

function updateHeaderToggleUI() {
    const muteBtn = document.getElementById('muteBtn');
    const muteIcon = document.getElementById('muteIcon');
    if (muteBtn && muteIcon) {
        muteBtn.classList.toggle('is-off', isMuted);
        muteIcon.innerHTML = isMuted ? getIcon('volume-xmark') : getIcon('volume-high');
    }
    const hapticBtn = document.getElementById('hapticBtn');
    const hapticIcon = document.getElementById('hapticIcon');
    if (hapticBtn && hapticIcon) {
        hapticBtn.classList.toggle('is-off', !isHapticOn);
        hapticIcon.innerHTML = isHapticOn ? getIcon('mobile-screen-button') : getIcon('ban');
    }
}

function toggleMute() {
    isMuted = !isMuted;
    savePrefs();
    updateHeaderToggleUI();
    if (!isMuted) SoundManager.play('ui_click', { volume: 0.7 });
    showToast(isMuted ? '音效已靜音' : '音效已開啟', isMuted ? '🔇' : '🔊');
}

function toggleHaptic() {
    isHapticOn = !isHapticOn;
    savePrefs();
    updateHeaderToggleUI();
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
