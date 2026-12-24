// ========================================================================
// 🎮 核心邏輯：階段切換、名單管理、連鎖閉環、結果結算
// ========================================================================

function cancelActiveLoops() {
    Object.keys(activeRafIds).forEach(k => {
        if (activeRafIds[k]) {
            cancelAnimationFrame(activeRafIds[k]);
            activeRafIds[k] = null;
        }
    });
    if (activeMoleTimer) {
        clearInterval(activeMoleTimer);
        activeMoleTimer = null;
    }
    if (clawState.rafId) {
        cancelAnimationFrame(clawState.rafId);
        clawState.rafId = null;
    }
    if (clawState.idleRafId) {
        cancelAnimationFrame(clawState.idleRafId);
        clawState.idleRafId = null;
    }
    SoundManager.clawMachine(null);
    stopLadderIdle();
    if (fishState.rafId) {
        cancelAnimationFrame(fishState.rafId);
        fishState.rafId = null;
    }
}

function randomizePinballBumpers() {
    const leftX = 0.24 + Math.random() * 0.14;
    const rightX = 0.62 + Math.random() * 0.14;
    pinballBumpers = [
        { xRatio: leftX, yRatio: 0.34 + Math.random() * 0.15 },
        { xRatio: rightX, yRatio: 0.42 + Math.random() * 0.15 }
    ];
}

function setStage(newStage) {
    stage = newStage;
    [1, 2, 3].forEach(s => {
        document.getElementById(`stage-${s}`).classList.toggle('hidden', s !== stage);
        const ind = document.getElementById(`stepIndicator${s}`);
        if (!ind) return;
        if (s === stage) {
            ind.className = 'px-1.5 py-0.5 rounded-full bg-white text-festive-red shadow-sm transition';
        } else if (s < stage) {
            ind.className = 'px-1.5 py-0.5 rounded-full bg-amber-300/95 text-festive-deepRed transition';
        } else {
            ind.className = 'px-1.5 py-0.5 rounded-full bg-white/20 text-white/85 transition';
        }
    });
    if (stage === 2) {
        setTimeout(() => refreshCurrentModeView(), 40);
    }
}

function addParticipant() {
    const input = document.getElementById('nameInput');
    const genderEl = document.getElementById('genderSelect');
    const name = input.value.trim();
    const gender = genderEl ? genderEl.value : 'male';
    if (!name) return showToast('請輸入朋友名字喔！', '⚠️');
    if (participants.some(p => p.name === name)) return showToast('這個名字已經在名單裡囉！', '⚠️');
    participants.push({ id: genId(), name, gender, avatar: createRandomAvatar(gender) });
    input.value = '';
    saveNames();
    renderStage1();
    SoundManager.play('ui_click', { volume: 0.7 });
    triggerHaptic(12);
    showToast(`已加入「${name}」`, '🎁');
}

function removeParticipant(id) {
    participants = participants.filter(p => p.id !== id);
    delete AVATAR_IMAGE_CACHE[id];
    saveNames();
    renderStage1();
    SoundManager.play('ui_click', { volume: 0.55 });
}

function loadSampleNames() {
    const samples = [
        { name: '小明', gender: 'male' },
        { name: '小華', gender: 'male' },
        { name: '阿美', gender: 'female' },
        { name: '大壯', gender: 'male' },
        { name: '小芳', gender: 'female' },
        { name: '阿傑', gender: 'male' }
    ];
    Object.keys(AVATAR_IMAGE_CACHE).forEach(k => delete AVATAR_IMAGE_CACHE[k]);
    participants = samples.map(s => ({
        id: genId(),
        name: s.name,
        gender: s.gender,
        avatar: createRandomAvatar(s.gender)
    }));
    saveNames();
    renderStage1();
    SoundManager.play('ui_click', { volume: 0.8 });
    triggerHaptic(18);
    showToast('已載入 6 位範例朋友！', '✨');
}

function clearAllParticipants() {
    if (participants.length === 0) return;
    openConfirm('清空名單？', '將會移除目前所有已加入的朋友。', () => {
        participants = [];
        Object.keys(AVATAR_IMAGE_CACHE).forEach(k => delete AVATAR_IMAGE_CACHE[k]);
        saveNames();
        renderStage1();
    });
}

function renderStage1() {
    const listEl = document.getElementById('participantsList');
    document.getElementById('countBadge').textContent = `${participants.length} 人`;
    const hint = document.getElementById('stage1Hint');
    const goBtn = document.getElementById('goStage2Btn');

    if (participants.length === 0) {
        listEl.innerHTML = `<div class="text-center py-7 space-y-1.5">
            <div class="text-3xl opacity-75">🎈</div>
            <p class="text-xs font-bold text-stone-400">目前還沒有參加者</p>
            <p class="text-[11px] text-stone-400">請從上方新增，或點擊「載入 6 位範例」快速體驗</p>
        </div>`;
    } else {
        listEl.innerHTML = participants.map((p, idx) => `
            <div class="flex items-center justify-between bg-gradient-to-r from-stone-50 to-amber-50/40 border border-amber-100 rounded-2xl px-3 py-2 shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
                <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-10 h-10 rounded-full overflow-hidden shadow-sm border-2 border-white ring-1 ring-amber-200/80 shrink-0">${getAvatarSvg(p)}</div>
                    <div class="min-w-0">
                        <div class="flex items-center gap-1.5">
                            <span class="font-black text-sm text-stone-800 truncate">${escapeHtml(p.name)}</span>
                            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${p.gender === 'female' ? 'bg-pink-100 text-pink-600' : 'bg-sky-100 text-sky-600'}">${p.gender === 'female' ? '女' : '男'}</span>
                        </div>
                    </div>
                </div>
                <button onclick="removeParticipant('${p.id}')" class="w-8 h-8 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 active:scale-90 transition flex items-center justify-center shrink-0">
                    <i class="fa-solid fa-trash-can text-xs"></i>
                </button>
            </div>
        `).join('');
    }

    if (participants.length >= 3) {
        goBtn.disabled = false;
        goBtn.classList.remove('opacity-50');
        hint.textContent = `已有 ${participants.length} 位朋友準備好，點擊開始！`;
    } else {
        goBtn.disabled = true;
        goBtn.classList.add('opacity-50');
        hint.textContent = '至少需要 3 位參加者才能開始抽獎喔！';
    }
}

function initStage2State() {
    cancelActiveLoops();
    results = [];
    remainingDrawers = participants.map(p => p.id);
    availableGifts = participants.map(p => p.id);
    firstDrawerId = participants[0].id;
    currentDrawerId = participants[0].id;
    currentRotation = 0;
    lastWinnerId = null;
    isPlaying = false;
    rouletteWinnerPop = null;
    wheelWinnerPop = null;
    rouletteTrail = [];
    dartState = null;
    randomizePinballBumpers();
}

// 人數過多時，改用不受限的玩法
function applyCrowdLimit() {
    if (isModeAllowed(currentMode)) return;
    currentMode = CROWD_FALLBACK_MODE;
    showToast(`超過 ${CROWD_LIMIT} 人，已停用俄羅斯輪盤與彈珠台`, '⚠️');
}

function enterStage2() {
    if (participants.length < 3) return showToast('至少需要 3 人才能開始抽獎！', '⚠️');
    SoundManager.ensure();
    SoundManager.play('ui_click', { volume: 0.85 });
    triggerHaptic(22);
    applyCrowdLimit();
    initStage2State();
    renderStage2Controls();
    setStage(2);
    refreshCurrentModeView();
}

function confirmBackToStage1() {
    if (isPlaying) return;
    if (results.length > 0) {
        openConfirm('返回修改名單？', '將會清除目前的抽獎進度喔！', () => {
            cancelActiveLoops();
            setStage(1);
        });
    } else {
        cancelActiveLoops();
        setStage(1);
    }
}

function getEligibleTargets() {
    if (availableGifts.length === 1) {
        return [...availableGifts];
    }
    return availableGifts.filter(id => id !== currentDrawerId && id !== firstDrawerId);
}

function pickValidWinner() {
    const eligible = getEligibleTargets();
    const idx = Math.floor(Math.random() * eligible.length);
    return eligible[idx];
}

function finishRound(winnerId) {
    cancelActiveLoops();
    isPlaying = false;
    SoundManager.play('win');
    triggerHaptic([35, 30, 50]);
    if (typeof confetti === 'function') {
        confetti({ particleCount: 95, spread: 72, origin: { y: 0.58 } });
    }

    const drawerName = getName(currentDrawerId);
    const winnerName = getName(winnerId);

    results.push({
        drawerId: currentDrawerId,
        drawerName,
        winnerId,
        winnerName
    });
    remainingDrawers = remainingDrawers.filter(id => id !== currentDrawerId);
    availableGifts = availableGifts.filter(id => id !== winnerId);
    // 下一位抽獎者要以「實際抽中」的人為準（部分玩法的結果會和開局預選不同）
    lastWinnerId = winnerId;

    document.getElementById('modalDrawerName').textContent = drawerName;
    document.getElementById('modalWinnerName').textContent = winnerName;
    const modalAv = document.getElementById('modalAvatars');
    if (modalAv) {
        const dp = participants.find(x => x.id === currentDrawerId);
        const wp = participants.find(x => x.id === winnerId);
        modalAv.innerHTML = `
            <div class="w-12 h-12 rounded-full overflow-hidden border-2 border-festive-red shadow-md bg-rose-50">${dp ? getAvatarSvg(dp) : ''}</div>
            <i class="fa-solid fa-arrow-right-long text-festive-gold text-lg"></i>
            <div class="w-12 h-12 rounded-full overflow-hidden border-2 border-festive-green shadow-md bg-emerald-50 ring-2 ring-amber-300/70">${wp ? getAvatarSvg(wp) : ''}</div>
        `;
    }

    const isAllDone = availableGifts.length === 0;
    const hintEl = document.getElementById('modalNextHint');
    const actionBtn = document.getElementById('modalActionBtn');

    if (isAllDone) {
        hintEl.textContent = '太棒了！最後一位剛好抽到第一位朋友的禮物，完成完美接龍 🎉';
        actionBtn.textContent = '查看完整結果總覽';
    } else {
        hintEl.innerHTML = `下一位請把手機交給 <b class="text-festive-red">${escapeHtml(winnerName)}</b> 繼續抽獎！`;
        actionBtn.textContent = `交給 ${winnerName} 抽獎`;
    }

    document.getElementById('resultModal').classList.remove('hidden');
    renderStage2Controls();
}

function proceedAfterResult() {
    document.getElementById('resultModal').classList.add('hidden');
    SoundManager.play('ui_click', { volume: 0.7 });
    if (availableGifts.length === 0) {
        renderStage3();
        setStage(3);
        return;
    }
    currentDrawerId = lastWinnerId;
    dartState = null;
    rouletteWinnerPop = null;
    wheelWinnerPop = null;
    renderStage2Controls();
    refreshCurrentModeView();
}

function renderStage3() {
    const listEl = document.getElementById('resultsList');
    listEl.innerHTML = results.map((r, idx) => `
        <div class="flex items-center justify-between bg-gradient-to-r from-stone-50 to-amber-50/40 border border-amber-100 rounded-2xl px-3.5 py-2.5 shadow-sm">
            <div class="flex items-center gap-2 min-w-0">
                <span class="w-6 h-6 rounded-full bg-gradient-to-br from-festive-red to-festive-darkRed text-white text-xs font-black flex items-center justify-center shrink-0 shadow-sm">${idx + 1}</span>
                <span class="font-black text-sm text-stone-800 truncate">${escapeHtml(r.drawerName)}</span>
            </div>
            <div class="flex items-center gap-1.5 text-[11px] text-stone-400 font-bold shrink-0 mx-1">
                <span>抽到</span>
                <i class="fa-solid fa-arrow-right text-festive-gold"></i>
            </div>
            <div class="font-black text-sm text-festive-green bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl shrink-0">
                ${escapeHtml(r.winnerName)} 🎁
            </div>
        </div>
    `).join('');

    const chainText = results.map(r => escapeHtml(r.drawerName)).join(' ➔ ') + ' ➔ ' + escapeHtml(results[0].drawerName);
    document.getElementById('cycleSummary').innerHTML = `<b class="text-amber-900">完美閉環接龍：</b><br><span class="font-bold text-stone-700">${chainText}</span>`;
}

function copyResultsToClipboard() {
    const lines = [
        '🎄 交換禮物派對結果總覽 🎁',
        '————————————'
    ];
    results.forEach((r, i) => {
        lines.push(`${i + 1}. ${r.drawerName} ➔ 抽到 ${r.winnerName} 的禮物`);
    });
    lines.push('————————————');
    lines.push('完整接龍：' + results.map(r => r.drawerName).join(' → ') + ' → ' + results[0].drawerName);
    const text = lines.join('\n');

    const fallbackCopy = () => {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            showToast('已複製結果，快貼到 LINE 群組吧！', '📋');
        } catch (e) {
            showToast('複製失敗，請手動截圖喔', '⚠️');
        }
        document.body.removeChild(textarea);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
            .then(() => showToast('已複製結果，快貼到 LINE 群組吧！', '📋'))
            .catch(fallbackCopy);
    } else {
        fallbackCopy();
    }
}

function playAgainKeepNames() {
    SoundManager.play('ui_click', { volume: 0.8 });
    applyCrowdLimit();
    initStage2State();
    renderStage2Controls();
    setStage(2);
    refreshCurrentModeView();
    showToast('已重置抽獎，保留原有名單！', '🔄');
}
