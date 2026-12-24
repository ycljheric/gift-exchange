// ========================================================================
// 🎵 SoundManager 音效引擎（MP3 優先 + Web Audio API 合成音 fallback）
// ========================================================================

const SoundManager = (() => {
    let ctx = null;
    let masterGain = null;
    let compressor = null;
    let reverbNode = null;
    let reverbGain = null;
    let noiseBuffer = null;
    let preloaded = false;
    const buffers = {};
    const htmlPool = {};
    const fileStatus = {};

    function buildImpulseResponse(audioCtx, seconds = 0.72, decay = 2.6) {
        const len = Math.floor(audioCtx.sampleRate * seconds);
        const impulse = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const data = impulse.getChannelData(ch);
            for (let i = 0; i < len; i++) {
                const env = Math.pow(1 - i / len, decay);
                data[i] = (Math.random() * 2 - 1) * env * 0.42;
            }
        }
        return impulse;
    }

    function buildNoiseBuffer(audioCtx) {
        const len = audioCtx.sampleRate * 1.2;
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        return buf;
    }

    function ensure() {
        if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
            compressor = ctx.createDynamicsCompressor();
            compressor.threshold.setValueAtTime(-16, ctx.currentTime);
            compressor.knee.setValueAtTime(18, ctx.currentTime);
            compressor.ratio.setValueAtTime(6, ctx.currentTime);
            compressor.attack.setValueAtTime(0.004, ctx.currentTime);
            compressor.release.setValueAtTime(0.14, ctx.currentTime);

            masterGain = ctx.createGain();
            masterGain.gain.setValueAtTime(0.92, ctx.currentTime);

            reverbNode = ctx.createConvolver();
            reverbNode.buffer = buildImpulseResponse(ctx);
            reverbGain = ctx.createGain();
            reverbGain.gain.setValueAtTime(0.18, ctx.currentTime);

            reverbNode.connect(reverbGain);
            reverbGain.connect(compressor);
            compressor.connect(masterGain);
            masterGain.connect(ctx.destination);
            noiseBuffer = buildNoiseBuffer(ctx);
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        if (!preloaded) {
            preloaded = true;
            if (location.protocol === 'http:' || location.protocol === 'https:') {
                Object.keys(SOUND_FILES).forEach(k => loadExternal(k));
            }
        }
        return ctx;
    }

    function getOutputNode(pan = 0, wet = 0.14) {
        const audioCtx = ensure();
        if (!audioCtx) return null;
        const dryNode = audioCtx.createGain();
        dryNode.gain.setValueAtTime(1, audioCtx.currentTime);
        dryNode.connect(compressor);

        let target = dryNode;
        if (typeof audioCtx.createStereoPanner === 'function') {
            const panner = audioCtx.createStereoPanner();
            panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), audioCtx.currentTime);
            panner.connect(dryNode);
            if (wet > 0) {
                const send = audioCtx.createGain();
                send.gain.setValueAtTime(wet, audioCtx.currentTime);
                panner.connect(send);
                send.connect(reverbNode);
            }
            target = panner;
        } else if (wet > 0) {
            const send = audioCtx.createGain();
            send.gain.setValueAtTime(wet, audioCtx.currentTime);
            dryNode.connect(send);
            send.connect(reverbNode);
        }
        return target;
    }

    function loadExternal(key) {
        const file = SOUND_FILES[key];
        if (!file) { fileStatus[key] = 'fallback'; return; }
        if (fileStatus[key]) return;
        const url = SOUND_BASE_PATH + file;

        if (location.protocol === 'http:' || location.protocol === 'https:') {
            fileStatus[key] = 'loading';
            fetch(url)
                .then(res => {
                    if (!res.ok) throw new Error('missing');
                    return res.arrayBuffer();
                })
                .then(ab => ctx.decodeAudioData(ab))
                .then(buf => {
                    buffers[key] = buf;
                    fileStatus[key] = 'buffer';
                })
                .catch(() => {
                    fileStatus[key] = 'fallback';
                });
        } else {
            fileStatus[key] = 'loading';
            const a = new Audio();
            a.preload = 'auto';
            a.addEventListener('canplaythrough', () => {
                htmlPool[key] = [a];
                fileStatus[key] = 'html';
            }, { once: true });
            a.addEventListener('error', () => {
                fileStatus[key] = 'fallback';
            }, { once: true });
            a.src = url;
        }
    }

    function playExternal(key, opts = {}) {
        const st = fileStatus[key];
        if (st === 'buffer' && buffers[key]) {
            const audioCtx = ensure();
            const src = audioCtx.createBufferSource();
            src.buffer = buffers[key];
            if (opts.rate) src.playbackRate.setValueAtTime(opts.rate, audioCtx.currentTime);
            const g = audioCtx.createGain();
            g.gain.setValueAtTime(opts.volume ?? 0.85, audioCtx.currentTime);
            src.connect(g);
            g.connect(getOutputNode(opts.pan ?? 0, opts.wet ?? 0.14));
            src.start();
            return true;
        }
        if (st === 'html' && htmlPool[key] && htmlPool[key][0]) {
            try {
                const base = htmlPool[key][0];
                const inst = base.cloneNode(true);
                inst.volume = Math.max(0, Math.min(1, opts.volume ?? 0.85));
                if (opts.rate) inst.playbackRate = opts.rate;
                inst.play().catch(() => {});
                return true;
            } catch (e) {}
        }
        return false;
    }

    function burstNoise(out, t, dur, filterType, freq, Q, peak) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const flt = ctx.createBiquadFilter();
        flt.type = filterType;
        flt.frequency.setValueAtTime(freq, t);
        flt.Q.setValueAtTime(Q, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0008, t);
        g.gain.linearRampToValueAtTime(peak, t + Math.min(0.006, dur * 0.2));
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        src.connect(flt);
        flt.connect(g);
        g.connect(out);
        src.start(t, Math.random() * 0.6, dur + 0.02);
    }

    function tone(out, t, type, fStart, fEnd, dur, peak, attack = 0.004) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(fStart, t);
        if (fEnd && fEnd !== fStart) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t + dur);
        }
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0008, t);
        g.gain.linearRampToValueAtTime(peak, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + dur + 0.02);
    }

    const synths = {
        ui_click(o) {
            const out = getOutputNode(0, 0.05);
            const t = ctx.currentTime;
            const v = o.volume ?? 0.8;
            tone(out, t, 'triangle', 760, 420, 0.045, 0.14 * v);
            burstNoise(out, t, 0.015, 'highpass', 2400, 1, 0.05 * v);
        },
        roulette_tick(o) {
            const out = getOutputNode(o.pan ?? 0, 0.16);
            const t = ctx.currentTime;
            const sp = Math.max(0, Math.min(1, o.speed ?? 0.5));
            const base = 1550 + sp * 680 + (Math.random() - 0.5) * 180;
            burstNoise(out, t, 0.018, 'bandpass', 3200 + sp * 1000, 3.5, 0.22);
            tone(out, t, 'triangle', base, base * 0.52, 0.032, 0.13);
            tone(out, t, 'sine', base * 1.9, base * 1.15, 0.022, 0.06);
        },
        roulette_drop(o) {
            const out = getOutputNode(o.pan ?? 0, 0.24);
            const t = ctx.currentTime;
            [0, 0.085, 0.145, 0.19].forEach((dt, idx) => {
                const s = Math.pow(0.66, idx);
                const f = 1480 - idx * 110;
                burstNoise(out, t + dt, 0.02, 'bandpass', 2800 - idx * 250, 3.0, 0.26 * s);
                tone(out, t + dt, 'triangle', f, f * 0.48, 0.04, 0.18 * s);
            });
        },
        wheel_tick(o) {
            const out = getOutputNode(o.pan ?? 0, 0.1);
            const t = ctx.currentTime;
            const sp = Math.max(0, Math.min(1, o.speed ?? 0.5));
            const f = 620 + sp * 420;
            burstNoise(out, t, 0.016, 'bandpass', 2100 + sp * 700, 2.6, 0.18);
            tone(out, t, 'triangle', f, f * 0.42, 0.038, 0.12);
        },
        dart_throw(o) {
            const out = getOutputNode(o.pan ?? 0, 0.18);
            const t = ctx.currentTime;
            const src = ctx.createBufferSource();
            src.buffer = noiseBuffer;
            const flt = ctx.createBiquadFilter();
            flt.type = 'bandpass';
            flt.frequency.setValueAtTime(650, t);
            flt.frequency.exponentialRampToValueAtTime(2400, t + 0.09);
            flt.frequency.exponentialRampToValueAtTime(900, t + 0.17);
            flt.Q.setValueAtTime(1.8, t);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(0.24, t + 0.05);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
            src.connect(flt); flt.connect(g); g.connect(out);
            src.start(t, 0, 0.2);
        },
        dart_hit(o) {
            const out = getOutputNode(o.pan ?? 0, 0.22);
            const t = ctx.currentTime;
            tone(out, t, 'sine', 195, 58, 0.11, 0.32);
            burstNoise(out, t, 0.04, 'lowpass', 950, 1.2, 0.28);
            tone(out, t + 0.006, 'triangle', 1120, 820, 0.075, 0.07);
        },
        mole_pop(o) {
            const out = getOutputNode(o.pan ?? 0, 0.06);
            const t = ctx.currentTime;
            const f = 320 + Math.random() * 140;
            tone(out, t, 'sine', f, f * 1.95, 0.048, 0.075);
        },
        mole_whack(o) {
            const out = getOutputNode(o.pan ?? 0, 0.22);
            const t = ctx.currentTime;
            tone(out, t, 'triangle', 280, 92, 0.14, 0.34);
            burstNoise(out, t, 0.045, 'bandpass', 1100, 1.5, 0.26);
            tone(out, t + 0.03, 'sine', 540, 1180, 0.11, 0.15);
            tone(out, t + 0.11, 'sine', 820, 480, 0.12, 0.11);
            // 玩具槌的「啾」聲與暈眩轉圈
            tone(out, t + 0.05, 'square', 1250, 2300, 0.09, 0.05);
            tone(out, t + 0.15, 'square', 2200, 900, 0.13, 0.045);
            [0, 1, 2, 3].forEach(i => tone(out, t + 0.34 + i * 0.11, 'sine', 1568, 1175, 0.09, 0.06));
        },
        ladder_ignite(o) {
            const out = getOutputNode(o.pan ?? 0, 0.2);
            const t = ctx.currentTime;
            burstNoise(out, t, 0.09, 'highpass', 3000, 1, 0.22);
            burstNoise(out, t + 0.11, 0.45, 'bandpass', 1400, 0.8, 0.24);
            tone(out, t + 0.11, 'triangle', 190, 90, 0.3, 0.1);
        },
        ladder_pop(o) {
            const out = getOutputNode(o.pan ?? 0, 0.22);
            const t = ctx.currentTime;
            const k = o.big ? 1.6 : 1;
            burstNoise(out, t, 0.04 * k, 'bandpass', 2600, 1.4, 0.2 * k);
            tone(out, t, 'triangle', 620, 150, 0.08 * k, 0.11 * k);
            for (let i = 0; i < (o.big ? 9 : 2); i++) {
                burstNoise(out, t + 0.05 + Math.random() * 0.3 * k, 0.012, 'highpass', 4200, 1, 0.09);
            }
        },
        ladder_boom(o) {
            const out = getOutputNode(0, 0.4);
            const t = ctx.currentTime;
            burstNoise(out, t, 0.55, 'lowpass', 900, 0.7, 0.85);
            burstNoise(out, t, 0.12, 'highpass', 1800, 0.8, 0.35);
            tone(out, t, 'sine', 140, 34, 0.7, 0.6);
            tone(out, t, 'triangle', 90, 40, 0.5, 0.3);
            for (let i = 0; i < 16; i++) {
                burstNoise(out, t + 0.25 + Math.random() * 0.85, 0.016, 'highpass', 3800, 1, 0.12);
            }
        },
        ladder_fuse(o) {
            const out = getOutputNode(o.pan ?? 0, 0.12);
            const t = ctx.currentTime;
            const dur = 0.18;
            const len = Math.floor(ctx.sampleRate * dur);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                const pop = Math.random() < 0.032 ? (Math.random() * 2 - 1) * 2.4 : 0;
                d[i] = (Math.random() * 2 - 1) * 0.42 + pop;
            }
            const src = ctx.createBufferSource();
            src.buffer = buf;
            const flt = ctx.createBiquadFilter();
            flt.type = 'bandpass';
            flt.frequency.setValueAtTime(3000 + Math.random() * 1800, t);
            flt.Q.setValueAtTime(1.9, t);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(0.14, t + 0.018);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur);
            src.connect(flt); flt.connect(g); g.connect(out);
            src.start(t); src.stop(t + dur + 0.01);
        },
        slot_step(o) {
            const out = getOutputNode(o.pan ?? 0, 0.1);
            const t = ctx.currentTime;
            const scale = [659.25, 783.99, 880, 1046.5, 987.77, 783.99];
            const f = scale[(o.step ?? 0) % scale.length];
            burstNoise(out, t, 0.012, 'highpass', 2600, 1, 0.05);
            tone(out, t, 'triangle', f, f * 1.02, 0.055, 0.11);
            tone(out, t, 'square', f * 0.5, f * 0.5, 0.04, 0.032);
        },
        slot_win(o) {
            const out = getOutputNode(0, 0.25);
            const t = ctx.currentTime;
            [880, 1174.66, 1567.98, 2093].forEach((freq, i) => {
                const ti = t + i * 0.07;
                tone(out, ti, 'triangle', freq, freq, 0.22, 0.15);
                tone(out, ti, 'square', freq * 0.5, freq * 0.5, 0.16, 0.038);
            });
        },
        pinball_launch(o) {
            const out = getOutputNode(0.55, 0.2);
            const t = ctx.currentTime;
            tone(out, t, 'triangle', 155, 82, 0.28, 0.18);
            const td = t + 0.32;
            burstNoise(out, td, 0.03, 'bandpass', 1800, 1.8, 0.24);
            tone(out, td, 'sawtooth', 160, 720, 0.15, 0.12);
            tone(out, td + 0.01, 'sine', 340, 210, 0.22, 0.12);
        },
        pinball_peg(o) {
            const out = getOutputNode(o.pan ?? 0, 0.15);
            const t = ctx.currentTime;
            const f = 1320 + Math.random() * 620;
            tone(out, t, 'sine', f, f * 0.78, 0.045, 0.11);
            tone(out, t, 'triangle', f * 2.1, f * 1.4, 0.025, 0.045);
        },
        pinball_bumper(o) {
            const out = getOutputNode(o.pan ?? 0, 0.22);
            const t = ctx.currentTime;
            const comboBoost = Math.min(8, o.combo ?? 0) * 55;
            const f = 520 + comboBoost;
            tone(out, t, 'triangle', f, f * 1.65, 0.095, 0.2);
            tone(out, t, 'sine', f * 2, f * 1.4, 0.14, 0.14);
            burstNoise(out, t, 0.025, 'bandpass', 2400, 2, 0.12);
        },
        pinball_slot(o) {
            const out = getOutputNode(o.pan ?? 0, 0.22);
            const t = ctx.currentTime;
            tone(out, t, 'sine', 290, 140, 0.13, 0.24);
            burstNoise(out, t, 0.035, 'lowpass', 780, 1.2, 0.16);
            tone(out, t + 0.04, 'triangle', 660, 880, 0.16, 0.1);
        },
        claw_button(o) {
            const out = getOutputNode(o.pan ?? 0, 0.04);
            const t = ctx.currentTime;
            burstNoise(out, t, 0.014, 'highpass', 2200, 1, 0.16);
            tone(out, t, 'square', 210, 150, 0.035, 0.07);
        },
        claw_coin(o) {
            const out = getOutputNode(0, 0.2);
            const t = ctx.currentTime;
            [[0, 2489], [0.075, 3136], [0.19, 2794]].forEach(([d, f]) => {
                tone(out, t + d, 'sine', f, f, 0.14, 0.13);
                tone(out, t + d, 'sine', f * 1.47, f * 1.47, 0.09, 0.05);
                burstNoise(out, t + d, 0.012, 'highpass', 5000, 1, 0.07);
            });
            [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
                tone(out, t + 0.34 + i * 0.065, 'square', f, f, 0.09, 0.06);
            });
        },
        claw_drop(o) {
            const out = getOutputNode(o.pan ?? 0, 0.16);
            const t = ctx.currentTime;
            burstNoise(out, t, 0.04, 'bandpass', 1400, 2, 0.2);
            tone(out, t, 'square', 180, 90, 0.07, 0.09);
            tone(out, t + 0.03, 'triangle', 1400, 320, 0.62, 0.1);
        },
        claw_grab(o) {
            const out = getOutputNode(o.pan ?? 0, 0.18);
            const t = ctx.currentTime;
            [0, 0.085].forEach(d => {
                burstNoise(out, t + d, 0.035, 'bandpass', 2600, 4, 0.3);
                tone(out, t + d, 'square', 320, 150, 0.05, 0.09);
                tone(out, t + d, 'sine', 1870, 1760, 0.12, 0.06);
            });
            tone(out, t + 0.17, 'triangle', 330, 660, 0.14, 0.12);
        },
        claw_slip(o) {
            const out = getOutputNode(o.pan ?? 0, 0.22);
            const t = ctx.currentTime;
            [[0, 392], [0.2, 370], [0.4, 349]].forEach(([d, f]) => {
                tone(out, t + d, 'sawtooth', f, f * 0.97, 0.19, 0.07, 0.015);
            });
            tone(out, t + 0.6, 'sawtooth', 330, 196, 0.5, 0.08, 0.02);
        },
        claw_bonk(o) {
            const out = getOutputNode(o.pan ?? 0, 0.2);
            const t = ctx.currentTime;
            tone(out, t, 'sine', 210, 80, 0.14, 0.28);
            burstNoise(out, t, 0.045, 'lowpass', 850, 1.2, 0.2);
        },
        claw_beep(o) {
            const out = getOutputNode(0, 0.05);
            const t = ctx.currentTime;
            const f = o.last ? 1760 : 1175;
            tone(out, t, 'square', f, f, 0.11, 0.08);
        },
        claw_chute(o) {
            const out = getOutputNode(-0.55, 0.3);
            const t = ctx.currentTime;
            [0, 0.11, 0.2, 0.27, 0.33].forEach((dt, i) => {
                const s = Math.pow(0.76, i);
                tone(out, t + dt, 'triangle', 240 - i * 25, 100, 0.09, 0.24 * s);
                burstNoise(out, t + dt, 0.035, 'lowpass', 1000, 1, 0.2 * s);
            });
        },
        claw_win(o) {
            const out = getOutputNode(0, 0.3);
            const t = ctx.currentTime;
            [[0, 783.99], [0.1, 783.99], [0.2, 783.99], [0.3, 1046.5], [0.52, 880], [0.64, 1046.5], [0.76, 1318.51]].forEach(([d, f]) => {
                const len = d >= 0.76 ? 0.45 : 0.13;
                tone(out, t + d, 'square', f, f, len, 0.08);
                tone(out, t + d, 'triangle', f * 0.5, f * 0.5, len, 0.1);
            });
            for (let i = 0; i < 8; i++) {
                const f = 2093 + Math.random() * 1600;
                tone(out, t + 0.8 + i * 0.05, 'sine', f, f, 0.12, 0.05);
            }
        },
        fish_splash(o) {
            const out = getOutputNode(o.pan ?? 0, 0.28);
            const t = ctx.currentTime;
            tone(out, t, 'sine', 240, 680, 0.11, 0.18);
            burstNoise(out, t, 0.28, 'bandpass', 1500, 1.1, 0.22);
            burstNoise(out, t + 0.03, 0.2, 'highpass', 2600, 0.9, 0.1);
        },
        fish_catch(o) {
            const out = getOutputNode(o.pan ?? 0, 0.28);
            const t = ctx.currentTime;
            [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
                tone(out, t + i * 0.055, 'sine', f, f * 1.01, 0.26, 0.13);
            });
        },
        reveal(o) {
            const out = getOutputNode(0, 0.28);
            const t = ctx.currentTime;
            [659.25, 880, 1174.66].forEach((f, i) => {
                tone(out, t + i * 0.075, 'triangle', f, f, 0.36, 0.15);
                tone(out, t + i * 0.075, 'sine', f * 2, f * 2, 0.24, 0.05);
            });
        },
        win(o) {
            const out = getOutputNode(0, 0.36);
            const t = ctx.currentTime;
            const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
            chord.forEach((f, i) => {
                const ti = t + i * 0.085;
                tone(out, ti, 'triangle', f, f, 0.68, 0.16, 0.02);
                tone(out, ti, 'sine', f * 2, f * 2, 0.45, 0.055, 0.02);
            });
            burstNoise(out, t + 0.12, 0.35, 'highpass', 5200, 1.5, 0.035);
        },
    };

    // ---------------- 夾娃娃機：持續馬達聲 + 機台背景音樂 ----------------
    let machine = null;
    const CLAW_MOTOR = { move: [92, 0.05], drop: [66, 0.062], lift: [120, 0.062] };
    const CLAW_MELODY = [
        659.25, 783.99, 880, 783.99, 659.25, 523.25, 587.33, 659.25,
        587.33, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 0
    ];
    const CLAW_BASS = [130.81, 196, 174.61, 196];

    function stopClawMachine() {
        if (!machine) return;
        const m = machine;
        machine = null;
        const t = ctx.currentTime;
        [m.motorGain.gain, m.bus.gain].forEach(p => {
            p.cancelScheduledValues(t);
            p.setTargetAtTime(0.0001, t, 0.02);
        });
        setTimeout(() => {
            try { m.osc.stop(); m.sub.stop(); m.lfo.stop(); } catch (e) {}
            m.motorGain.disconnect();
            m.bus.disconnect();
        }, 140);
    }

    function startClawMachine() {
        const t = ctx.currentTime;
        const bus = ctx.createGain();
        bus.connect(compressor);
        const motorGain = ctx.createGain();
        motorGain.gain.setValueAtTime(0.0001, t);
        motorGain.connect(compressor);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(760, t);
        const rattle = ctx.createGain();
        rattle.gain.setValueAtTime(0.75, t);
        filter.connect(rattle);
        rattle.connect(motorGain);
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        const sub = ctx.createOscillator();
        sub.type = 'square';
        const lfo = ctx.createOscillator();
        lfo.type = 'square';
        lfo.frequency.setValueAtTime(27, t);
        const depth = ctx.createGain();
        depth.gain.setValueAtTime(0.25, t);
        lfo.connect(depth);
        depth.connect(rattle.gain);
        osc.connect(filter);
        sub.connect(filter);
        osc.start(); sub.start(); lfo.start();
        machine = { bus, motorGain, osc, sub, lfo, step: 0, nextNote: t + 0.55 };
    }

    // 每一幀呼叫；傳 null 代表全部停止。
    function clawMachine(state) {
        try {
            if (!state || isMuted || !ensure()) { stopClawMachine(); return; }
            if (!machine) startClawMachine();
            const t = ctx.currentTime;
            const motor = CLAW_MOTOR[state.motor];
            if (motor) {
                machine.osc.frequency.setTargetAtTime(motor[0], t, 0.06);
                machine.sub.frequency.setTargetAtTime(motor[0] * 0.5, t, 0.06);
            }
            machine.motorGain.gain.setTargetAtTime(motor ? motor[1] : 0.0001, t, 0.03);
            if (!state.music) return;
            const beat = state.urgent ? 0.115 : 0.17;
            if (machine.nextNote < t - 0.2) machine.nextNote = t;
            while (machine.nextNote < t + 0.18) {
                const i = machine.step++;
                const at = machine.nextNote;
                const f = CLAW_MELODY[i % CLAW_MELODY.length];
                if (f) tone(machine.bus, at, 'square', f, f, beat * 0.8, 0.026);
                if (i % 2 === 0) {
                    const bass = CLAW_BASS[Math.floor(i / 4) % CLAW_BASS.length];
                    tone(machine.bus, at, 'triangle', bass, bass, beat * 1.5, 0.07);
                }
                machine.nextNote += beat;
            }
        } catch (e) {}
    }

    document.addEventListener('visibilitychange', () => { if (document.hidden) stopClawMachine(); });

    function play(key, opts = {}) {
        if (isMuted) return;
        try {
            ensure();
            if (!ctx) return;
            if (playExternal(key, opts)) return;
            const fn = synths[key];
            if (fn) fn(opts);
        } catch (e) {}
    }

    function override(key, fileOrNull) {
        SOUND_FILES[key] = fileOrNull;
        delete buffers[key];
        delete htmlPool[key];
        delete fileStatus[key];
        if (fileOrNull && ctx) loadExternal(key);
    }

    function getStatus() {
        return Object.keys(SOUND_FILES).reduce((acc, k) => {
            acc[k] = fileStatus[k] || (SOUND_FILES[k] ? 'auto/synth' : 'synth-only');
            return acc;
        }, {});
    }

    return { ensure, play, clawMachine, override, test: (k, o) => play(k, o), getStatus };
})();

window.SoundManager = SoundManager;

function ensureAudio() { SoundManager.ensure(); }
function playTickSound(speedRatio = 0.5, pan = 0) { SoundManager.play('wheel_tick', { speed: speedRatio, pan }); }
function playFuseSizzleSound(pan = 0) { SoundManager.play('ladder_fuse', { pan }); }
function playPinballBounceSound(pan = 0) { SoundManager.play('pinball_peg', { pan }); }
function playPinballLaunchSound() { SoundManager.play('pinball_launch'); }
function playSlotStepSound(stepIndex, isFinal = false) {
    SoundManager.play(isFinal ? 'slot_win' : 'slot_step', { step: stepIndex });
}
function playWinSound() { SoundManager.play('win'); }
