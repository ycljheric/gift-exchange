// ========================================================================
// 🎯 第二階段控制：模式切換、控制列渲染、啟動各遊戲
// ========================================================================

function isModeAllowed(mode) {
    return participants.length <= CROWD_LIMIT || !CROWD_LIMITED_MODES.includes(mode);
}

function switchMode(mode) {
    if (isPlaying) return;
    if (!isModeAllowed(mode)) {
        showToast(`超過 ${CROWD_LIMIT} 人無法使用此玩法`, '⚠️');
        renderStage2Controls();
        return;
    }
    cancelActiveLoops();
    currentMode = mode;
    dartState = null;
    wheelWinnerPop = null;
    rouletteWinnerPop = null;
    rouletteTrail = [];
    SoundManager.play('ui_click', { volume: 0.7 });
    triggerHaptic(12);
    renderStage2Controls();
    refreshCurrentModeView();
}

function onSelectFirstDrawer() {
    if (results.length > 0 || isPlaying) return;
    const select = document.getElementById('currentDrawerSelect');
    if (!select || !select.value) return;
    firstDrawerId = select.value;
    currentDrawerId = select.value;
    renderStage2Controls();
    refreshCurrentModeView();
}

function refreshCurrentModeView() {
    ['roulette', 'wheel', 'mole', 'ladder', 'slot', 'pinball', 'claw', 'fish'].forEach(m => {
        const el = document.getElementById(`game-${m}`);
        if (el) el.classList.toggle('hidden', m !== currentMode);
    });
    if (currentMode === 'roulette') {
        resizeRouletteCanvas();
        drawRoulette();
    } else if (currentMode === 'wheel') {
        resizeWheelCanvas();
        drawWheel();
    } else if (currentMode === 'mole') {
        renderMoleGrid();
    } else if (currentMode === 'ladder') {
        initLadderView();
    } else if (currentMode === 'slot') {
        renderSlotBoard();
    } else if (currentMode === 'pinball') {
        initPinballView();
    } else if (currentMode === 'claw') {
        initClawView();
    } else if (currentMode === 'fish') {
        initFishView();
    }
}

function renderStage2Controls() {
    const select = document.getElementById('currentDrawerSelect');
    const lockTag = document.getElementById('lockTag');
    const statusText = document.getElementById('drawStatusText');
    const progressBadge = document.getElementById('drawProgressBadge');
    const remainingText = document.getElementById('remainingText');
    const spinBtn = document.getElementById('spinBtn');
    const modeSelect = document.getElementById('modeSelect');
    const durationRange = document.getElementById('durationRange');

    const isStarted = results.length > 0;
    select.innerHTML = participants.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
    select.value = currentDrawerId || '';
    select.disabled = isStarted || isPlaying;
    lockTag.classList.toggle('hidden', !isStarted);
    if (modeSelect) {
        modeSelect.value = currentMode;
        modeSelect.disabled = isPlaying;
        Array.from(modeSelect.options).forEach(opt => {
            if (!opt.dataset.label) opt.dataset.label = opt.textContent;
            opt.disabled = !isModeAllowed(opt.value);
            opt.textContent = opt.disabled ? `${opt.dataset.label}（限 ${CROWD_LIMIT} 人）` : opt.dataset.label;
        });
    }
    const durationLabel = document.getElementById('durationLabel');
    if (durationRange) {
        if (currentMode === 'pinball') {
            if (durationLabel) durationLabel.innerHTML = '<i class="fa-solid fa-braille text-festive-red"></i> 排數';
            durationRange.min = 3;
            durationRange.max = 15;
            durationRange.value = pinballRows;
            document.getElementById('durationValue').textContent = `${pinballRows} 排`;
        } else {
            const minSec = (currentMode === 'roulette' || currentMode === 'claw') ? 5 : 2;
            if (gameDurationSec < minSec) gameDurationSec = minSec;
            if (durationLabel) durationLabel.innerHTML = '<i class="fa-regular fa-clock text-festive-red"></i> 時長';
            durationRange.min = minSec;
            durationRange.max = 30;
            durationRange.value = gameDurationSec;
            document.getElementById('durationValue').textContent = `${gameDurationSec} 秒`;
        }
        durationRange.disabled = isPlaying;
    }

    const total = participants.length;
    const round = Math.min(results.length + 1, total);
    progressBadge.textContent = `第 ${round} / ${total} 位`;
    remainingText.textContent = `剩餘可抽禮物：${availableGifts.length} 份`;
    statusText.textContent = isPlaying
        ? `${getName(currentDrawerId)} 正在抽獎中...`
        : (isStarted ? `輪到 ${getName(currentDrawerId)} 抽獎！` : '請先在左下角選擇第一位抽獎者');

    const btnConfig = {
        roulette: { text: '投球開轉', icon: 'fa-compact-disc' },
        wheel: { text: '旋轉射飛鏢', icon: 'fa-bullseye' },
        mole: { text: '開始打地鼠', icon: 'fa-hammer' },
        ladder: { text: '開始爬梯子', icon: 'fa-bars-staggered' },
        slot: { text: '啟動小瑪莉', icon: 'fa-dice' },
        pinball: { text: '發射彈珠', icon: 'fa-circle-dot' },
        claw: { text: '開始投幣', icon: 'fa-coins' },
        fish: { text: '開始捕魚', icon: 'fa-fish' }
    };
    const cfg = btnConfig[currentMode];
    document.getElementById('spinBtnText').textContent = cfg.text;
    document.getElementById('spinBtnIcon').className = `fa-solid ${cfg.icon}`;
    spinBtn.disabled = isPlaying || availableGifts.length === 0;
}

function onDurationChange(val) {
    const label = document.getElementById('durationValue');
    if (currentMode === 'pinball') {
        pinballRows = Math.max(3, Math.min(15, parseInt(val, 10) || 7));
        if (label) label.textContent = `${pinballRows} 排`;
        if (!isPlaying) initPinballView();
    } else {
        const minSec = (currentMode === 'roulette' || currentMode === 'claw') ? 5 : 2;
        const parsed = Math.max(minSec, Math.min(30, parseInt(val, 10) || 10));
        gameDurationSec = parsed;
        if (label) label.textContent = `${gameDurationSec} 秒`;
    }
}

function startCurrentGame() {
    if (isPlaying || availableGifts.length === 0) return;
    cancelActiveLoops();
    SoundManager.ensure();
    triggerHaptic(20);
    const winnerId = pickValidWinner();
    lastWinnerId = winnerId;
    isPlaying = true;
    renderStage2Controls();
    if (currentMode === 'roulette') startRouletteSpin(winnerId);
    else if (currentMode === 'wheel') startWheelSpin(winnerId);
    else if (currentMode === 'mole') startMoleGame(winnerId);
    else if (currentMode === 'ladder') startLadderGame(winnerId);
    else if (currentMode === 'slot') startSlotGame(winnerId);
    else if (currentMode === 'pinball') startPinballGame(winnerId);
    else if (currentMode === 'claw') startClawGame(winnerId);
    else if (currentMode === 'fish') startFishGame(winnerId);
}
