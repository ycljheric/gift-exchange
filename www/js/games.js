// ========================================================================
// 🎰 遊戲模式實作（第 1 部分：輪盤、飛鏢、地鼠、爬梯子）
// ========================================================================

// ======================== 輔助繪圖：動態大小計算 ========================
function getSquareCanvasSize(containerId, maxPx = 300) {
    const container = document.getElementById(containerId);
    const availW = container ? (container.clientWidth || maxPx) : maxPx;
    const vhCap = Math.max(225, Math.min(maxPx, Math.floor(appHeight() * 0.43)));
    return Math.max(210, Math.min(availW, vhCap));
}

// ======================== 模式 0：皇家俄羅斯輪盤 ========================
function resizeRouletteCanvas() {
    const canvas = document.getElementById('rouletteCanvas');
    if (!canvas) return;
    const size = getSquareCanvasSize('rouletteContainer', 300);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
}

function getRouletteBowlCache(w, h, dpr) {
    const key = `${w}x${h}@${dpr}`;
    if (rouletteCache.key === key && rouletteCache.canvas) return rouletteCache.canvas;

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const c = off.getContext('2d');
    const cx = w / 2, cy = h / 2;
    const outerR = Math.min(cx, cy) - 7 * dpr;
    const trackR = outerR - 32 * dpr;
    const wheelR = outerR - 62 * dpr;

    c.save();
    c.beginPath();
    c.arc(cx, cy + 4 * dpr, outerR + 1 * dpr, 0, Math.PI * 2);
    c.fillStyle = 'rgba(0,0,0,0.52)';
    c.filter = `blur(${5 * dpr}px)`;
    c.fill();
    c.restore();

    const woodGrad = c.createRadialGradient(cx - outerR * 0.3, cy - outerR * 0.3, outerR * 0.4, cx, cy, outerR);
    woodGrad.addColorStop(0, '#9C6639');
    woodGrad.addColorStop(0.42, '#6A3F21');
    woodGrad.addColorStop(0.78, '#412412');
    woodGrad.addColorStop(1, '#1E0E05');
    c.beginPath();
    c.arc(cx, cy, outerR, 0, Math.PI * 2);
    c.fillStyle = woodGrad;
    c.fill();

    c.save();
    c.beginPath();
    c.arc(cx, cy, outerR - 3 * dpr, 0, Math.PI * 2);
    c.arc(cx, cy, trackR + 20 * dpr, 0, Math.PI * 2, true);
    c.clip();
    for (let r = trackR + 21 * dpr; r < outerR; r += 2.6 * dpr) {
        c.beginPath();
        c.arc(cx + Math.sin(r) * 1.1 * dpr, cy, r, 0, Math.PI * 2);
        c.strokeStyle = Math.floor(r) % 2 === 0 ? 'rgba(255,220,175,0.06)' : 'rgba(20,10,2,0.16)';
        c.lineWidth = 1.2 * dpr;
        c.stroke();
    }
    c.restore();

    const goldRim = c.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
    goldRim.addColorStop(0, '#FEF9C3');
    goldRim.addColorStop(0.28, '#F59E0B');
    goldRim.addColorStop(0.55, '#92400E');
    goldRim.addColorStop(0.82, '#FDE047');
    goldRim.addColorStop(1, '#451A03');
    c.beginPath();
    c.arc(cx, cy, outerR, 0, Math.PI * 2);
    c.lineWidth = 3.6 * dpr;
    c.strokeStyle = goldRim;
    c.stroke();

    c.beginPath();
    c.arc(cx, cy, trackR + 21 * dpr, 0, Math.PI * 2);
    c.lineWidth = 1.8 * dpr;
    c.strokeStyle = 'rgba(254, 240, 138, 0.5)';
    c.stroke();

    const trackGrad = c.createRadialGradient(cx, cy, wheelR - 2 * dpr, cx, cy, trackR + 21 * dpr);
    trackGrad.addColorStop(0, '#092B19');
    trackGrad.addColorStop(0.28, '#14532D');
    trackGrad.addColorStop(0.75, '#0F4625');
    trackGrad.addColorStop(0.92, '#0A2E18');
    trackGrad.addColorStop(1, '#04140B');
    c.beginPath();
    c.arc(cx, cy, trackR + 20.5 * dpr, 0, Math.PI * 2);
    c.fillStyle = trackGrad;
    c.fill();

    c.beginPath();
    c.arc(cx, cy, trackR + 14 * dpr, Math.PI * 0.9, Math.PI * 1.75);
    c.strokeStyle = 'rgba(255,255,255,0.09)';
    c.lineWidth = 1.6 * dpr;
    c.stroke();

    c.beginPath();
    c.arc(cx, cy, wheelR + 4 * dpr, 0, Math.PI * 2);
    c.fillStyle = 'rgba(0,0,0,0.48)';
    c.fill();

    rouletteCache = { key, canvas: off };
    return off;
}

function drawRoulette() {
    const canvas = document.getElementById('rouletteCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h / 2;
    const outerR = Math.min(cx, cy) - 7 * dpr;
    const trackR = outerR - 32 * dpr;
    const wheelR = outerR - 62 * dpr;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(getRouletteBowlCache(w, h, dpr), 0, 0);

    const n = availableGifts.length;
    const winIdxHighlight = (rouletteWinnerPop && rouletteWinnerPop.id) ? availableGifts.indexOf(rouletteWinnerPop.id) : -1;

    if (n > 0) {
        const arc = (Math.PI * 2) / n;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rouletteRotation);

        for (let d = 0; d < 8; d++) {
            const da = (d / 8) * Math.PI * 2;
            const dx = Math.cos(da) * (trackR + 9 * dpr);
            const dy = Math.sin(da) * (trackR + 9 * dpr);
            ctx.save();
            ctx.translate(dx, dy);
            ctx.rotate(da + Math.PI / 4);
            ctx.fillStyle = 'rgba(0,0,0,0.48)';
            ctx.fillRect(-3.6 * dpr + 1.2 * dpr, -3.6 * dpr + 1.5 * dpr, 7.6 * dpr, 7.6 * dpr);
            const dmGrad = ctx.createLinearGradient(-4 * dpr, -4 * dpr, 4 * dpr, 4 * dpr);
            dmGrad.addColorStop(0, '#FEF9C3');
            dmGrad.addColorStop(0.5, '#F59E0B');
            dmGrad.addColorStop(1, '#78350F');
            ctx.fillStyle = dmGrad;
            ctx.fillRect(-4 * dpr, -4 * dpr, 8 * dpr, 8 * dpr);
            ctx.strokeStyle = 'rgba(255,255,255,0.6)';
            ctx.lineWidth = 0.8 * dpr;
            ctx.strokeRect(-4 * dpr, -4 * dpr, 8 * dpr, 8 * dpr);
            ctx.restore();
        }

        const discRim = ctx.createLinearGradient(-wheelR, -wheelR, wheelR, wheelR);
        discRim.addColorStop(0, '#FEF08A');
        discRim.addColorStop(0.5, '#B45309');
        discRim.addColorStop(1, '#FDE047');
        ctx.beginPath();
        ctx.arc(0, 0, wheelR + 3 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = discRim;
        ctx.fill();

        for (let i = 0; i < n; i++) {
            const startA = i * arc;
            const endA = startA + arc;
            const midA = startA + arc / 2;
            const baseColor = ROULETTE_COLORS[i % ROULETTE_COLORS.length];

            const sg = ctx.createRadialGradient(0, 0, wheelR * 0.16, 0, 0, wheelR);
            sg.addColorStop(0, '#111827');
            sg.addColorStop(0.28, baseColor);
            sg.addColorStop(0.92, baseColor);
            sg.addColorStop(1, '#0B0F19');

            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, wheelR, startA, endA);
            ctx.closePath();
            ctx.fillStyle = sg;
            ctx.fill();

            if (winIdxHighlight !== -1 && i !== winIdxHighlight) {
                ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.45, rouletteWinnerPop.scale * 0.45)})`;
                ctx.fill();
            }

            ctx.strokeStyle = winIdxHighlight === i ? '#FEF08A' : 'rgba(253, 230, 138, 0.72)';
            ctx.lineWidth = (winIdxHighlight === i ? 2.6 : 1.7) * dpr;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(Math.cos(startA) * (wheelR - 2.5 * dpr), Math.sin(startA) * (wheelR - 2.5 * dpr), 1.6 * dpr, 0, Math.PI * 2);
            ctx.fillStyle = '#FEF08A';
            ctx.fill();

            const img = getAvatarImage(availableGifts[i]);
            const avSize = Math.max(20 * dpr, Math.min(35 * dpr, wheelR * 0.44 * arc));
            const avX = Math.cos(midA) * (wheelR * 0.65);
            const avY = Math.sin(midA) * (wheelR * 0.65);
            if (img && img.complete) {
                ctx.save();
                ctx.translate(avX, avY);
                ctx.rotate(midA + Math.PI / 2);
                ctx.beginPath();
                ctx.arc(0, 0, avSize / 2 + 1.5 * dpr, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(0,0,0,0.35)';
                ctx.fill();
                ctx.beginPath();
                ctx.arc(0, 0, avSize / 2, 0, Math.PI * 2);
                ctx.clip();
                ctx.drawImage(img, -avSize / 2, -avSize / 2, avSize, avSize);
                ctx.restore();

                ctx.save();
                ctx.translate(avX, avY);
                ctx.beginPath();
                ctx.arc(0, 0, avSize / 2, 0, Math.PI * 2);
                ctx.strokeStyle = winIdxHighlight === i ? '#FEF08A' : 'rgba(255,255,255,0.92)';
                ctx.lineWidth = 2 * dpr;
                ctx.stroke();
                ctx.restore();
            }
        }

        ctx.beginPath();
        ctx.arc(0, 0, wheelR * 0.36, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 1.6 * dpr;
        ctx.stroke();

        const hubR = wheelR * 0.23;
        ctx.beginPath();
        ctx.arc(0, 3 * dpr, hubR + 2 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fill();
        const hubGrad = ctx.createRadialGradient(-hubR * 0.3, -hubR * 0.3, 1 * dpr, 0, 0, hubR);
        hubGrad.addColorStop(0, '#FEF9C3');
        hubGrad.addColorStop(0.55, '#D97706');
        hubGrad.addColorStop(1, '#78350F');
        ctx.beginPath();
        ctx.arc(0, 0, hubR, 0, Math.PI * 2);
        ctx.fillStyle = hubGrad;
        ctx.fill();
        ctx.strokeStyle = '#FEF3C7';
        ctx.lineWidth = 1.8 * dpr;
        ctx.stroke();

        for (let s = 0; s < 4; s++) {
            const sa = s * (Math.PI / 2);
            const armLen = hubR * 1.48;
            ctx.save();
            ctx.rotate(sa);
            ctx.strokeStyle = '#FDE68A';
            ctx.lineWidth = 3.2 * dpr;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(hubR * 0.25, 0);
            ctx.lineTo(armLen, 0);
            ctx.stroke();
            const knobG = ctx.createRadialGradient(armLen - 1 * dpr, -1 * dpr, 0.5 * dpr, armLen, 0, 4.4 * dpr);
            knobG.addColorStop(0, '#FFFFFF');
            knobG.addColorStop(0.5, '#F59E0B');
            knobG.addColorStop(1, '#78350F');
            ctx.beginPath();
            ctx.arc(armLen, 0, 4.4 * dpr, 0, Math.PI * 2);
            ctx.fillStyle = knobG;
            ctx.fill();
            ctx.restore();
        }

        const gemGrad = ctx.createRadialGradient(-2 * dpr, -2 * dpr, 0.5 * dpr, 0, 0, hubR * 0.36);
        gemGrad.addColorStop(0, '#FECACA');
        gemGrad.addColorStop(0.45, '#DC2626');
        gemGrad.addColorStop(1, '#450A0A');
        ctx.beginPath();
        ctx.arc(0, 0, hubR * 0.36, 0, Math.PI * 2);
        ctx.fillStyle = gemGrad;
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.2 * dpr;
        ctx.stroke();

        ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, wheelR, Math.PI * 1.08, Math.PI * 1.82);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 6 * dpr;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    if (rouletteShowBall && rouletteTrail.length > 1) {
        rouletteTrail.forEach((pt, idx) => {
            const alpha = ((idx + 1) / rouletteTrail.length) * 0.28;
            const rGhost = (3.5 + (idx / rouletteTrail.length) * 3.5) * dpr;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, rGhost, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 252, 235, ${alpha})`;
            ctx.fill();
        });
    }

    if (rouletteShowBall) {
        const ballR = outerR * rouletteBallRadiusRatio;
        const bx = cx + Math.cos(rouletteBallAngle) * ballR;
        const by = cy + Math.sin(rouletteBallAngle) * ballR;
        const heightFactor = Math.max(0, Math.min(1, (rouletteBallRadiusRatio - 0.43) / (0.84 - 0.43)));
        const rBall = (7.0 + heightFactor * 1.1) * dpr;
        const shOff = (1.6 + heightFactor * 3.8) * dpr;

        ctx.save();
        ctx.beginPath();
        ctx.arc(bx + shOff * 0.7, by + shOff, rBall * (0.95 + heightFactor * 0.12), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,0,0,${0.48 - heightFactor * 0.12})`;
        ctx.fill();

        const ballGrad = ctx.createRadialGradient(bx - 2.6 * dpr, by - 2.8 * dpr, 0.8 * dpr, bx, by, rBall);
        ballGrad.addColorStop(0, '#FFFFFF');
        ballGrad.addColorStop(0.55, '#F9FAFB');
        ballGrad.addColorStop(0.85, '#CBD5E1');
        ballGrad.addColorStop(1, '#64748B');
        ctx.beginPath();
        ctx.arc(bx, by, rBall, 0, Math.PI * 2);
        ctx.fillStyle = ballGrad;
        ctx.fill();
        ctx.restore();
    }

    if (rouletteWinnerPop && rouletteWinnerPop.id && winIdxHighlight !== -1 && n > 0) {
        const arc = (Math.PI * 2) / n;
        const midA = rouletteRotation + winIdxHighlight * arc + arc / 2;
        const popX = cx + Math.cos(midA) * (wheelR * 0.65);
        const popY = cy + Math.sin(midA) * (wheelR * 0.65);
        const baseAvSize = Math.max(20 * dpr, Math.min(35 * dpr, wheelR * 0.44 * arc));
        const avSize = baseAvSize * (1 + rouletteWinnerPop.scale);
        const img = getAvatarImage(rouletteWinnerPop.id);
        const alpha = Math.min(1, rouletteWinnerPop.scale * 1.4);

        ctx.save();
        ctx.globalAlpha = alpha;

        const glow = ctx.createRadialGradient(popX, popY, avSize * 0.35, popX, popY, avSize * 0.92);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
        glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(popX, popY, avSize * 0.92, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(popX, popY + 5 * dpr, avSize / 2 + 3 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.filter = `blur(${5 * dpr}px)`;
        ctx.fill();
        ctx.restore();

        if (img && img.complete) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(popX, popY, avSize / 2, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(img, popX - avSize / 2, popY - avSize / 2, avSize, avSize);
            ctx.restore();
        }

        ctx.beginPath();
        ctx.arc(popX, popY, avSize / 2, 0, Math.PI * 2);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3.5 * dpr;
        ctx.shadowColor = 'rgba(245, 158, 11, 0.95)';
        ctx.shadowBlur = 14 * dpr;
        ctx.stroke();

        ctx.restore();
    }
}

function startRouletteSpin(winnerId) {
    rouletteWinnerPop = null;
    rouletteShowBall = true;
    rouletteTrail = [];
    const status = document.getElementById('rouletteStatusText');
    if (status) status.textContent = '高速滾球中...';

    const canvas = document.getElementById('rouletteCanvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const n = availableGifts.length;
    const winnerIdx = availableGifts.indexOf(winnerId);
    const arc = (Math.PI * 2) / n;
    const duration = gameDurationSec * 1000;
    const startTime = performance.now();

    const wheelStartRot = rouletteRotation;
    const wheelTravel = (1.5 + Math.random() * 0.5) * Math.PI * 2;

    // 階段時間點：外圈滾動 → (dropAt) 彈跳 → (settleAt) 入格後隨轉盤轉動
    const settleMs = Math.min(1600, duration * 0.18);
    const hopMs = Math.max(1200, Math.min(2400, duration * 0.22));
    const settleAt = 1 - settleMs / duration;
    const dropAt = settleAt - hopMs / duration;
    const spiralAt = dropAt * 0.62;

    // 每次彈跳跨越的格數（人數多、格子窄時一次跳多格）
    const step = Math.max(1, Math.round(0.45 / arc));
    const hops = n > 3 ? [2 * step, step, step] : [1, 1];
    const hopShare = n > 3 ? [0.45, 0.33, 0.22] : [0.6, 0.4];
    const hopLift = n > 3 ? [1, 0.75, 0.6] : [1, 0.7];

    // 以下角度皆為「相對轉盤」的角度，落點一定是扇區內部；
    // 轉盤角度遞增、小球遞減（與真實輪盤一樣反向滾動）
    const finalLocal = winnerIdx * arc + arc / 2 + (Math.random() - 0.5) * arc * 0.24;
    const hopTotal = hops.reduce((a, b) => a + b, 0) * arc;
    const startLocal = rouletteBallAngle - wheelStartRot;
    const twoPi = Math.PI * 2;
    const dropLocalRaw = finalLocal + hopTotal;
    const rollTravel = (4 + Math.floor(Math.random() * 2)) * twoPi
        + (((startLocal - dropLocalRaw) % twoPi) + twoPi) % twoPi;
    // 外圈滾動結束時保留速度，銜接第一次彈跳
    const firstHopSpeed = (hops[0] * arc) / (hopShare[0] * hopMs);
    // 脫離外圈前仍須快於轉盤，看起來才是反向滾動
    const wheelSpeedAtDrop = 2 * wheelTravel * (1 - dropAt) / duration;
    const endSpeed = Math.max(firstHopSpeed, wheelSpeedAtDrop * 1.8);
    const endSlope = Math.min(1.5, endSpeed * dropAt * duration / rollTravel);
    const startSlope = 2.6;

    let lastTick = 0;
    let dropSoundPlayed = false;
    let landedHops = 0;

    function frame(now) {
        const t = Math.min(1, (now - startTime) / duration);
        rouletteRotation = wheelStartRot + wheelTravel * (1 - Math.pow(1 - t, 2));

        // wheelR 相對 outerR 的比例，小球半徑小於此值代表已進入盤面
        const outerPx = canvas ? Math.min(canvas.width, canvas.height) / 2 - 7 * dpr : 143 * dpr;
        const rimRatio = (outerPx - 62 * dpr) / outerPx;
        const edgeRatio = rimRatio + 0.07;
        const restRatio = rimRatio * 0.76;

        let local;
        if (t < dropAt) {
            const u = t / dropAt;
            const u2 = u * u, u3 = u2 * u;
            const e = (u3 - 2 * u2 + u) * startSlope + (-2 * u3 + 3 * u2) + (u3 - u2) * endSlope;
            local = startLocal - rollTravel * e;
            const st = Math.max(0, (t - spiralAt) / (dropAt - spiralAt));
            rouletteBallRadiusRatio = 0.84 - (0.84 - edgeRatio) * st * st;
        } else if (t < settleAt) {
            if (!dropSoundPlayed) {
                dropSoundPlayed = true;
                SoundManager.play('roulette_drop', { pan: Math.cos(rouletteBallAngle) * 0.65 });
                triggerHaptic([14, 24, 14]);
                if (status) status.textContent = '落格彈跳！';
            }
            let p = (t - dropAt) / (settleAt - dropAt);
            let i = 0;
            let from = finalLocal + hopTotal;
            while (i < hops.length - 1 && p > hopShare[i]) {
                p -= hopShare[i];
                from -= hops[i] * arc;
                i++;
            }
            if (i > landedHops) {
                landedHops = i;
                SoundManager.play('roulette_tick', { speed: 0.3, pan: Math.cos(rouletteBallAngle) * 0.7 });
                triggerHaptic(10);
            }
            const u = Math.min(1, p / hopShare[i]);
            local = from - hops[i] * arc * u;
            // 彈起時越過分隔條，落下時位於扇區中央
            const base = i === 0 ? edgeRatio + (restRatio - edgeRatio) * u : restRatio;
            const peak = (rimRatio + 0.03 - restRatio) * hopLift[i] * (i === 0 ? 0.5 : 1);
            rouletteBallRadiusRatio = base + Math.sin(Math.PI * u) * peak;
        } else {
            // 已入格：只在格內輕微晃動，並跟著轉盤一起轉
            const u = (t - settleAt) / (1 - settleAt);
            const wobble = Math.sin(u * Math.PI * 4) * Math.pow(1 - u, 3);
            local = finalLocal + wobble * Math.min(0.06, arc * 0.12);
            rouletteBallRadiusRatio = restRatio + Math.abs(wobble) * 0.025;
        }
        const ballAngle = rouletteRotation + local;
        rouletteBallAngle = ballAngle;

        if (canvas && t < dropAt) {
            const cw = canvas.width / 2, ch = canvas.height / 2;
            const or = Math.min(cw, ch) - 7 * dpr;
            const br = or * rouletteBallRadiusRatio;
            rouletteTrail.push({ x: cw + Math.cos(ballAngle) * br, y: ch + Math.sin(ballAngle) * br });
            const maxTrail = Math.max(2, Math.round((1 - t) * 9));
            while (rouletteTrail.length > maxTrail) rouletteTrail.shift();
        } else {
            rouletteTrail = [];
        }

        const tickInterval = 60 + t * 210;
        if (now - lastTick > tickInterval && t < dropAt) {
            SoundManager.play('roulette_tick', { speed: 1 - t, pan: Math.cos(ballAngle) * 0.7 });
            lastTick = now;
        }

        drawRoulette();

        if (t < 1) {
            activeRafIds.roulette = requestAnimationFrame(frame);
        } else {
            rouletteTrail = [];
            if (status) status.textContent = `停在 ${getName(winnerId)}！`;
            triggerHaptic(32);
            const popStart = performance.now();
            const popDur = 390;
            rouletteWinnerPop = { id: winnerId, scale: 0 };
            function popFrame(pNow) {
                const pt = Math.min(1, (pNow - popStart) / popDur);
                const c1 = 1.70158, c3 = c1 + 1;
                rouletteWinnerPop.scale = 1 + c3 * Math.pow(pt - 1, 3) + c1 * Math.pow(pt - 1, 2);
                drawRoulette();
                if (pt < 1) {
                    activeRafIds.roulette = requestAnimationFrame(popFrame);
                } else {
                    activeRafIds.roulette = null;
                    setTimeout(() => {
                        rouletteWinnerPop = null;
                        finishRound(winnerId);
                    }, 920);
                }
            }
            activeRafIds.roulette = requestAnimationFrame(popFrame);
        }
    }
    activeRafIds.roulette = requestAnimationFrame(frame);
}

// ======================== 模式 1：射飛鏢轉盤 ========================
function resizeWheelCanvas() {
    const canvas = document.getElementById('wheelCanvas');
    if (!canvas) return;
    const size = getSquareCanvasSize('wheelContainer', 300);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
}

function drawWheel() {
    const canvas = document.getElementById('wheelCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h / 2;
    const outerR = Math.min(cx, cy) - 7 * dpr;
    const wheelR = outerR - 20 * dpr;

    ctx.clearRect(0, 0, w, h);

    const rimGrad = ctx.createRadialGradient(cx, cy, wheelR, cx, cy, outerR);
    rimGrad.addColorStop(0, '#1C1917');
    rimGrad.addColorStop(0.55, '#442A18');
    rimGrad.addColorStop(1, '#78350F');
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.lineWidth = 2.5 * dpr;
    ctx.strokeStyle = '#F59E0B';
    ctx.stroke();

    const n = availableGifts.length;
    const winIdxHighlight = (wheelWinnerPop && wheelWinnerPop.id) ? availableGifts.indexOf(wheelWinnerPop.id) : -1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(currentRotation);

    if (n > 0) {
        const arc = (Math.PI * 2) / n;
        for (let i = 0; i < n; i++) {
            const startA = i * arc;
            const endA = startA + arc;
            const midA = startA + arc / 2;
            const baseColor = WHEEL_COLORS[i % WHEEL_COLORS.length];

            const sg = ctx.createRadialGradient(0, 0, wheelR * 0.14, 0, 0, wheelR);
            sg.addColorStop(0, baseColor);
            sg.addColorStop(0.75, baseColor);
            sg.addColorStop(1, 'rgba(0,0,0,0.4)');

            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, wheelR, startA, endA);
            ctx.closePath();
            ctx.fillStyle = baseColor;
            ctx.fill();
            ctx.fillStyle = sg;
            ctx.globalAlpha = 0.25;
            ctx.fill();
            ctx.globalAlpha = 1;

            if (winIdxHighlight !== -1 && i !== winIdxHighlight) {
                ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.45, wheelWinnerPop.scale * 0.45)})`;
                ctx.fill();
            }

            ctx.strokeStyle = winIdxHighlight === i ? '#FEF08A' : 'rgba(255,255,255,0.78)';
            ctx.lineWidth = (winIdxHighlight === i ? 3 : 2) * dpr;
            ctx.stroke();

            const img = getAvatarImage(availableGifts[i]);
            const sectorArcLen = wheelR * 0.62 * arc;
            const avSize = Math.max(24 * dpr, Math.min(64 * dpr, sectorArcLen * 0.56));
            const avX = Math.cos(midA) * (wheelR * 0.62);
            const avY = Math.sin(midA) * (wheelR * 0.62);
            if (img && img.complete) {
                ctx.save();
                ctx.translate(avX, avY);
                ctx.rotate(midA + Math.PI / 2);
                ctx.beginPath();
                ctx.arc(0, 0, avSize / 2, 0, Math.PI * 2);
                ctx.clip();
                ctx.drawImage(img, -avSize / 2, -avSize / 2, avSize, avSize);
                ctx.restore();

                ctx.save();
                ctx.translate(avX, avY);
                ctx.beginPath();
                ctx.arc(0, 0, avSize / 2, 0, Math.PI * 2);
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2.2 * dpr;
                ctx.stroke();
                ctx.restore();
            }
        }

        [0.42, 0.88].forEach(rr => {
            ctx.beginPath();
            ctx.arc(0, 0, wheelR * rr, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1.4 * dpr;
            ctx.stroke();
        });
    }
    ctx.restore();

    if (currentWheelSpeed > 18) {
        const blurAlpha = Math.min(0.22, (currentWheelSpeed - 18) / 140);
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, wheelR * 0.62, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,255,255,${blurAlpha})`;
        ctx.lineWidth = wheelR * 0.42;
        ctx.stroke();
        ctx.restore();
    }

    const bulbCount = 16;
    for (let b = 0; b < bulbCount; b++) {
        const ba = (b / bulbCount) * Math.PI * 2;
        const bx = cx + Math.cos(ba) * (outerR - 9 * dpr);
        const by = cy + Math.sin(ba) * (outerR - 9 * dpr);
        const lit = (b + bulbPhase) % 2 === 0;
        ctx.save();
        if (lit) {
            ctx.shadowColor = '#FACC15';
            ctx.shadowBlur = 10 * dpr;
        }
        ctx.beginPath();
        ctx.arc(bx, by, 4.2 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = lit ? '#FEF9C3' : '#5C3A21';
        ctx.fill();
        ctx.restore();
    }

    if (wheelParticles.length > 0) {
        wheelParticles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * dpr, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }

    if (dartState) {
        const drawRealisticDart = (scale, wobble) => {
            ctx.save();
            ctx.scale(scale, scale);
            if (wobble) ctx.rotate(wobble);

            ctx.fillStyle = '#E5E7EB';
            ctx.beginPath();
            ctx.moveTo(0, -10 * dpr);
            ctx.lineTo(-2.2 * dpr, 0);
            ctx.lineTo(2.2 * dpr, 0);
            ctx.closePath();
            ctx.fill();

            const barrelGrad = ctx.createLinearGradient(-4 * dpr, 0, 4 * dpr, 0);
            barrelGrad.addColorStop(0, '#4B5563');
            barrelGrad.addColorStop(0.35, '#F3F4F6');
            barrelGrad.addColorStop(0.7, '#9CA3AF');
            barrelGrad.addColorStop(1, '#1F2937');
            ctx.fillStyle = barrelGrad;
            ctx.beginPath();
            ctx.roundRect(-3.8 * dpr, -2 * dpr, 7.6 * dpr, 15 * dpr, 2.5 * dpr);
            ctx.fill();

            ctx.strokeStyle = 'rgba(0,0,0,0.45)';
            ctx.lineWidth = 1 * dpr;
            for (let k = 2; k <= 10; k += 2.6) {
                ctx.beginPath();
                ctx.moveTo(-3.6 * dpr, k * dpr);
                ctx.lineTo(3.6 * dpr, k * dpr);
                ctx.stroke();
            }

            ctx.fillStyle = '#1F2937';
            ctx.fillRect(-1.6 * dpr, 13 * dpr, 3.2 * dpr, 11 * dpr);

            const flightGrad = ctx.createLinearGradient(-10 * dpr, 20 * dpr, 10 * dpr, 34 * dpr);
            flightGrad.addColorStop(0, '#FCA5A5');
            flightGrad.addColorStop(0.5, '#DC2626');
            flightGrad.addColorStop(1, '#7F1D1D');
            ctx.fillStyle = flightGrad;
            ctx.beginPath();
            ctx.moveTo(0, 19 * dpr);
            ctx.lineTo(-10 * dpr, 31 * dpr);
            ctx.lineTo(-2 * dpr, 28 * dpr);
            ctx.lineTo(0, 34 * dpr);
            ctx.lineTo(2 * dpr, 28 * dpr);
            ctx.lineTo(10 * dpr, 31 * dpr);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#FEE2E2';
            ctx.lineWidth = 0.8 * dpr;
            ctx.stroke();
            ctx.restore();
        };

        if (dartState.flying) {
            ctx.save();
            ctx.translate(dartState.x * dpr, dartState.y * dpr);
            drawRealisticDart(dartState.scale, 0);
            ctx.restore();
        } else {
            const angle = currentRotation + dartState.localAngle;
            const rDist = wheelR * dartState.radiusRatio;
            const wobble = dartState.wobble || 0;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(angle);
            ctx.translate(rDist, 0);
            ctx.rotate(Math.PI / 2);
            ctx.save();
            ctx.translate(3 * dpr, 4 * dpr);
            ctx.globalAlpha = 0.28;
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.ellipse(0, 12 * dpr, 4 * dpr, 15 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            drawRealisticDart(0.95, wobble);
            ctx.restore();
        }
    }

    if (wheelWinnerPop && wheelWinnerPop.id && winIdxHighlight !== -1 && n > 0) {
        const arc = (Math.PI * 2) / n;
        const midA = currentRotation + winIdxHighlight * arc + arc / 2;
        const popX = cx + Math.cos(midA) * (wheelR * 0.62);
        const popY = cy + Math.sin(midA) * (wheelR * 0.62);
        const sectorArcLen = wheelR * 0.62 * arc;
        const baseAvSize = Math.max(24 * dpr, Math.min(64 * dpr, sectorArcLen * 0.56));
        const avSize = baseAvSize * (1 + wheelWinnerPop.scale);
        const img = getAvatarImage(wheelWinnerPop.id);
        const alpha = Math.min(1, wheelWinnerPop.scale * 1.4);

        ctx.save();
        ctx.globalAlpha = alpha;

        const glow = ctx.createRadialGradient(popX, popY, avSize * 0.35, popX, popY, avSize * 0.9);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
        glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(popX, popY, avSize * 0.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(popX, popY + 5 * dpr, avSize / 2 + 3 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.filter = `blur(${5 * dpr}px)`;
        ctx.fill();
        ctx.restore();

        if (img && img.complete) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(popX, popY, avSize / 2, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(img, popX - avSize / 2, popY - avSize / 2, avSize, avSize);
            ctx.restore();
        }

        ctx.beginPath();
        ctx.arc(popX, popY, avSize / 2, 0, Math.PI * 2);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 3.5 * dpr;
        ctx.shadowColor = 'rgba(242, 183, 5, 0.95)';
        ctx.shadowBlur = 14 * dpr;
        ctx.stroke();

        const label = getName(wheelWinnerPop.id);
        const tagY = popY + avSize / 2 + 8 * dpr;
        ctx.shadowBlur = 0;
        ctx.font = `900 ${12 * dpr}px "Noto Sans TC", sans-serif`;
        const tw = ctx.measureText(label).width;
        const padX = 10 * dpr, padY = 3 * dpr;
        ctx.fillStyle = 'rgba(28, 25, 23, 0.9)';
        ctx.beginPath();
        ctx.roundRect(popX - tw / 2 - padX, tagY - padY, tw + padX * 2, 17 * dpr + padY, 8 * dpr);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(label, popX, tagY);
        ctx.restore();
    }
}

function spawnWheelBurst(x, y) {
    wheelParticles = Array.from({ length: 12 }, () => {
        const a = Math.random() * Math.PI * 2;
        const sp = 35 + Math.random() * 90;
        return {
            x, y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            r: 1.8 + Math.random() * 2.5,
            life: 1,
            color: Math.random() < 0.5 ? '#FEF08A' : '#FFFFFF'
        };
    });
}

function startWheelSpin(winnerId) {
    dartState = null;
    wheelWinnerPop = null;
    wheelParticles = [];
    currentWheelSpeed = 0;
    const canvas = document.getElementById('wheelCanvas');
    const hintBadge = document.getElementById('dartHintBadge');
    const duration = gameDurationSec * 1000;
    const halfDuration = duration * 0.5;
    const maxOmega = (1000 / 60) * Math.PI * 2;
    const accelTime = 2000;

    const startTime = performance.now();
    let prevTime = startTime;
    let phase = 'waiting';
    let dartThrowTime = 0;
    let decelStartTime = 0;
    let decelStartRot = 0;
    let decelTargetRot = 0;
    let decelDuration = 0;
    let lastBulb = 0;
    let lastTick = 0;
    let hitWinnerId = winnerId;

    if (hintBadge) {
        hintBadge.classList.remove('hidden');
        hintBadge.textContent = `點擊轉盤射出飛鏢！(${Math.ceil(halfDuration / 1000)}s)`;
    }

    function onWheelClick(e) {
        if (phase !== 'waiting') return;
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = clientX - cx;
        const dy = clientY - cy;
        const d = Math.min(rect.width * 0.42, Math.hypot(dx, dy));
        const hitScreenAngle = Math.atan2(dy, dx);
        const radiusRatio = Math.max(0.28, Math.min(0.78, d / (rect.width * 0.46)));

        phase = 'flying';
        dartThrowTime = performance.now();
        SoundManager.play('dart_throw', { pan: (dx / (rect.width / 2)) * 0.5 });
        if (hintBadge) hintBadge.classList.add('hidden');

        const startX = (rect.width / 2) + dx;
        const startY = (rect.height / 2) + dy + 88;
        const targetX = (rect.width / 2) + dx;
        const targetY = (rect.height / 2) + dy;

        dartState = {
            flying: true,
            startX, startY, targetX, targetY,
            x: startX, y: startY,
            scale: 1.4,
            hitScreenAngle,
            radiusRatio,
            wobble: 0
        };

        const n = availableGifts.length;
        const arc = (Math.PI * 2) / n;
        const localAngleAtHit = ((hitScreenAngle - currentRotation) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const clickedIdx = Math.floor(localAngleAtHit / arc);
        const clickedId = availableGifts[clickedIdx];
        const eligible = getEligibleTargets();
        hitWinnerId = eligible.includes(clickedId) ? clickedId : winnerId;

        const targetIdx = availableGifts.indexOf(hitWinnerId);
        dartState.localAngle = targetIdx * arc + arc / 2 + (Math.random() - 0.5) * arc * 0.4;
        canvas.removeEventListener('mousedown', onWheelClick);
        canvas.removeEventListener('touchstart', onWheelClick);
    }

    canvas.addEventListener('mousedown', onWheelClick);
    canvas.addEventListener('touchstart', onWheelClick, { passive: false });

    function frame(now) {
        const dt = Math.min(0.05, (now - prevTime) / 1000);
        prevTime = now;
        const elapsed = now - startTime;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        if (wheelParticles.length > 0) {
            wheelParticles.forEach(p => {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vx *= 0.92;
                p.vy *= 0.92;
                p.life -= dt * 2.2;
            });
            wheelParticles = wheelParticles.filter(p => p.life > 0);
        }

        if (phase === 'waiting') {
            const remainSec = Math.max(0, (halfDuration - elapsed) / 1000);
            if (hintBadge) hintBadge.textContent = `點擊轉盤射出飛鏢！(${remainSec.toFixed(1)}s)`;
            const accelRatio = Math.min(1, elapsed / accelTime);
            currentWheelSpeed = maxOmega * accelRatio;
            currentRotation += currentWheelSpeed * dt;

            if (now - lastBulb > Math.max(55, 220 - accelRatio * 165)) {
                bulbPhase = (bulbPhase + 1) % 2;
                lastBulb = now;
            }
            if (elapsed >= halfDuration) {
                phase = 'timeout';
                currentWheelSpeed = 0;
                canvas.removeEventListener('mousedown', onWheelClick);
                canvas.removeEventListener('touchstart', onWheelClick);
                if (hintBadge) hintBadge.classList.add('hidden');
                isPlaying = false;
                renderStage2Controls();
                showToast('超時未射出飛鏢，請重新啟動！', '⏰');
                return;
            }
        } else if (phase === 'flying') {
            currentWheelSpeed = maxOmega;
            currentRotation += maxOmega * dt;
            const ft = Math.min(1, (now - dartThrowTime) / 170);
            dartState.x = dartState.startX + (dartState.targetX - dartState.startX) * ft;
            dartState.y = dartState.startY + (dartState.targetY - dartState.startY) * ft;
            dartState.scale = 1.4 - 0.4 * ft;

            if (ft >= 1) {
                dartState.flying = false;
                dartState.hitTime = now;
                phase = 'decel';
                decelStartTime = now;
                decelStartRot = currentRotation;
                decelDuration = Math.max(2500, duration - (now - startTime));
                const extraTurns = 4 + Math.floor(Math.random() * 2);
                decelTargetRot = decelStartRot + extraTurns * Math.PI * 2;
                SoundManager.play('dart_hit');
                triggerHaptic(28);
                spawnWheelBurst(dartState.targetX * dpr, dartState.targetY * dpr);
            }
        } else if (phase === 'decel') {
            const ut = Math.min(1, (now - decelStartTime) / decelDuration);
            const easeOut = 1 - Math.pow(1 - ut, 3.2);
            const prevRot = currentRotation;
            currentRotation = decelStartRot + (decelTargetRot - decelStartRot) * easeOut;
            currentWheelSpeed = dt > 0 ? Math.abs(currentRotation - prevRot) / dt : 0;

            if (dartState && dartState.hitTime) {
                const wt = (now - dartState.hitTime) / 1000;
                dartState.wobble = Math.sin(wt * 36) * Math.exp(-wt * 6.5) * 0.24;
            }
            if (now - lastTick > 70 + ut * 220 && ut < 0.94) {
                SoundManager.play('wheel_tick', { speed: 1 - ut });
                lastTick = now;
            }
            if (now - lastBulb > 60 + ut * 200) {
                bulbPhase = (bulbPhase + 1) % 2;
                lastBulb = now;
            }
            if (ut >= 1) {
                currentWheelSpeed = 0;
                triggerHaptic(26);
                const popStart = performance.now();
                const popDur = 380;
                wheelWinnerPop = { id: hitWinnerId, scale: 0 };
                function popFrame(pNow) {
                    const pt = Math.min(1, (pNow - popStart) / popDur);
                    const c1 = 1.70158, c3 = c1 + 1;
                    wheelWinnerPop.scale = 1 + c3 * Math.pow(pt - 1, 3) + c1 * Math.pow(pt - 1, 2);
                    drawWheel();
                    if (pt < 1) {
                        activeRafIds.wheel = requestAnimationFrame(popFrame);
                    } else {
                        activeRafIds.wheel = null;
                        setTimeout(() => {
                            wheelWinnerPop = null;
                            finishRound(hitWinnerId);
                        }, 920);
                    }
                }
                activeRafIds.wheel = requestAnimationFrame(popFrame);
                return;
            }
        }

        drawWheel();
        activeRafIds.wheel = requestAnimationFrame(frame);
    }
    activeRafIds.wheel = requestAnimationFrame(frame);
}

// ======================== 模式 2：隨機打地鼠 ========================
function renderMoleGrid() {
    const grid = document.getElementById('moleGrid');
    if (!grid) return;
    grid.innerHTML = Array.from({ length: 9 }, (_, i) => `
        <div class="relative aspect-square overflow-visible flex items-end justify-center select-none">
            <div class="mole-hole-pit absolute inset-x-1 bottom-1 h-[78%] rounded-[1.35rem] border-2 border-amber-950/80"></div>
            <div id="mole-slot-${i}" class="relative w-full h-full flex items-end justify-center pb-2.5 overflow-hidden rounded-b-[1.25rem] z-10"></div>
            <div class="mole-rim-front absolute inset-x-0.5 bottom-0 h-[20%] rounded-b-[1.35rem] rounded-t-[45%] border-t-2 border-amber-500/45 z-20 pointer-events-none flex items-center justify-center">
                <span id="mole-name-${i}" class="text-[9.5px] font-black text-amber-100 drop-shadow truncate max-w-[90%] px-1"></span>
            </div>
            <div id="mole-burst-${i}" class="hidden absolute inset-0 flex items-center justify-center pointer-events-none z-[25]">
                <div class="text-4xl font-black text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] animate-star-burst">💥</div>
            </div>
            <div id="mole-hammer-${i}" class="hidden absolute inset-0 flex items-center justify-center text-7xl pointer-events-none origin-center z-30 drop-shadow-2xl">🔨</div>
        </div>
    `).join('');
}

function startMoleGame(winnerId) {
    renderMoleGrid();
    const board = document.getElementById('moleBoardBox');
    const hintWrap = document.getElementById('moleHintBadge');
    const hintSpan = hintWrap ? hintWrap.querySelector('span') : null;
    const duration = gameDurationSec * 1000;
    const startTime = performance.now();
    const intervalMs = 55;

    let activeIdx = -1;
    let activePersonId = availableGifts[0];
    let stopped = false;
    let tickCount = 0;

    if (hintWrap) hintWrap.classList.remove('hidden');

    function showMole(idx, personId, isFinal = false) {
        if (activeIdx >= 0 && activeIdx !== idx) {
            const prev = document.getElementById(`mole-slot-${activeIdx}`);
            const prevName = document.getElementById(`mole-name-${activeIdx}`);
            if (prev) prev.innerHTML = '';
            if (prevName) prevName.textContent = '';
        }
        activeIdx = idx;
        activePersonId = personId;
        const slot = document.getElementById(`mole-slot-${idx}`);
        const nameEl = document.getElementById(`mole-name-${idx}`);
        if (!slot) return;
        const p = participants.find(x => x.id === personId);
        const svg = p ? getAvatarSvg(p) : '';
        slot.innerHTML = `
            <div class="w-[78%] aspect-square flex items-center justify-center ${isFinal ? 'scale-105' : 'animate-mole-pop'}">
                <div class="w-full h-full rounded-full overflow-hidden shadow-xl ${isFinal ? 'ring-4 ring-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.9)]' : 'ring-2 ring-white/90'}">${svg}</div>
            </div>
        `;
        if (nameEl) nameEl.textContent = getName(personId);
    }

    function cleanup() {
        if (board) {
            board.removeEventListener('mousedown', onWhack);
            board.removeEventListener('touchstart', onWhack);
        }
        if (hintWrap) hintWrap.classList.add('hidden');
    }

    function onWhack(e) {
        if (stopped) return;
        e.preventDefault();
        stopped = true;
        cleanup();

        const eligible = getEligibleTargets();
        const finalWinnerId = eligible.includes(activePersonId) ? activePersonId : winnerId;
        const finalIdx = activeIdx >= 0 ? activeIdx : Math.floor(Math.random() * 9);

        showMole(finalIdx, finalWinnerId, true);
        const hammer = document.getElementById(`mole-hammer-${finalIdx}`);
        if (hammer) {
            hammer.classList.remove('hidden');
            hammer.classList.add('animate-hammer-hit');
        }
        const burst = document.getElementById(`mole-burst-${finalIdx}`);
        if (burst) burst.classList.remove('hidden');

        SoundManager.play('mole_whack', { pan: ((finalIdx % 3) - 1) * 0.45 });
        triggerHaptic([24, 18, 30]);
        setTimeout(() => finishRound(finalWinnerId), 1400);
    }

    if (board) {
        board.addEventListener('mousedown', onWhack);
        board.addEventListener('touchstart', onWhack, { passive: false });
    }

    activeMoleTimer = setInterval(() => {
        if (stopped) {
            clearInterval(activeMoleTimer);
            activeMoleTimer = null;
            return;
        }
        const elapsed = performance.now() - startTime;
        const remainSec = Math.max(0, (duration - elapsed) / 1000);
        if (hintSpan) hintSpan.textContent = `點擊畫面揮槌抓地鼠！(${remainSec.toFixed(1)}s)`;

        if (elapsed >= duration) {
            stopped = true;
            clearInterval(activeMoleTimer);
            activeMoleTimer = null;
            cleanup();
            isPlaying = false;
            renderStage2Controls();
            showToast('超時未敲擊，請重新啟動！', '⏰');
            return;
        }

        const idx = Math.floor(Math.random() * 9);
        const pickId = availableGifts[Math.floor(Math.random() * availableGifts.length)];
        showMole(idx, pickId, false);
        tickCount++;

        if (tickCount % 3 === 0) SoundManager.play('mole_pop', { pan: ((idx % 3) - 1) * 0.4 });
    }, intervalMs);
}

// ======================== 模式 3：爬梯子（火藥引信） ========================
let ladderRungs = [];
let ladderBottomOrder = [];
let ladderParticles = [];

function initLadderView() {
    const canvas = document.getElementById('ladderCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.min((canvas.parentElement ? canvas.parentElement.clientWidth - 20 : 320) || 320, 340);
    const h = Math.max(255, Math.min(295, Math.floor(appHeight() * 0.40)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ladderParticles = [];
    const status = document.getElementById('ladderStatusText');
    if (status) status.textContent = '等待點火';

    ladderBottomOrder = [...availableGifts];
    const n = ladderBottomOrder.length;
    ladderRungs = [];
    if (n > 1) {
        const levels = 7;
        for (let lv = 0; lv < levels; lv++) {
            const yRatio = 0.22 + (lv / (levels - 1)) * 0.50;
            let c = 0;
            while (c < n - 1) {
                if (Math.random() < 0.45) {
                    ladderRungs.push({ col: c, yRatio });
                    c += 2;
                } else {
                    c += 1;
                }
            }
        }
        for (let c = 0; c < n - 1; c++) {
            if (!ladderRungs.some(r => r.col === c)) {
                const usedY = new Set(ladderRungs.filter(r => Math.abs(r.col - c) <= 1).map(r => r.yRatio));
                const candidateYs = Array.from({ length: levels }, (_, lv) => 0.22 + (lv / (levels - 1)) * 0.50)
                    .filter(y => !usedY.has(y));
                const yRatio = candidateYs.length > 0
                    ? candidateYs[Math.floor(Math.random() * candidateYs.length)]
                    : 0.22 + Math.random() * 0.50;
                ladderRungs.push({ col: c, yRatio });
            }
        }
    }
    drawLadder(null, null);
}

function drawLadder(pathPoints, highlightWinnerIdx) {
    const canvas = document.getElementById('ladderCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width, h = canvas.height;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#FFFBEB');
    bg.addColorStop(0.5, '#FEF3C7');
    bg.addColorStop(1, '#FDE68A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const n = ladderBottomOrder.length;
    if (n === 0) return;

    const padX = 28 * dpr;
    const topY = 44 * dpr;
    const bottomY = h - 62 * dpr;
    const colStep = n > 1 ? (w - padX * 2) / (n - 1) : 0;
    const colX = i => (n === 1 ? w / 2 : padX + i * colStep);

    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
        const x = colX(i);
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.22)';
        ctx.lineWidth = 6 * dpr;
        ctx.beginPath(); ctx.moveTo(x + 1.5 * dpr, topY); ctx.lineTo(x + 1.5 * dpr, bottomY); ctx.stroke();

        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 4 * dpr;
        ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x, bottomY); ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 243, 199, 0.55)';
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath(); ctx.moveTo(x - 0.8 * dpr, topY); ctx.lineTo(x - 0.8 * dpr, bottomY); ctx.stroke();
    }

    ladderRungs.forEach(r => {
        const y = topY + (bottomY - topY) * r.yRatio;
        const x1 = colX(r.col), x2 = colX(r.col + 1);
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.25)';
        ctx.lineWidth = 5.5 * dpr;
        ctx.beginPath(); ctx.moveTo(x1, y + 1.5 * dpr); ctx.lineTo(x2, y + 1.5 * dpr); ctx.stroke();
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 3.8 * dpr;
        ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
    });

    const topImg = getAvatarImage(currentDrawerId);
    if (topImg && topImg.complete) {
        const r = 15 * dpr;
        ctx.save();
        ctx.beginPath(); ctx.arc(colX(0), topY - 22 * dpr, r + 2 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(214,69,69,0.25)'; ctx.fill();
        ctx.beginPath(); ctx.arc(colX(0), topY - 22 * dpr, r, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(topImg, colX(0) - r, topY - 22 * dpr - r, r * 2, r * 2);
        ctx.restore();
        ctx.beginPath(); ctx.arc(colX(0), topY - 22 * dpr, r, 0, Math.PI * 2);
        ctx.strokeStyle = '#D64545'; ctx.lineWidth = 2.8 * dpr; ctx.stroke();
    }

    for (let i = 0; i < n; i++) {
        const id = ladderBottomOrder[i];
        const x = colX(i);
        const y = bottomY + 24 * dpr;
        const img = getAvatarImage(id);
        const r = 15 * dpr;
        const isWin = highlightWinnerIdx === i;

        if (isWin) {
            const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 1.9);
            glow.addColorStop(0, 'rgba(250,204,21,0.85)');
            glow.addColorStop(1, 'rgba(250,204,21,0)');
            ctx.fillStyle = glow;
            ctx.beginPath(); ctx.arc(x, y, r * 1.9, 0, Math.PI * 2); ctx.fill();
        }

        if (img && img.complete) {
            ctx.save();
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
            ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
            ctx.restore();
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.strokeStyle = isWin ? '#F59E0B' : '#FFFFFF';
            ctx.lineWidth = (isWin ? 3.5 : 2) * dpr;
            ctx.stroke();
        }
        ctx.fillStyle = isWin ? '#9A3412' : '#44403C';
        ctx.font = `900 ${11 * dpr}px "Noto Sans TC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(getName(id), x, y + r + 4 * dpr);
    }

    ladderParticles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });

    if (pathPoints && pathPoints.length > 1) {
        const last = pathPoints[pathPoints.length - 1];
        const now = performance.now();

        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 6.5 * dpr;
        ctx.beginPath();
        ctx.moveTo(pathPoints[0].x, pathPoints[0].y);
        for (let i = 1; i < pathPoints.length; i++) ctx.lineTo(pathPoints[i].x, pathPoints[i].y);
        ctx.stroke();

        ctx.strokeStyle = '#EA580C';
        ctx.lineWidth = 3.5 * dpr;
        ctx.shadowColor = '#F97316';
        ctx.shadowBlur = 10 * dpr;
        ctx.stroke();

        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.6 * dpr;
        ctx.shadowBlur = 0;
        ctx.stroke();

        if (highlightWinnerIdx === null) {
            const pulse = 0.78 + 0.22 * Math.sin(now * 0.03);
            const outerR = 16 * dpr * pulse, innerR = 7 * dpr * pulse;
            ctx.save();
            ctx.translate(last.x, last.y);
            ctx.rotate(now * 0.01);
            ctx.beginPath();
            for (let i = 0; i < 14; i++) {
                const r = i % 2 === 0 ? outerR : innerR;
                const a = (i / 14) * Math.PI * 2;
                if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
                else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.fillStyle = '#F97316'; ctx.strokeStyle = '#9A3412'; ctx.lineWidth = 1.4 * dpr;
            ctx.fill(); ctx.stroke();

            ctx.beginPath();
            ctx.arc(0, 0, 5.2 * dpr * pulse, 0, Math.PI * 2);
            ctx.fillStyle = '#FEF9C3'; ctx.fill();
            ctx.beginPath();
            ctx.arc(0, 0, 2.6 * dpr * pulse, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF'; ctx.fill();
            ctx.restore();
        } else {
            ctx.fillStyle = '#FDE047';
            ctx.shadowColor = '#F97316';
            ctx.shadowBlur = 16 * dpr;
            ctx.beginPath();
            ctx.arc(last.x, last.y, 9 * dpr, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

function startLadderGame(winnerId) {
    initLadderView();
    const canvas = document.getElementById('ladderCanvas');
    if (!canvas) return;
    const status = document.getElementById('ladderStatusText');
    if (status) status.textContent = '引信燃燒中...';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width, h = canvas.height;
    const n = ladderBottomOrder.length;
    const padX = 28 * dpr;
    const topY = 44 * dpr;
    const bottomY = h - 62 * dpr;
    const colStep = n > 1 ? (w - padX * 2) / (n - 1) : 0;
    const colX = i => (n === 1 ? w / 2 : padX + i * colStep);

    const sortedRungs = [...ladderRungs].sort((a, b) => a.yRatio - b.yRatio);
    const pts = [{ x: colX(0), y: topY }];
    let curCol = 0;
    sortedRungs.forEach(r => {
        const y = topY + (bottomY - topY) * r.yRatio;
        if (r.col === curCol) {
            pts.push({ x: colX(curCol), y });
            curCol += 1;
            pts.push({ x: colX(curCol), y });
        } else if (r.col + 1 === curCol) {
            pts.push({ x: colX(curCol), y });
            curCol -= 1;
            pts.push({ x: colX(curCol), y });
        }
    });
    pts.push({ x: colX(curCol), y: bottomY });

    const winnerIdxOrig = ladderBottomOrder.indexOf(winnerId);
    if (winnerIdxOrig !== -1 && winnerIdxOrig !== curCol) {
        const tmp = ladderBottomOrder[curCol];
        ladderBottomOrder[curCol] = ladderBottomOrder[winnerIdxOrig];
        ladderBottomOrder[winnerIdxOrig] = tmp;
    }
    const winnerIdx = curCol;

    const cumLens = [0];
    let totalLen = 0;
    for (let i = 1; i < pts.length; i++) {
        totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        cumLens.push(totalLen);
    }

    const duration = gameDurationSec * 1000;
    const startTime = performance.now();
    let prevTime = startTime;
    let lastTick = 0;

    function frame(now) {
        const dt = Math.min(0.05, (now - prevTime) / 1000);
        prevTime = now;
        const t = Math.min(1, (now - startTime) / duration);
        const targetDist = t * totalLen;
        let segIdx = 0;
        while (segIdx < cumLens.length - 2 && cumLens[segIdx + 1] < targetDist) segIdx++;
        const segStartDist = cumLens[segIdx];
        const segLen = Math.max(0.0001, cumLens[segIdx + 1] - segStartDist);
        const localT = Math.max(0, Math.min(1, (targetDist - segStartDist) / segLen));

        const drawPts = pts.slice(0, segIdx + 1);
        const p0 = pts[segIdx], p1 = pts[segIdx + 1];
        let headX = p0.x, headY = p0.y;
        if (p0 && p1) {
            headX = p0.x + (p1.x - p0.x) * localT;
            headY = p0.y + (p1.y - p0.y) * localT;
            drawPts.push({ x: headX, y: headY });
        }

        if (t < 1 && Math.random() < 0.72) {
            const isSmoke = Math.random() < 0.42;
            ladderParticles.push({
                x: headX + (Math.random() - 0.5) * 6 * dpr,
                y: headY + (Math.random() - 0.5) * 4 * dpr,
                vx: (Math.random() - 0.5) * (isSmoke ? 22 : 90) * dpr,
                vy: (isSmoke ? -48 - Math.random() * 28 : -25 - Math.random() * 55) * dpr,
                r: isSmoke ? 3 + Math.random() * 3.5 : 1.5 + Math.random() * 2,
                life: isSmoke ? 0.55 : 0.9,
                color: isSmoke ? 'rgba(120,113,108,0.45)' : (Math.random() < 0.5 ? '#FEF08A' : '#FB923C')
            });
        }
        ladderParticles.forEach(p => {
            p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.9;
        });
        ladderParticles = ladderParticles.filter(p => p.life > 0);

        if (now - lastTick > 140) {
            const pan = (headX / w - 0.5) * 1.2;
            playFuseSizzleSound(pan);
            lastTick = now;
        }

        drawLadder(drawPts, t >= 1 ? winnerIdx : null);

        if (t < 1) {
            activeRafIds.ladder = requestAnimationFrame(frame);
        } else {
            activeRafIds.ladder = null;
            if (status) status.textContent = `抵達 ${getName(winnerId)}！`;
            triggerHaptic(30);
            setTimeout(() => finishRound(winnerId), 520);
        }
    }
    activeRafIds.ladder = requestAnimationFrame(frame);
}
