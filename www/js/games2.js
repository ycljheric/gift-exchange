// ========================================================================
// 🎰 遊戲模式實作（第 2 部分：小瑪莉、彈珠台、夾娃娃機、捕魚）
// ========================================================================

// ======================== 模式 4：小瑪莉機台 ========================
function renderSlotBoard() {
    const board = document.getElementById('slotBoard');
    if (!board) return;
    const n = availableGifts.length;
    const ringCells = SLOT_RING_INDICES.map((gridIdx, ringIdx) => {
        const id = n > 0 ? availableGifts[ringIdx % n] : null;
        const p = id ? participants.find(x => x.id === id) : null;
        const svg = p ? getAvatarSvg(p) : '';
        return { gridIdx, ringIdx, id, name: p ? p.name : '', svg };
    });

    let html = '';
    for (let g = 0; g < 16; g++) {
        const cell = ringCells.find(c => c.gridIdx === g);
        if (cell) {
            html += `
                <div id="slot-cell-${cell.ringIdx}" class="slot-tile rounded-xl p-1 flex flex-col items-center justify-center border-2 border-amber-300/90 transition-all duration-75">
                    <div class="w-9 h-9 rounded-full overflow-hidden shadow-sm">${cell.svg}</div>
                    <span class="text-[9px] font-black text-stone-800 truncate max-w-full mt-0.5">${escapeHtml(cell.name)}</span>
                </div>
            `;
        } else if (g === 5) {
            html += `<div class="col-span-2 row-span-2 bg-gradient-to-b from-stone-950 via-red-950 to-stone-950 rounded-2xl border-2 border-festive-gold/80 shadow-[inset_0_4px_14px_rgba(0,0,0,0.85)] flex flex-col items-center justify-center text-center p-2">
                <span class="text-2xl drop-shadow">🎰</span>
                <span id="slotCenterText" class="text-[11px] font-black text-amber-300 mt-1 tracking-wide">準備啟動</span>
                <span id="slotCenterSub" class="text-[9px] font-bold text-amber-200/60 mt-0.5">LUCKY DRAW</span>
            </div>`;
        }
    }
    board.innerHTML = html;
}

function startSlotGame(winnerId) {
    renderSlotBoard();
    const n = availableGifts.length;
    const winnerGiftIdx = availableGifts.indexOf(winnerId);
    const ringLen = SLOT_RING_INDICES.length;
    const targetRingCandidates = [];
    for (let i = 0; i < ringLen; i++) {
        if (i % n === winnerGiftIdx) targetRingCandidates.push(i);
    }
    const targetRingIdx = targetRingCandidates[Math.floor(Math.random() * targetRingCandidates.length)];
    const totalSteps = ringLen * (5 + Math.floor(Math.random() * 2)) + targetRingIdx;
    const duration = gameDurationSec * 1000;
    const startTime = performance.now();
    let lastStep = -1;

    function frame(now) {
        const t = Math.min(1, (now - startTime) / duration);
        const easeOut = 1 - Math.pow(1 - t, 2.0);
        const step = Math.min(totalSteps, Math.round(easeOut * totalSteps));

        if (step !== lastStep) {
            document.querySelectorAll('[id^="slot-cell-"]').forEach(el => {
                el.classList.remove('slot-active', 'slot-winner-pulse');
            });
            const activeEl = document.getElementById(`slot-cell-${step % ringLen}`);
            if (activeEl) {
                activeEl.classList.add('slot-active');
                if (step === totalSteps) activeEl.classList.add('slot-winner-pulse');
            }
            const centerText = document.getElementById('slotCenterText');
            const centerSub = document.getElementById('slotCenterSub');
            if (centerText) centerText.textContent = getName(availableGifts[(step % ringLen) % n]);
            if (centerSub) centerSub.textContent = step === totalSteps ? '★ JACKPOT ★' : 'SPINNING...';
            playSlotStepSound(step, step === totalSteps);
            if (step === totalSteps) triggerHaptic([24, 22, 34]);
            lastStep = step;
        }

        if (t < 1) {
            activeRafIds.slot = requestAnimationFrame(frame);
        } else {
            activeRafIds.slot = null;
            setTimeout(() => finishRound(winnerId), 550);
        }
    }
    activeRafIds.slot = requestAnimationFrame(frame);
}

// ======================== 模式 5：夜市彈珠台 ========================
function getPinballLayout(w, h, dpr) {
    const pegs = [];
    const rows = Math.max(3, Math.min(15, pinballRows));
    const cols = 6;
    const startY = 80 * dpr;
    const endY = h - 96 * dpr;
    const playableW = w - 42 * dpr;
    const slotH = 58 * dpr;

    if (!pinballBumpers.length) randomizePinballBumpers();
    const bumpers = pinballBumpers.map(bp => ({
        x: bp.xRatio * playableW,
        y: bp.yRatio * (h - slotH),
        r: 15 * dpr
    }));
    const topBumper = { x: playableW * 0.5, y: 60 * dpr, r: 11 * dpr };
    const clearance = 10 * dpr;

    for (let r = 0; r < rows; r++) {
        const y = rows === 1 ? (startY + endY) / 2 : startY + (r / (rows - 1)) * (endY - startY);
        const offset = r % 2 === 1 ? (playableW / (cols + 1)) * 0.5 : 0;
        for (let c = 1; c <= cols; c++) {
            const px = (playableW / (cols + 1)) * c + offset - (r % 2 === 1 ? 8 * dpr : 0);
            const hitsBumper = bumpers.some(b => Math.hypot(px - b.x, y - b.y) < b.r + clearance);
            const hitsTop = Math.hypot(px - topBumper.x, y - topBumper.y) < topBumper.r + clearance;
            if (!hitsBumper && !hitsTop) pegs.push({ x: px, y });
        }
    }
    return { pegs, playableW, slotH };
}

function getPinballBoardCache(w, h, playableW, dpr) {
    const key = `${w}x${h}x${playableW}@${dpr}`;
    if (pinballCache.key === key && pinballCache.canvas) return pinballCache.canvas;
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const c = off.getContext('2d');

    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#1E1109');
    bg.addColorStop(0.5, '#140B06');
    bg.addColorStop(1, '#221309');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    for (let x = 0; x < w; x += 6 * dpr) {
        c.fillStyle = (Math.floor(x) % 12 === 0) ? 'rgba(255,215,150,0.032)' : 'rgba(0,0,0,0.12)';
        c.fillRect(x, 0, 3 * dpr, h);
    }

    const spot = c.createRadialGradient(playableW * 0.5, h * 0.42, 10 * dpr, playableW * 0.5, h * 0.42, h * 0.65);
    spot.addColorStop(0, 'rgba(245, 158, 11, 0.14)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = spot;
    c.fillRect(0, 0, w, h);

    c.strokeStyle = 'rgba(242,183,5,0.22)';
    c.lineWidth = 1.5 * dpr;
    c.strokeRect(5 * dpr, 5 * dpr, playableW - 10 * dpr, h - 10 * dpr);

    pinballCache = { key, canvas: off };
    return off;
}

function initPinballView() {
    const canvas = document.getElementById('pinballCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.min((canvas.parentElement ? canvas.parentElement.clientWidth - 20 : 320) || 320, 340);
    const h = Math.max(360, Math.min(445, Math.floor(window.innerHeight * 0.52)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    pinballFlashes = [];
    pinballTrail = [];
    pinballSparks = [];
    pinballCombo = 0;
    const status = document.getElementById('pinballStatusText');
    if (status) status.textContent = '準備拉桿發射！';
    drawPinballFrame(null, 0, null);
}

function addPinballImpact(x, y, color, big = false) {
    pinballFlashes.push({ x, y, r: big ? 16 : 6, maxR: big ? 40 : 18, life: 1, color });
    const cnt = big ? 8 : 4;
    for (let i = 0; i < cnt; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (big ? 90 : 50) + Math.random() * 80;
        pinballSparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color });
    }
}

function drawPinballFrame(ball, springPull, winnerIdx) {
    const canvas = document.getElementById('pinballCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width, h = canvas.height;
    const { pegs, playableW, slotH } = getPinballLayout(w, h, dpr);

    ctx.drawImage(getPinballBoardCache(w, h, playableW, dpr), 0, 0);

    const railGrad = ctx.createLinearGradient(playableW - 2 * dpr, 0, playableW + 2 * dpr, 0);
    railGrad.addColorStop(0, '#FEF08A'); railGrad.addColorStop(0.5, '#F59E0B'); railGrad.addColorStop(1, '#78350F');
    ctx.strokeStyle = railGrad;
    ctx.lineWidth = 3.5 * dpr;
    ctx.beginPath(); ctx.moveTo(playableW, 65 * dpr); ctx.lineTo(playableW, h); ctx.stroke();

    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2.8 * dpr;
    ctx.beginPath();
    ctx.arc(w / 2, 108 * dpr, w / 2 - 4 * dpr, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();

    pinballFlashes.forEach(f => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life * 0.75);
        ctx.strokeStyle = f.color;
        ctx.lineWidth = 3 * dpr;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * dpr, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    });

    if (!pinballBumpers.length) randomizePinballBumpers();
    pinballBumpers.forEach(bp => {
        const bx = bp.xRatio * playableW;
        const by = bp.yRatio * (h - slotH);
        const br = 15 * dpr;
        ctx.save();
        ctx.shadowColor = 'rgba(245,158,11,0.55)'; ctx.shadowBlur = 10 * dpr;
        const g = ctx.createRadialGradient(bx - 3.5 * dpr, by - 3.5 * dpr, 2 * dpr, bx, by, br);
        g.addColorStop(0, '#FEF9C3'); g.addColorStop(0.55, '#F59E0B'); g.addColorStop(1, '#92400E');
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2 * dpr; ctx.stroke();
        ctx.beginPath(); ctx.arc(bx, by, br * 0.45, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.4 * dpr; ctx.stroke();
    });

    const topBumperX = playableW * 0.5, topBumperY = 60 * dpr, topBumperR = 11 * dpr;
    const tbg = ctx.createRadialGradient(topBumperX - 2 * dpr, topBumperY - 2 * dpr, 1 * dpr, topBumperX, topBumperY, topBumperR);
    tbg.addColorStop(0, '#FECACA'); tbg.addColorStop(0.6, '#DC2626'); tbg.addColorStop(1, '#7F1D1D');
    ctx.beginPath(); ctx.arc(topBumperX, topBumperY, topBumperR, 0, Math.PI * 2); ctx.fillStyle = tbg; ctx.fill();
    ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 1.8 * dpr; ctx.stroke();

    const padW = 10 * dpr, padH = 44 * dpr;
    ctx.fillStyle = '#E11D48'; ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 1.5 * dpr;
    ctx.beginPath(); ctx.roundRect(2 * dpr, h * 0.52, padW, padH, 5 * dpr); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(playableW - padW - 2 * dpr, h * 0.48, padW, padH, 5 * dpr); ctx.fill(); ctx.stroke();

    pegs.forEach(p => {
        ctx.beginPath(); ctx.arc(p.x + 1 * dpr, p.y + 1.5 * dpr, 4 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
        const pg = ctx.createRadialGradient(p.x - 1 * dpr, p.y - 1 * dpr, 0.5 * dpr, p.x, p.y, 4 * dpr);
        pg.addColorStop(0, '#FEF9C3'); pg.addColorStop(1, '#CA8A04');
        ctx.beginPath(); ctx.arc(p.x, p.y, 4 * dpr, 0, Math.PI * 2); ctx.fillStyle = pg; ctx.fill();
    });

    const n = availableGifts.length;
    if (n > 0) {
        const slotW = playableW / n;
        const slotY = h - slotH;
        for (let i = 0; i < n; i++) {
            const sx = i * slotW;
            const isWin = winnerIdx === i;
            ctx.save();
            if (isWin) { ctx.shadowColor = '#FEF08A'; ctx.shadowBlur = 16 * dpr; }
            ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
            ctx.fillRect(sx + 1, slotY, slotW - 2, slotH);
            ctx.restore();
            ctx.strokeStyle = isWin ? '#FFFFFF' : '#F2B705';
            ctx.lineWidth = (isWin ? 3.2 : 1.5) * dpr;
            ctx.strokeRect(sx + 1, slotY, slotW - 2, slotH);

            const id = availableGifts[i];
            const img = getAvatarImage(id);
            const avR = Math.min(slotW * 0.3, 16 * dpr);
            const cx = sx + slotW / 2, cy = slotY + 21 * dpr;
            if (img && img.complete) {
                ctx.save();
                ctx.beginPath(); ctx.arc(cx, cy, avR, 0, Math.PI * 2); ctx.clip();
                ctx.drawImage(img, cx - avR, cy - avR, avR * 2, avR * 2);
                ctx.restore();
                ctx.beginPath(); ctx.arc(cx, cy, avR, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5 * dpr; ctx.stroke();
            }
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `900 ${Math.min(11 * dpr, slotW * 0.24)}px "Noto Sans TC", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
            ctx.fillText(getName(id), cx, h - 5 * dpr);
        }
    }

    const springX = playableW + (w - playableW) / 2;
    const springTop = h - 52 * dpr + springPull * 24 * dpr;
    ctx.fillStyle = '#475569';
    ctx.fillRect(springX - 3 * dpr, springTop, 6 * dpr, h - springTop);
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 2.6 * dpr;
    ctx.beginPath();
    ctx.moveTo(springX, h - 6 * dpr);
    for (let s = 0; s < 5; s++) {
        ctx.lineTo(springX + (s % 2 === 0 ? -8 : 8) * dpr, h - 6 * dpr - ((h - 6 * dpr - springTop) * (s + 0.5)) / 5);
    }
    ctx.lineTo(springX, springTop); ctx.stroke();

    const padGrad = ctx.createLinearGradient(springX - 11 * dpr, springTop, springX + 11 * dpr, springTop);
    padGrad.addColorStop(0, '#991B1B'); padGrad.addColorStop(0.5, '#EF4444'); padGrad.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = padGrad;
    ctx.fillRect(springX - 11 * dpr, springTop - 6 * dpr, 22 * dpr, 7 * dpr);
    ctx.strokeStyle = '#FCA5A5'; ctx.lineWidth = 1 * dpr;
    ctx.strokeRect(springX - 11 * dpr, springTop - 6 * dpr, 22 * dpr, 7 * dpr);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(playableW + 2 * dpr, h - 6 * dpr, w - playableW - 4 * dpr, 6 * dpr);

    pinballSparks.forEach(s => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, 2.2 * dpr, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    });

    if (ball && pinballTrail.length > 1) {
        pinballTrail.forEach((pt, i) => {
            const a = ((i + 1) / pinballTrail.length) * 0.28;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, (2.5 + (i / pinballTrail.length) * 4.5) * dpr, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(226,232,240,${a})`; ctx.fill();
        });
    }

    if (ball) {
        const br = 8 * dpr;
        ctx.beginPath(); ctx.arc(ball.x + 1.8 * dpr, ball.y + 2.6 * dpr, br, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
        const bg = ctx.createRadialGradient(ball.x - 2.4 * dpr, ball.y - 2.4 * dpr, 1 * dpr, ball.x, ball.y, br);
        bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(0.55, '#CBD5E1'); bg.addColorStop(1, '#334155');
        ctx.beginPath(); ctx.arc(ball.x, ball.y, br, 0, Math.PI * 2); ctx.fillStyle = bg; ctx.fill();
    }
}

function startPinballGame(winnerId) {
    initPinballView();
    const canvas = document.getElementById('pinballCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width, h = canvas.height;
    const { pegs, playableW, slotH } = getPinballLayout(w, h, dpr);
    const n = availableGifts.length;
    const status = document.getElementById('pinballStatusText');
    if (status) status.textContent = '拉桿蓄力中...';
    playPinballLaunchSound();

    const startTime = performance.now();
    const ballR = 8 * dpr, pegR = 4 * dpr, bumperR = 15 * dpr;
    const bumpers = pinballBumpers.map(bp => ({
        x: bp.xRatio * playableW,
        y: bp.yRatio * (h - slotH),
        r: bumperR
    }));

    const laneX = playableW + (w - playableW) / 2;
    const arcCx = w / 2, arcCy = 108 * dpr;
    const guideR = laneX - arcCx;
    const topBumper = { x: playableW * 0.5, y: 60 * dpr, r: 11 * dpr };

    let ball = { x: laneX, y: h - 62 * dpr, vx: 0, vy: 0 };
    let phase = 'pull';
    let phaseStart = startTime;
    let prevTime = startTime;
    let lastBounce = 0;
    let landedSlotIdx = -1;
    let finalWinnerId = winnerId;

    const powerConfigs = [
        { label: '弱力', pullScale: 0.65, launchDur: 0.28, arcDur: 0.40, targetAngle: -Math.PI * 0.26, speedMul: 0.34 },
        { label: '中力', pullScale: 0.85, launchDur: 0.24, arcDur: 0.34, targetAngle: -Math.PI * 0.52, speedMul: 0.48 },
        { label: '強力', pullScale: 1.00, launchDur: 0.20, arcDur: 0.30, targetAngle: -Math.PI * 0.78, speedMul: 0.62 }
    ];
    const power = powerConfigs[Math.floor(Math.random() * powerConfigs.length)];

    function frame(now) {
        const dt = Math.min(0.025, (now - prevTime) / 1000);
        prevTime = now;
        const pElapsed = (now - phaseStart) / 1000;

        pinballFlashes.forEach(f => { f.r += (f.maxR - f.r) * Math.min(1, dt * 14); f.life -= dt * 3.2; });
        pinballFlashes = pinballFlashes.filter(f => f.life > 0);
        pinballSparks.forEach(s => { s.x += s.vx * dt * dpr; s.y += s.vy * dt * dpr; s.vy += 120 * dt; s.life -= dt * 3.0; });
        pinballSparks = pinballSparks.filter(s => s.life > 0);

        if (phase === 'pull') {
            const pull = Math.min(1, pElapsed / 0.35) * power.pullScale;
            ball.x = laneX; ball.y = h - 62 * dpr + pull * 22 * dpr;
            drawPinballFrame(ball, pull, null);
            if (pElapsed >= 0.35) {
                phase = 'launch'; phaseStart = now;
                triggerHaptic(18);
                if (status) status.textContent = `彈珠發射（${power.label}）！`;
            }
        } else if (phase === 'launch') {
            const lt = Math.min(1, pElapsed / power.launchDur);
            const ease = 1 - Math.pow(1 - lt, 1.35);
            ball.x = laneX; ball.y = h - 40 * dpr - ease * (h - 40 * dpr - arcCy);
            pinballTrail.push({ x: ball.x, y: ball.y }); if (pinballTrail.length > 7) pinballTrail.shift();
            drawPinballFrame(ball, 0, null);
            if (lt >= 1) { phase = 'arc'; phaseStart = now; }
        } else if (phase === 'arc') {
            const arcDur = power.arcDur;
            const at = Math.min(1, pElapsed / arcDur);
            const angle = power.targetAngle * at;
            ball.x = arcCx + Math.cos(angle) * guideR;
            ball.y = arcCy + Math.sin(angle) * guideR;
            pinballTrail.push({ x: ball.x, y: ball.y }); if (pinballTrail.length > 7) pinballTrail.shift();
            drawPinballFrame(ball, 0, null);
            if (at >= 1) {
                phase = 'physics'; phaseStart = now;
                const tangentSpeed = (Math.abs(power.targetAngle) * guideR) / arcDur * power.speedMul;
                ball.vx = Math.sin(power.targetAngle) * tangentSpeed + (Math.random() - 0.5) * 35 * dpr;
                ball.vy = -Math.cos(power.targetAngle) * tangentSpeed * 0.35 + 45 * dpr;
                if (status) status.textContent = `彈珠彈跳中（${power.label}）...`;
            }
        } else if (phase === 'physics') {
            const gravity = 460 * dpr;
            ball.vy += gravity * dt;
            ball.x += ball.vx * dt;
            ball.y += ball.vy * dt;

            pinballTrail.push({ x: ball.x, y: ball.y });
            if (pinballTrail.length > 6) pinballTrail.shift();

            if (ball.x < ballR + 4 * dpr) {
                ball.x = ballR + 4 * dpr;
                ball.vx = Math.abs(ball.vx) * 0.80 + 18 * dpr;
            } else if (ball.x > playableW - ballR - 4 * dpr) {
                ball.x = playableW - ballR - 4 * dpr;
                ball.vx = -Math.abs(ball.vx) * 0.80 - 18 * dpr;
            }
            if (ball.y < ballR + 18 * dpr) {
                ball.y = ballR + 18 * dpr;
                ball.vy = Math.abs(ball.vy) * 0.72;
            }

            const pan = (ball.x / playableW - 0.5) * 1.4;

            for (let i = 0; i < pegs.length; i++) {
                const p = pegs[i];
                const dx = ball.x - p.x, dy = ball.y - p.y;
                const dist = Math.hypot(dx, dy);
                const minDist = ballR + pegR;
                if (dist > 0 && dist < minDist) {
                    const nx = dx / dist, ny = dy / dist;
                    ball.x = p.x + nx * minDist; ball.y = p.y + ny * minDist;
                    const dot = ball.vx * nx + ball.vy * ny;
                    if (dot < 0) {
                        ball.vx = (ball.vx - 2 * dot * nx) * 0.78 + (Math.random() - 0.5) * 45 * dpr;
                        ball.vy = (ball.vy - 2 * dot * ny) * 0.78;
                        addPinballImpact(p.x, p.y, '#FEF08A', false);
                        if (now - lastBounce > 65) {
                            SoundManager.play('pinball_peg', { pan });
                            lastBounce = now;
                        }
                    }
                }
            }

            for (let i = 0; i < bumpers.length; i++) {
                const b = bumpers[i];
                const dx = ball.x - b.x, dy = ball.y - b.y;
                const dist = Math.hypot(dx, dy);
                const minDist = ballR + b.r;
                if (dist > 0 && dist < minDist) {
                    const nx = dx / dist, ny = dy / dist;
                    ball.x = b.x + nx * minDist; ball.y = b.y + ny * minDist;
                    const speed = Math.max(220 * dpr, Math.hypot(ball.vx, ball.vy) * 1.05);
                    ball.vx = nx * speed; ball.vy = ny * speed;
                    pinballCombo++;
                    addPinballImpact(b.x, b.y, '#FACC15', true);
                    if (now - lastBounce > 65) {
                        SoundManager.play('pinball_bumper', { pan, combo: pinballCombo });
                        triggerHaptic(14);
                        lastBounce = now;
                    }
                }
            }

            {
                const dx = ball.x - topBumper.x, dy = ball.y - topBumper.y;
                const dist = Math.hypot(dx, dy);
                const minDist = ballR + topBumper.r;
                if (dist > 0 && dist < minDist) {
                    const nx = dx / dist, ny = dy / dist;
                    ball.x = topBumper.x + nx * minDist; ball.y = topBumper.y + ny * minDist;
                    const speed = Math.max(200 * dpr, Math.hypot(ball.vx, ball.vy) * 1.04);
                    ball.vx = nx * speed; ball.vy = ny * speed;
                    pinballCombo++;
                    addPinballImpact(topBumper.x, topBumper.y, '#FCA5A5', true);
                    if (now - lastBounce > 65) {
                        SoundManager.play('pinball_bumper', { pan, combo: pinballCombo });
                        lastBounce = now;
                    }
                }
            }

            if (ball.y > h * 0.52 && ball.y < h * 0.52 + 44 * dpr && ball.x < 14 * dpr + ballR) {
                ball.x = 14 * dpr + ballR; ball.vx = Math.max(170 * dpr, Math.abs(ball.vx) * 1.12);
            }
            if (ball.y > h * 0.48 && ball.y < h * 0.48 + 44 * dpr && ball.x > playableW - 14 * dpr - ballR) {
                ball.x = playableW - 14 * dpr - ballR; ball.vx = -Math.max(170 * dpr, Math.abs(ball.vx) * 1.12);
            }

            if (ball.y >= h - slotH + 18 * dpr) {
                ball.y = h - slotH + 22 * dpr;
                const slotW = playableW / n;
                landedSlotIdx = Math.max(0, Math.min(n - 1, Math.floor(ball.x / slotW)));
                const naturalId = availableGifts[landedSlotIdx];
                const eligible = getEligibleTargets();
                finalWinnerId = eligible.includes(naturalId) ? naturalId : winnerId;
                phase = 'landed';
                activeRafIds.pinball = null;
                drawPinballFrame(ball, 0, landedSlotIdx);
                if (status) status.textContent = `落入 ${getName(finalWinnerId)}！`;
                SoundManager.play('pinball_slot', { pan });
                triggerHaptic(32);
                setTimeout(() => finishRound(finalWinnerId), 550);
                return;
            }

            if ((now - startTime) / 1000 >= 30 && ball.y < h - slotH) {
                ball.vy += 800 * dpr * dt;
            }
            drawPinballFrame(ball, 0, null);
        }

        if (phase !== 'landed') {
            activeRafIds.pinball = requestAnimationFrame(frame);
        }
    }
    activeRafIds.pinball = requestAnimationFrame(frame);
}

// ======================== 模式 6：幸運夾娃娃機 ========================
function setClawMove(dir) {
    clawState.moveDir = dir;
}

function triggerClawDrop() {
    if (clawState.phase !== 'aim') return;
    clawState.phase = 'drop';
    const dropBtn = document.getElementById('clawDropBtn');
    if (dropBtn) dropBtn.disabled = true;
    SoundManager.play('claw_drop', { pan: (clawState.clawX - 0.5) * 1.2 });
    triggerHaptic(22);
}

function spawnClawParticles(nx, ny, color, count = 10) {
    for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 0.08 + Math.random() * 0.22;
        clawState.particles.push({
            x: nx, y: ny,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 0.08,
            r: 2 + Math.random() * 3,
            life: 1,
            color
        });
    }
}

function initClawView() {
    if (clawState.rafId) {
        cancelAnimationFrame(clawState.rafId);
        clawState.rafId = null;
    }
    const canvas = document.getElementById('clawCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.min((canvas.parentElement ? canvas.parentElement.clientWidth : 320) || 320, 340);
    const h = Math.max(255, Math.min(295, Math.floor(window.innerHeight * 0.39)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const reveal = document.getElementById('clawRevealBox');
    if (reveal) reveal.classList.add('hidden');
    const dropBtn = document.getElementById('clawDropBtn');
    if (dropBtn) dropBtn.disabled = true;
    const status = document.getElementById('clawStatusText');
    if (status) status.textContent = '點擊下方「開始投幣」';

    const ballColors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#8B5CF6', '#14B8A6', '#F97316'];
    const n = availableGifts.length;
    clawState.balls = availableGifts.map((id, idx) => ({
        id,
        x: 0.30 + ((idx + 0.5) / Math.max(1, n)) * 0.60 + (Math.random() - 0.5) * 0.04,
        y: 0.72 + Math.random() * 0.12,
        vx: (Math.random() - 0.5) * 0.14,
        vy: (Math.random() - 0.5) * 0.06,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 2.5,
        r: 0.064,
        color: ballColors[idx % ballColors.length]
    }));
    clawState.particles = [];
    clawState.clawX = 0.55;
    clawState.clawY = 0.14;
    clawState.moveDir = 0;
    clawState.swayAngle = 0;
    clawState.swayVel = 0;
    clawState.openRatio = 0.9;
    clawState.flapAngle = 0;
    clawState.shakeTimer = 0;
    clawState.phase = 'idle';
    clawState.attempts = 0;
    clawState.grabbedBall = null;
    drawClawFrame(canvas, dpr);
}

function drawClawFrame(canvas, dpr) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const now = performance.now() / 1000;
    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#FFF1F2');
    bg.addColorStop(0.45, '#E0F2FE');
    bg.addColorStop(0.82, '#FEF3C7');
    bg.addColorStop(1, '#FDE68A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 6; i++) {
        ctx.fillRect(i * (w / 3), 0, w * 0.09, h);
    }

    for (let i = 0; i < 7; i++) {
        const bx = w * (0.08 + i * 0.14);
        const by = h * (0.28 + Math.sin(i * 1.1) * 0.05);
        const pulse = 0.55 + 0.45 * Math.sin(now * 2.8 + i * 1.3);
        const glow = ctx.createRadialGradient(bx, by, 1 * dpr, bx, by, 18 * dpr);
        glow.addColorStop(0, `rgba(254, 240, 138, ${0.42 * pulse})`);
        glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(bx, by, 18 * dpr, 0, Math.PI * 2); ctx.fill();
    }

    const ledL = ctx.createLinearGradient(0, 0, 18 * dpr, 0);
    ledL.addColorStop(0, 'rgba(255,255,255,0.65)'); ledL.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ledL; ctx.fillRect(0, 0, 18 * dpr, h);
    const ledR = ctx.createLinearGradient(w, 0, w - 18 * dpr, 0);
    ledR.addColorStop(0, 'rgba(255,255,255,0.65)'); ledR.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ledR; ctx.fillRect(w - 18 * dpr, 0, 18 * dpr, h);

    const floorY = h * 0.89;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
    floorGrad.addColorStop(0, '#F59E0B');
    floorGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, w, h - floorY);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, floorY, w, 2 * dpr);

    const chuteW = w * 0.225;
    const chuteH = 66 * dpr;
    const chuteTop = h - chuteH;

    const chuteBg = ctx.createLinearGradient(0, chuteTop, chuteW, h);
    chuteBg.addColorStop(0, '#0F172A');
    chuteBg.addColorStop(1, '#1E293B');
    ctx.fillStyle = chuteBg;
    ctx.fillRect(0, chuteTop + 12 * dpr, chuteW, chuteH - 12 * dpr);

    ctx.save();
    ctx.translate(chuteW - 4 * dpr, chuteTop + 12 * dpr);
    ctx.rotate(-Math.abs(clawState.flapAngle));
    ctx.fillStyle = 'rgba(226,232,240,0.38)';
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.2 * dpr;
    ctx.fillRect(-chuteW + 6 * dpr, 0, chuteW - 8 * dpr, 38 * dpr);
    ctx.strokeRect(-chuteW + 6 * dpr, 0, chuteW - 8 * dpr, 38 * dpr);
    ctx.restore();

    const barGrad = ctx.createLinearGradient(chuteW - 5 * dpr, chuteTop, chuteW + 5 * dpr, chuteTop);
    barGrad.addColorStop(0, '#92400E');
    barGrad.addColorStop(0.5, '#FEF08A');
    barGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(chuteW - 4 * dpr, chuteTop + 4 * dpr, 9 * dpr, chuteH - 4 * dpr, 3 * dpr);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, chuteTop + 8 * dpr, chuteW + 3 * dpr, 5 * dpr);

    ctx.fillStyle = '#FEF08A';
    ctx.font = `900 ${9.5 * dpr}px "Noto Sans TC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('PRIZE', chuteW / 2, h - 16 * dpr);

    if (clawState.phase === 'aim' || clawState.phase === 'drop') {
        const guideX = clawState.clawX * w;
        ctx.save();
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
        ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath();
        ctx.moveTo(guideX, clawState.clawY * h + 28 * dpr);
        ctx.lineTo(guideX, floorY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.ellipse(guideX, floorY + 2 * dpr, 18 * dpr, 4.5 * dpr, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
        ctx.fill();
        ctx.restore();
    }

    clawState.balls.forEach(b => {
        const bx = b.x * w, by = b.y * h, br = b.r * w;
        const shadowScale = Math.max(0.35, 1 - Math.max(0, (0.88 - b.y) * 1.6));
        ctx.beginPath();
        ctx.ellipse(bx, Math.min(floorY + 3 * dpr, by + br * 0.92), br * 0.85 * shadowScale, br * 0.25 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,0,0,${0.26 * shadowScale})`;
        ctx.fill();

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(b.rot || 0);

        ctx.beginPath(); ctx.arc(0, 0, br, 0, Math.PI * 2); ctx.clip();

        const topG = ctx.createRadialGradient(-br * 0.32, -br * 0.38, br * 0.1, 0, 0, br);
        topG.addColorStop(0, '#FFFFFF');
        topG.addColorStop(0.26, b.color);
        topG.addColorStop(1, '#1E293B');
        ctx.fillStyle = topG;
        ctx.fillRect(-br, -br, br * 2, br);

        const botG = ctx.createLinearGradient(0, 0, 0, br);
        botG.addColorStop(0, 'rgba(255,255,255,0.92)');
        botG.addColorStop(0.6, 'rgba(226,232,240,0.88)');
        botG.addColorStop(1, 'rgba(148,163,184,0.82)');
        ctx.fillStyle = botG;
        ctx.fillRect(-br, 0, br * 2, br);

        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.fillRect(-br, -br * 0.11, br * 2, br * 0.22);
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 1 * dpr;
        ctx.beginPath(); ctx.moveTo(-br, -br * 0.11); ctx.lineTo(br, -br * 0.11); ctx.moveTo(-br, br * 0.11); ctx.lineTo(br, br * 0.11); ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.font = `900 ${br * 0.72}px sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, -br * 0.48);

        ctx.beginPath();
        ctx.ellipse(-br * 0.34, -br * 0.34, br * 0.22, br * 0.12, -0.7, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fill();

        ctx.restore();

        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6 * dpr; ctx.stroke();
    });

    const railY = 13 * dpr;
    const railG = ctx.createLinearGradient(0, railY - 4 * dpr, 0, railY + 5 * dpr);
    railG.addColorStop(0, '#E2E8F0'); railG.addColorStop(0.5, '#64748B'); railG.addColorStop(1, '#1E293B');
    ctx.fillStyle = railG;
    ctx.fillRect(0, railY - 3 * dpr, w, 7 * dpr);

    const cx = clawState.clawX * w;
    const cy = clawState.clawY * h;
    const shakeX = clawState.shakeTimer > 0 ? Math.sin(now * 90) * 3.5 * dpr : 0;

    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.roundRect(cx - 18 * dpr, railY - 7 * dpr, 36 * dpr, 15 * dpr, 4 * dpr); ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath(); ctx.arc(cx - 10 * dpr, railY + 1 * dpr, 3 * dpr, 0, Math.PI * 2); ctx.arc(cx + 10 * dpr, railY + 1 * dpr, 3 * dpr, 0, Math.PI * 2); ctx.fill();

    const cableLen = Math.max(8 * dpr, cy - railY);
    ctx.save();
    ctx.translate(cx + shakeX, railY + 4 * dpr);
    ctx.rotate(clawState.swayAngle);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.6 * dpr;
    ctx.setLineDash([4 * dpr, 2 * dpr]);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, cableLen); ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(0, cableLen);
    const spread = 0.24 + clawState.openRatio * 0.56;

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3 * dpr; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 4 * dpr); ctx.lineTo(0, 26 * dpr); ctx.stroke();

    [-1, 1].forEach(side => {
        const eX = side * (18 * dpr * (0.55 + spread * 0.72));
        const eY = 17 * dpr;
        const tX = side * (5 * dpr + spread * 16 * dpr);
        const tY = 34 * dpr;

        const armGrad = ctx.createLinearGradient(0, 0, eX, tY);
        armGrad.addColorStop(0, '#E2E8F0');
        armGrad.addColorStop(0.5, '#94A3B8');
        armGrad.addColorStop(1, '#475569');
        ctx.strokeStyle = armGrad;
        ctx.lineWidth = 4.2 * dpr;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(side * 4 * dpr, 4 * dpr);
        ctx.lineTo(eX, eY);
        ctx.lineTo(tX, tY);
        ctx.stroke();

        ctx.fillStyle = '#1E293B';
        ctx.beginPath(); ctx.arc(eX, eY, 2.2 * dpr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath(); ctx.arc(tX, tY, 3 * dpr, 0, Math.PI * 2); ctx.fill();
    });

    const headG = ctx.createLinearGradient(-12 * dpr, -7 * dpr, 12 * dpr, 7 * dpr);
    headG.addColorStop(0, '#F43F5E'); headG.addColorStop(0.55, '#BE123C'); headG.addColorStop(1, '#4C0519');
    ctx.fillStyle = headG;
    ctx.beginPath(); ctx.roundRect(-12 * dpr, -7 * dpr, 24 * dpr, 14 * dpr, 5 * dpr); ctx.fill();
    ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 1.4 * dpr; ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath(); ctx.arc(0, 0, 2.8 * dpr, 0, Math.PI * 2); ctx.fill();

    ctx.restore();

    clawState.particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.r * dpr, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    });

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(w * 0.08, 0); ctx.lineTo(w * 0.24, 0); ctx.lineTo(0, h * 0.42); ctx.lineTo(0, h * 0.20);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.30, 0); ctx.lineTo(w * 0.36, 0); ctx.lineTo(0, h * 0.62); ctx.lineTo(0, h * 0.52);
    ctx.closePath(); ctx.fill();
    ctx.restore();
}

function startClawGame(winnerId) {
    initClawView();
    const canvas = document.getElementById('clawCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    clawState.winnerId = winnerId;
    clawState.phase = 'aim';
    clawState.attempts = 0;
    clawState.deadline = performance.now() + gameDurationSec * 1000;
    clawState.lastTime = performance.now();
    const dropBtn = document.getElementById('clawDropBtn');
    if (dropBtn) dropBtn.disabled = false;

    const status = document.getElementById('clawStatusText');
    let willSlipThisTry = false;

    function loop(now) {
        const dt = Math.min(0.04, (now - clawState.lastTime) / 1000);
        clawState.lastTime = now;

        if (clawState.shakeTimer > 0) clawState.shakeTimer = Math.max(0, clawState.shakeTimer - dt);
        clawState.flapAngle *= Math.pow(0.04, dt);

        const accel = (clawState.moveDir - clawState.prevMoveDir);
        if (clawState.phase === 'aim' || clawState.phase === 'carry') {
            const targetSway = clawState.phase === 'aim'
                ? -clawState.moveDir * 0.14
                : 0.11;
            clawState.swayVel += (targetSway - clawState.swayAngle) * 24 * dt - accel * 0.4;
        } else {
            clawState.swayVel += (0 - clawState.swayAngle) * 20 * dt;
        }
        clawState.swayVel *= Math.pow(0.06, dt);
        clawState.swayAngle += clawState.swayVel * dt;
        clawState.prevMoveDir = clawState.moveDir;

        const wantOpen = (clawState.phase === 'aim' || clawState.phase === 'drop' || clawState.phase === 'reset') ? 1 : 0.08;
        clawState.openRatio += (wantOpen - clawState.openRatio) * Math.min(1, dt * 10);

        clawState.particles.forEach(p => {
            p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.45 * dt; p.life -= dt * 1.9;
        });
        clawState.particles = clawState.particles.filter(p => p.life > 0);

        clawState.balls.forEach(b => {
            if (b === clawState.grabbedBall) return;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.rot = (b.rot || 0) + (b.vRot || 0) * dt;
            b.vy += 0.32 * dt;
            if (b.x < 0.285) { b.x = 0.285; b.vx = Math.abs(b.vx) * 0.85 + 0.025; b.vRot = b.vx * 6; }
            if (b.x > 0.93) { b.x = 0.93; b.vx = -Math.abs(b.vx) * 0.85 - 0.025; b.vRot = b.vx * 6; }
            if (b.y > 0.83) { b.y = 0.83; b.vy = -Math.max(0.06, Math.abs(b.vy) * 0.68); b.vx *= 0.96; b.vRot = b.vx * 5; }
            if (b.y < 0.62) { b.y = 0.62; b.vy = Math.abs(b.vy) * 0.55; }
        });

        for (let i = 0; i < clawState.balls.length; i++) {
            const a = clawState.balls[i];
            if (a === clawState.grabbedBall) continue;
            for (let j = i + 1; j < clawState.balls.length; j++) {
                const b = clawState.balls[j];
                if (b === clawState.grabbedBall) continue;
                const dx = b.x - a.x, dy = b.y - a.y;
                const dist = Math.hypot(dx, dy);
                const minD = (a.r + b.r) * 1.02;
                if (dist > 0.0001 && dist < minD) {
                    const nx = dx / dist, ny = dy / dist;
                    const overlap = (minD - dist) * 0.5;
                    a.x -= nx * overlap; a.y -= ny * overlap;
                    b.x += nx * overlap; b.y += ny * overlap;
                    const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
                    const velAlong = rvx * nx + rvy * ny;
                    if (velAlong < 0) {
                        const jImp = -velAlong * 0.72;
                        a.vx -= jImp * nx; a.vy -= jImp * ny;
                        b.vx += jImp * nx; b.vy += jImp * ny;
                    }
                }
            }
        }

        if (clawState.phase === 'aim') {
            clawState.clawX = Math.max(0.28, Math.min(0.90, clawState.clawX + clawState.moveDir * 0.56 * dt));
            if (clawState.moveDir !== 0 && now - clawState.lastMoveSfx > 120) {
                SoundManager.play('claw_move', { pan: (clawState.clawX - 0.5) * 1.1 });
                clawState.lastMoveSfx = now;
            }
            const remain = Math.max(0, (clawState.deadline - now) / 1000);
            if (status) status.textContent = `第 ${clawState.attempts + 1}/3 次・${remain.toFixed(1)}s`;
            if (remain <= 0) triggerClawDrop();
        } else if (clawState.phase === 'drop') {
            clawState.clawY += 0.72 * dt;
            if (clawState.clawY >= 0.74) {
                clawState.clawY = 0.74;
                clawState.attempts++;
                const targetBall = clawState.balls.find(b => b.id === winnerId) || clawState.balls[0];
                clawState.grabbedBall = targetBall;
                if (targetBall) {
                    targetBall.x = clawState.clawX;
                    targetBall.y = clawState.clawY + 0.095;
                }
                willSlipThisTry = clawState.attempts < 3 && Math.random() < 0.4;
                clawState.phase = 'lift';
                SoundManager.play('claw_grab', { pan: (clawState.clawX - 0.5) * 1.1 });
                triggerHaptic(18);
                spawnClawParticles(clawState.clawX, clawState.clawY + 0.1, '#FEF08A', 8);
            }
        } else if (clawState.phase === 'lift') {
            clawState.clawY -= 0.44 * dt;
            if (clawState.grabbedBall) {
                clawState.grabbedBall.x = clawState.clawX + Math.sin(clawState.swayAngle) * 0.04;
                clawState.grabbedBall.y = clawState.clawY + 0.105;
            }
            if (willSlipThisTry && clawState.clawY <= 0.46) {
                const dropped = clawState.grabbedBall;
                if (dropped) {
                    dropped.vx = (Math.random() - 0.5) * 0.25;
                    dropped.vy = 0.22;
                    dropped.vRot = (Math.random() - 0.5) * 8;
                }
                clawState.grabbedBall = null;
                clawState.shakeTimer = 0.35;
                clawState.phase = 'reset';
                spawnClawParticles(clawState.clawX, clawState.clawY + 0.1, '#FCA5A5', 10);
                if (status) status.textContent = '哎呀！滑掉了，再試一次！';
                SoundManager.play('claw_slip', { pan: (clawState.clawX - 0.5) * 1.1 });
                triggerHaptic([16, 20, 16]);
            } else if (clawState.clawY <= 0.16) {
                clawState.clawY = 0.16;
                clawState.phase = 'carry';
                if (status) status.textContent = '抓緊了！運送至洞口...';
            }
        } else if (clawState.phase === 'reset') {
            clawState.clawY -= 0.55 * dt;
            if (clawState.clawY <= 0.14) {
                clawState.clawY = 0.14;
                clawState.phase = 'aim';
                clawState.deadline = performance.now() + gameDurationSec * 1000;
                const dropBtn = document.getElementById('clawDropBtn');
                if (dropBtn) dropBtn.disabled = false;
            }
        } else if (clawState.phase === 'carry') {
            clawState.clawX -= 0.42 * dt;
            if (clawState.grabbedBall) {
                clawState.grabbedBall.x = clawState.clawX + Math.sin(clawState.swayAngle) * 0.04;
                clawState.grabbedBall.y = clawState.clawY + 0.105;
            }
            if (clawState.clawX <= 0.115) {
                clawState.clawX = 0.115;
                clawState.phase = 'chute';
                clawState.flapAngle = 0.72;
                SoundManager.play('claw_chute');
            }
        } else if (clawState.phase === 'chute') {
            if (clawState.grabbedBall) {
                clawState.grabbedBall.y += 1.08 * dt;
                clawState.grabbedBall.rot = (clawState.grabbedBall.rot || 0) + 6 * dt;
                if (Math.random() < 0.5) spawnClawParticles(clawState.grabbedBall.x, clawState.grabbedBall.y, '#FEF08A', 1);
                if (clawState.grabbedBall.y >= 0.88) {
                    clawState.phase = 'done';
                    clawState.rafId = null;
                    clawState.flapAngle = 0.45;
                    drawClawFrame(canvas, dpr);
                    const reveal = document.getElementById('clawRevealBox');
                    const av = document.getElementById('clawRevealAvatar');
                    const nm = document.getElementById('clawRevealName');
                    const p = participants.find(x => x.id === winnerId);
                    if (av && p) av.innerHTML = getAvatarSvg(p);
                    if (nm) nm.textContent = getName(winnerId);
                    if (reveal) reveal.classList.remove('hidden');
                    SoundManager.play('reveal');
                    triggerHaptic([20, 30, 24]);
                    setTimeout(() => {
                        if (reveal) reveal.classList.add('hidden');
                        finishRound(winnerId);
                    }, 1150);
                    return;
                }
            }
        }

        drawClawFrame(canvas, dpr);
        clawState.rafId = requestAnimationFrame(loop);
    }
    clawState.rafId = requestAnimationFrame(loop);
}

window.addEventListener('keydown', e => {
    if (stage === 2 && currentMode === 'claw' && clawState.phase === 'aim') {
        if (e.key === 'ArrowLeft') setClawMove(-1);
        else if (e.key === 'ArrowRight') setClawMove(1);
        else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); triggerClawDrop(); }
    }
});
window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') setClawMove(0);
});

// ======================== 模式 7：庭院幸運撈魚池 ========================
function getFishBedCache(w, h, dpr) {
    const key = `${w}x${h}@${dpr}`;
    if (fishState.bedCache.key === key && fishState.bedCache.canvas) return fishState.bedCache.canvas;
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const c = off.getContext('2d');

    const bg = c.createRadialGradient(w * 0.45, h * 0.42, 18 * dpr, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    bg.addColorStop(0, '#22B8CF');
    bg.addColorStop(0.55, '#0C7FA1');
    bg.addColorStop(1, '#06455E');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    const stoneColors = ['rgba(15,41,58,0.38)', 'rgba(148,163,184,0.22)', 'rgba(103,232,249,0.12)', 'rgba(30,64,79,0.36)', 'rgba(203,213,225,0.16)'];
    for (let i = 0; i < 65; i++) {
        const sx = Math.random() * w;
        const sy = Math.random() * h;
        const rx = (5 + Math.random() * 14) * dpr;
        const ry = rx * (0.58 + Math.random() * 0.34);
        c.save();
        c.translate(sx, sy);
        c.rotate(Math.random() * Math.PI);
        c.fillStyle = stoneColors[i % stoneColors.length];
        c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fill();
        c.restore();
    }

    const vig = c.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2,22,34,0.48)');
    c.fillStyle = vig;
    c.fillRect(0, 0, w, h);

    fishState.bedCache = { key, canvas: off };
    return off;
}

function initFishView() {
    if (fishState.rafId) {
        cancelAnimationFrame(fishState.rafId);
        fishState.rafId = null;
    }
    const canvas = document.getElementById('fishCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.min((canvas.parentElement ? canvas.parentElement.clientWidth : 320) || 320, 340);
    const h = Math.max(260, Math.min(305, Math.floor(window.innerHeight * 0.41)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    const reveal = document.getElementById('fishRevealBox');
    if (reveal) reveal.classList.add('hidden');
    const status = document.getElementById('fishStatusText');
    if (status) status.textContent = '點擊下方「開始捕魚」';

    fishState.fishes = availableGifts.map((id, idx) => {
        const heading = Math.random() * Math.PI * 2;
        const speed = 0.13 + Math.random() * 0.08;
        return {
            id,
            x: 0.18 + Math.random() * 0.64,
            y: 0.18 + Math.random() * 0.64,
            heading,
            targetTurn: 0,
            speed,
            baseSpeed: speed,
            size: 0.92 + Math.random() * 0.24,
            palette: KOI_PALETTES[idx % KOI_PALETTES.length],
            phase: Math.random() * Math.PI * 2,
            caught: false
        };
    });
    fishState.ripples = [];
    fishState.splashes = [];
    fishState.bubbles = Array.from({ length: 12 }, () => ({
        x: Math.random(), y: Math.random(), r: 1.5 + Math.random() * 2.5, sp: 0.03 + Math.random() * 0.04, ph: Math.random() * 6
    }));
    fishState.hoverPt = null;
    fishState.net = null;
    fishState.active = false;
    drawFishFrame(canvas, dpr);
}

function drawLotusPad(ctx, x, y, r, angle, hasFlower, now, dpr) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.sin(now * 0.7 + x) * 0.05);

    ctx.save();
    ctx.translate(4 * dpr, 5 * dpr);
    ctx.fillStyle = 'rgba(0,22,36,0.34)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, 0.22, Math.PI * 2 - 0.22); ctx.closePath(); ctx.fill();
    ctx.restore();

    const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#4ADE80');
    g.addColorStop(0.6, '#15803D');
    g.addColorStop(1, '#14532D');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, 0.22, Math.PI * 2 - 0.22); ctx.closePath(); ctx.fill();

    ctx.strokeStyle = 'rgba(220,252,231,0.32)';
    ctx.lineWidth = 1 * dpr;
    for (let i = 0; i < 6; i++) {
        const a = 0.5 + i * 0.9;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); ctx.stroke();
    }

    if (hasFlower) {
        for (let p = 0; p < 8; p++) {
            ctx.save();
            ctx.rotate((p / 8) * Math.PI * 2);
            ctx.fillStyle = p % 2 === 0 ? '#FDA4AF' : '#FFF1F2';
            ctx.beginPath(); ctx.ellipse(r * 0.28, 0, r * 0.26, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
        ctx.fillStyle = '#FACC15';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
}

function drawKoiFish(ctx, f, fx, fy, dpr, now, liftScale = 1) {
    const s = f.size * liftScale;
    const wag = Math.sin(now * 9.5 * (f.speed / f.baseSpeed) + f.phase);
    const pal = f.palette;

    ctx.save();
    const shOff = (7 + (liftScale - 1) * 26) * dpr;
    ctx.translate(fx + shOff * 0.8, fy + shOff);
    ctx.rotate(f.heading);
    ctx.scale(s, s);
    ctx.fillStyle = `rgba(2, 24, 38, ${Math.max(0.14, 0.34 - (liftScale - 1) * 0.22)})`;
    ctx.beginPath(); ctx.ellipse(0, 0, 17 * dpr, 7 * dpr, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-13 * dpr, 0); ctx.lineTo(-27 * dpr, (-9 + wag * 5) * dpr); ctx.lineTo(-27 * dpr, (9 + wag * 5) * dpr); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(f.heading);
    ctx.scale(s, s);

    [-1, 1].forEach(side => {
        ctx.save();
        ctx.translate(4 * dpr, side * 6 * dpr);
        ctx.rotate(side * (0.55 + wag * 0.18));
        ctx.fillStyle = pal.fin;
        ctx.beginPath(); ctx.ellipse(-4 * dpr, side * 4 * dpr, 7.5 * dpr, 3.6 * dpr, side * 0.25, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    });

    ctx.fillStyle = pal.fin;
    ctx.beginPath();
    ctx.moveTo(-12 * dpr, 0);
    ctx.quadraticCurveTo(-20 * dpr, (-5 + wag * 4) * dpr, -29 * dpr, (-11 + wag * 6) * dpr);
    ctx.quadraticCurveTo(-23 * dpr, wag * 4 * dpr, -29 * dpr, (11 + wag * 6) * dpr);
    ctx.quadraticCurveTo(-20 * dpr, (5 + wag * 4) * dpr, -12 * dpr, 0);
    ctx.fill();

    ctx.fillStyle = pal.body;
    ctx.beginPath();
    ctx.moveTo(16 * dpr, 0);
    ctx.bezierCurveTo(13 * dpr, -8.5 * dpr, -4 * dpr, -7.8 * dpr, -15 * dpr, wag * 2.2 * dpr);
    ctx.bezierCurveTo(-4 * dpr, 7.8 * dpr, 13 * dpr, 8.5 * dpr, 16 * dpr, 0);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = pal.patch;
    ctx.beginPath(); ctx.ellipse(4 * dpr, -2.5 * dpr, 7 * dpr, 4.8 * dpr, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-7 * dpr, 2 * dpr, 5.2 * dpr, 4 * dpr, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.6 * dpr;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10 * dpr, 0);
    ctx.quadraticCurveTo(-2 * dpr, wag * 1.4 * dpr, -11 * dpr, wag * 2 * dpr);
    ctx.stroke();

    [-1, 1].forEach(side => {
        ctx.fillStyle = '#0F172A';
        ctx.beginPath(); ctx.arc(10.5 * dpr, side * 4.2 * dpr, 1.8 * dpr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(11 * dpr, side * 4.0 * dpr, 0.7 * dpr, 0, Math.PI * 2); ctx.fill();
    });

    ctx.restore();
}

function drawFishFrame(canvas, dpr) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const now = performance.now() / 1000;

    ctx.drawImage(getFishBedCache(w, h, dpr), 0, 0);

    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
    ctx.lineWidth = 2.2 * dpr;
    for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const baseY = h * (0.2 + i * 0.22);
        for (let x = 0; x <= w; x += 24 * dpr) {
            const y = baseY + Math.sin(x * 0.015 + now * 1.2 + i * 1.8) * 14 * dpr + Math.cos(now * 0.8 + i) * 6 * dpr;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    ctx.restore();

    fishState.bubbles.forEach(b => {
        const bx = (b.x + Math.sin(now * 1.5 + b.ph) * 0.015) * w;
        const by = b.y * h;
        ctx.beginPath(); ctx.arc(bx, by, b.r * dpr, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(224,242,254,0.45)'; ctx.lineWidth = 1 * dpr; ctx.stroke();
    });

    fishState.ripples.forEach(rp => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.life * 0.65);
        ctx.strokeStyle = rp.foam ? '#FFFFFF' : 'rgba(224,242,254,0.85)';
        ctx.lineWidth = (rp.foam ? 2.4 : 1.5) * dpr;
        ctx.beginPath(); ctx.arc(rp.x * w, rp.y * h, rp.r * dpr, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    });

    fishState.fishes.forEach(f => {
        if (f.caught) return;
        drawKoiFish(ctx, f, f.x * w, f.y * h, dpr, now, 1);
    });

    drawLotusPad(ctx, w * 0.08, h * 0.14, 25 * dpr, 0.4, true, now, dpr);
    drawLotusPad(ctx, w * 0.92, h * 0.86, 28 * dpr, -2.4, false, now, dpr);
    drawLotusPad(ctx, w * 0.88, h * 0.10, 18 * dpr, 1.9, false, now, dpr);

    if (fishState.active && fishState.hoverPt && !fishState.net) {
        ctx.save();
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath(); ctx.arc(fishState.hoverPt.x * w, fishState.hoverPt.y * h, 26 * dpr, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    }

    if (fishState.net) {
        const { x, y, progress, caughtFish } = fishState.net;
        const nx = x * w, ny = y * h;
        const lift = progress > 0.45 ? (progress - 0.45) / 0.55 : 0;
        const r = (28 + Math.sin(progress * Math.PI) * 10 + lift * 8) * dpr;

        ctx.save();
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 7 * dpr; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(nx + r * 0.68, ny + r * 0.72); ctx.lineTo(nx + r * 2.5, ny + r * 2.5); ctx.stroke();

        const handleG = ctx.createLinearGradient(nx + r * 0.7, ny + r * 0.7, nx + r * 2.2, ny + r * 2.2);
        handleG.addColorStop(0, '#FDE68A'); handleG.addColorStop(0.5, '#D97706'); handleG.addColorStop(1, '#78350F');
        ctx.strokeStyle = handleG;
        ctx.lineWidth = 5.5 * dpr;
        ctx.beginPath(); ctx.moveTo(nx + r * 0.68, ny + r * 0.68); ctx.lineTo(nx + r * 2.5, ny + r * 2.45); ctx.stroke();

        ctx.fillStyle = `rgba(255,255,255,${0.28 + lift * 0.14})`;
        ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,0.48)';
        ctx.lineWidth = 1 * dpr;
        const step = r * 0.36;
        for (let k = -r; k <= r; k += step) {
            ctx.beginPath(); ctx.moveTo(nx + k, ny - r); ctx.lineTo(nx + k, ny + r); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(nx - r, ny + k); ctx.lineTo(nx + r, ny + k); ctx.stroke();
        }
        ctx.restore();

        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3.8 * dpr;
        ctx.beginPath(); ctx.arc(nx, ny, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 1.2 * dpr;
        ctx.stroke();

        if (caughtFish && progress > 0.3) {
            drawKoiFish(ctx, caughtFish, nx, ny, dpr, now, 1 + lift * 0.38);
        }
        ctx.restore();
    }

    fishState.splashes.forEach(sp => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath(); ctx.arc(sp.x * w, sp.y * h, sp.r * dpr, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    });
}

function startFishGame(winnerId) {
    initFishView();
    const canvas = document.getElementById('fishCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fishState.active = true;
    fishState.winnerId = winnerId;
    fishState.lastTime = performance.now();
    const status = document.getElementById('fishStatusText');
    if (status) status.textContent = '點擊池面任意位置下網！';

    function onPoolMove(e) {
        if (!fishState.active) return;
        const rect = canvas.getBoundingClientRect();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        fishState.hoverPt = {
            x: Math.max(0.08, Math.min(0.92, (cx - rect.left) / rect.width)),
            y: Math.max(0.08, Math.min(0.92, (cy - rect.top) / rect.height))
        };
    }

    function onPoolClick(e) {
        if (!fishState.active || fishState.net) return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const tx = Math.max(0.10, Math.min(0.90, (clientX - rect.left) / rect.width));
        const ty = Math.max(0.10, Math.min(0.90, (clientY - rect.top) / rect.height));

        let closest = fishState.fishes[0];
        let minDist = Infinity;
        fishState.fishes.forEach(f => {
            const d = Math.hypot(f.x - tx, f.y - ty);
            if (d < minDist) { minDist = d; closest = f; }
        });

        const eligible = getEligibleTargets();
        const finalId = (closest && eligible.includes(closest.id)) ? closest.id : winnerId;
        const caughtFish = fishState.fishes.find(f => f.id === finalId) || closest;
        if (caughtFish) caughtFish.caught = true;

        fishState.fishes.forEach(f => {
            if (f === caughtFish) return;
            const a = Math.atan2(f.y - ty, f.x - tx);
            f.heading = a;
            f.speed = f.baseSpeed * 2.1;
        });

        fishState.ripples.push({ x: tx, y: ty, r: 8, maxR: 72, life: 1, foam: true });
        fishState.ripples.push({ x: tx, y: ty, r: 4, maxR: 48, life: 0.9, foam: false });
        for (let i = 0; i < 14; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 0.14 + Math.random() * 0.25;
            fishState.splashes.push({ x: tx, y: ty, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 1.8 + Math.random() * 2.6, life: 1 });
        }

        fishState.net = { x: tx, y: ty, progress: 0, caughtFish };
        fishState.active = false;
        fishState.hoverPt = null;
        canvas.removeEventListener('mousedown', onPoolClick);
        canvas.removeEventListener('touchstart', onPoolClick);
        canvas.removeEventListener('mousemove', onPoolMove);
        if (status) status.textContent = '收網撈起中...';
        SoundManager.play('fish_splash', { pan: (tx - 0.5) * 1.2 });
        triggerHaptic(24);

        const netStart = performance.now();
        function animateNet(now) {
            const p = Math.min(1, (now - netStart) / 760);
            if (!fishState.net) return;
            fishState.net.progress = p;
            if (p >= 1) {
                fishState.fishes = fishState.fishes.filter(f => f !== caughtFish);
                if (fishState.rafId) {
                    cancelAnimationFrame(fishState.rafId);
                    fishState.rafId = null;
                }
                drawFishFrame(canvas, dpr);
                const reveal = document.getElementById('fishRevealBox');
                const av = document.getElementById('fishRevealAvatar');
                const nm = document.getElementById('fishRevealName');
                const person = participants.find(x => x.id === finalId);
                if (av && person) av.innerHTML = getAvatarSvg(person);
                if (nm) nm.textContent = getName(finalId);
                if (reveal) reveal.classList.remove('hidden');
                SoundManager.play('fish_catch', { pan: (tx - 0.5) * 0.8 });
                triggerHaptic([20, 26, 22]);
                setTimeout(() => {
                    if (reveal) reveal.classList.add('hidden');
                    finishRound(finalId);
                }, 1150);
                return;
            }
            requestAnimationFrame(animateNet);
        }
        requestAnimationFrame(animateNet);
    }

    canvas.addEventListener('mousemove', onPoolMove);
    canvas.addEventListener('mousedown', onPoolClick);
    canvas.addEventListener('touchstart', onPoolClick, { passive: false });

    function loop(now) {
        const dt = Math.min(0.04, (now - fishState.lastTime) / 1000);
        fishState.lastTime = now;

        fishState.fishes.forEach(f => {
            if (f.caught) return;
            f.speed += (f.baseSpeed - f.speed) * Math.min(1, dt * 1.4);
            if (Math.random() < dt * 0.9) f.targetTurn = (Math.random() - 0.5) * 1.6;
            f.heading += f.targetTurn * dt;

            const margin = 0.14;
            if (f.x < margin || f.x > 1 - margin || f.y < margin || f.y > 1 - margin) {
                const toCenter = Math.atan2(0.5 - f.y, 0.5 - f.x);
                let diff = ((toCenter - f.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
                f.heading += diff * Math.min(1, dt * 4.5);
            }

            f.x = Math.max(0.08, Math.min(0.92, f.x + Math.cos(f.heading) * f.speed * dt));
            f.y = Math.max(0.10, Math.min(0.90, f.y + Math.sin(f.heading) * f.speed * dt));

            if (Math.random() < dt * 0.55) {
                fishState.ripples.push({ x: f.x, y: f.y, r: 3, maxR: 22, life: 0.55, foam: false });
            }
        });

        fishState.bubbles.forEach(b => {
            b.y -= b.sp * dt;
            if (b.y < -0.05) { b.y = 1.05; b.x = Math.random(); }
        });
        fishState.ripples.forEach(rp => {
            rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 3.8);
            rp.life -= dt * 1.1;
        });
        fishState.ripples = fishState.ripples.filter(rp => rp.life > 0);
        fishState.splashes.forEach(sp => {
            sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vx *= 0.92; sp.vy *= 0.92; sp.life -= dt * 2.1;
        });
        fishState.splashes = fishState.splashes.filter(sp => sp.life > 0);

        drawFishFrame(canvas, dpr);
        fishState.rafId = requestAnimationFrame(loop);
    }
    fishState.rafId = requestAnimationFrame(loop);
}
