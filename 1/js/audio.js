/**
 * ============================================================================
 * 1. CONTINUOUS ROCK & STREET AMBIENT SOUND ENGINE + TAIWANESE HOKKIEN VOICE
 * ============================================================================
 * Ensures music starts on the Cover Screen and NEVER stops or resets when
 * transitioning into the story and gameplay. Also handles authentic Taiwanese
 * Hokkien (台語) burn voice exclamations + sizzle/inhale sound effects.
 */
class StreetAudioEngine {
    constructor() {
        this.ctx = null;
        this.isPlayingBGM = false;
        // 封面影片自帶點菸聲 + 搖滾樂，封面期間先讓合成搖滾停下，離開封面再接手
        this.duckBGM = false;
        this.bgmStep = 0;
        this.bgmTimer = null;
        this.inhaleNode = null;
        this.inhaleGain = null;
        this.rainGain = null;

        // 角色語音微調（瀏覽器 TTS）：
        // voicePitchScale：音高倍率，越小越低沉（目前已將各語音基準壓到系統最底限 0 ~ 0.22；想調高可設 > 1.0）
        // voiceRate：講話速度（1.0 為原速，調高讓被燙到罵髒話更急促有力）
        this.voicePitchScale = 1.0;
        this.voiceRate = 1.42;

        // Taiwanese Hokkien Burn Lines (台式閩南語燙傷語音台詞)
        // audio：真人配音檔（放在 audio/ 資料夾，念的內容要跟 text 一樣；text 是畫面上的字幕）；
        // 有任何一個音檔載得到，就只從有音檔的台詞裡挑；全部沒有才用瀏覽器語音念 tts（華語諧音，句中改用逗號或連念避免停頓過久）
        this.taiwaneseBurnLines = [
            { text: "幹！燙著恁爸", tts: "幹，燙丟拎北！", audio: './_audio/_audio01.mp3' },
            { text: "啊！幹", tts: "啊幹！", audio: './_audio/_audio02.mp3' },
            { text: "阿娘喂！", tts: "阿娘喂！", audio: './_audio/_audio03.mp3' },
            { text: "唉！機掰", tts: "唉，機掰！", audio: './_audio/_audio04.mp3' },
            { text: "哭爸！燙啦", tts: "靠北，修啦！", audio: './_audio/_audio05.mp3' },
            { text: "哭爸", tts: "靠北！", audio: './_audio/_audio06.mp3' },
            { text: "幹", tts: "幹！", audio: './_audio/_audio07.mp3' },
            { text: "恁老師咧", tts: "林老師咧！", audio: './_audio/_audio08.mp3' },
            { text: "燙", tts: "修！", audio: './_audio/_audio09.mp3' }
        ];
        // 劇情裡阿睿看到鐵盤煙灰缸、眼睛亮起來的驚呼（找不到音檔時改用合成的「哇嗚」+ 亮晶晶音效）
        this.wowLine = { text: 'WOW！', audio: './_audio/_audio10.mp3' };

        // 在黃金過癮區連續五連擊的爽叫：只顯示字幕（搭配爽臉圖），不出聲
        this.pleasureLines = [
            { text: "喔～" },
            { text: "送～" },
            { text: "舒服～" },
            { text: "奇摩子～" },
            { text: "Oh ya～" }
        ];

        // 洗牌袋：每一組台詞各自記「還沒抽到的」和「上一句」（見 drawLine）
        this.lineBags = {};
        this.cachedVoices = [];
        if ('speechSynthesis' in window) {
            this.cachedVoices = window.speechSynthesis.getVoices() || [];
            if (typeof window.speechSynthesis.addEventListener === 'function') {
                window.speechSynthesis.addEventListener('voiceschanged', () => {
                    this.cachedVoices = window.speechSynthesis.getVoices() || [];
                });
            }
        }
    }

    // 所有真人配音檔的路徑（開場預先下載用；路徑改為 _audio 停用時略過，避免產生 404）
    voiceClipSrcs() {
        return [...this.taiwaneseBurnLines, this.wowLine]
            .filter(l => l.audio && !l.audio.includes('/_audio/'))
            .map(l => l.audio);
    }

    // 台詞用「洗牌袋」抽：整副洗亂後依序抽，抽完才重洗，每一輪每句剛好出現一次，
    // 重洗時也避開上一句，不會連續兩次同一句。
    //（每次各自亂數雖然長期平均，但短時間內常常同一句連出好幾次，玩起來會像只有固定那幾句）
    drawLine(group, pool) {
        const state = this.lineBags[group] || (this.lineBags[group] = { bag: [], last: null });
        while (state.bag.length) {
            const line = state.bag.pop();
            if (pool.includes(line)) return (state.last = line);
        }
        const bag = pool.slice();
        for (let i = bag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        // 下一句從陣列尾端抽，若剛好跟上一句一樣就跟開頭對調
        if (bag.length > 1 && bag[bag.length - 1] === state.last) {
            [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
        }
        state.bag = bag;
        return (state.last = state.bag.pop());
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
            // 配音檔要有 AudioContext 才能解碼
            VoiceClips.decodeAll();
            // 先叫一次讓 Chrome 開始載入語音清單（第一次常回空陣列，第一次燙嘴就挑不到男聲）
            if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    // 燙嘴台詞的瀏覽器語音：
    // 1. 優先挑台灣／中文男聲（Rocko、Grandpa、Zhiwei、Reed、YunJhe、Eddy 等），音高壓到 0.08 ~ 0.22 的超低沉大叔聲線；
    // 2. 若系統只有台灣女聲（如 Windows Chrome 預設只有 Microsoft Hanhan、Mac 只有 Meijia），
    //    優先選本機語音（localService=true）並將音高壓到瀏覽器支援的最底限 0（Windows SAPI -10 / Apple 0.5x；Android 保底 0.1 避免歸零失效）。
    pickVoiceProfile() {
        const voices = (this.cachedVoices && this.cachedVoices.length)
            ? this.cachedVoices
            : (window.speechSynthesis.getVoices() || []);
        const isAndroid = /Android/i.test(navigator.userAgent || '');
        const floorPitch = isAndroid ? 0.1 : 0;
        const isTw = v => /^zh[-_](TW|Hant)/i.test(v.lang) || /Taiwan|臺灣|台灣|Meijia|Hsiao|Yating|Hanhan|Zhiwei|YunJhe/i.test(v.lang + ' ' + v.name);
        const twVoices = voices.filter(isTw);

        // 1. 本身偏低沉的男聲（Mac / iOS：WebKit 將 0~1 映射到 0.5~1.0，壓到 0.22 約等於 0.61x 倍頻）
        for (const name of ['Rocko', 'Grandpa']) {
            const deepMale = twVoices.find(v => v.name.includes(name));
            if (deepMale) return { voice: deepMale, pitch: 0.22, rateScale: 0.95 };
        }
        // 2. 台灣自然／本機男聲（Windows Zhiwei、Edge YunJhe、Mac Reed / Eddy）
        for (const name of ['Zhiwei', 'Reed', 'YunJhe', 'Eddy']) {
            const male = twVoices.find(v => v.name.includes(name)) || voices.find(v => v.name.includes(name));
            if (male) {
                const isApple = /Reed|Eddy/i.test(male.name);
                return { voice: male, pitch: 0.08, rateScale: isApple ? 0.95 : 1.0 };
            }
        }
        // 3. 其他中文本機男聲備援（若有安裝）
        for (const name of ['Wanlung', 'Danny', 'Kangkang', 'Yunyang']) {
            const otherMale = voices.find(v => v.name.includes(name));
            if (otherMale) return { voice: otherMale, pitch: 0.1, rateScale: 1.0 };
        }
        // 4. 本機台灣語音（localService=true 才能真正吃進低 pitch；壓到最底限 0 = Windows SAPI -10 / Apple 0.5x）
        const localTw = twVoices.find(v => v.localService);
        if (localTw) {
            const isApple = /Meijia/i.test(localTw.name);
            return { voice: localTw, pitch: floorPitch, rateScale: isApple ? 0.95 : 1.0 };
        }

        // 5. 最後備援（遠端台灣國語語音）
        return { voice: twVoices[0] || null, pitch: floorPitch, rateScale: 1.0 };
    }

    startContinuousBGM() {
        this.init();
        if (this.isPlayingBGM) return;
        this.isPlayingBGM = true;

        // Start continuous subtle night street rain / neon hum ambience
        this.startRainAmbience();

        // Grunge / Taiwanese Street Rock Guitar & Bass Riff Sequencer (matches the cover video's gritty rock riff)
        // Riff pattern in E minor pentatonic (E2, G2, A2, Bb2, A2, G2, E2)
        const riffNotes = [
            { freq: 82.41, dur: 0.22, accent: true },   // E2
            { freq: 82.41, dur: 0.18, accent: false },  // E2
            { freq: 98.00, dur: 0.24, accent: true },   // G2
            { freq: 110.00, dur: 0.24, accent: true },  // A2
            { freq: 116.54, dur: 0.20, accent: true },  // Bb2 (blues gritty flat 5)
            { freq: 110.00, dur: 0.22, accent: false }, // A2
            { freq: 98.00, dur: 0.24, accent: true },   // G2
            { freq: 82.41, dur: 0.32, accent: true },   // E2
            { freq: 82.41, dur: 0.18, accent: false },  // E2
            { freq: 110.00, dur: 0.24, accent: true },  // A2
            { freq: 123.47, dur: 0.25, accent: true },  // B2
            { freq: 116.54, dur: 0.20, accent: true },  // Bb2
            { freq: 110.00, dur: 0.22, accent: false }, // A2
            { freq: 98.00, dur: 0.22, accent: true },   // G2
            { freq: 73.42, dur: 0.25, accent: true },   // D2
            { freq: 82.41, dur: 0.35, accent: true }    // E2
        ];

        const stepIntervalMs = 240; // 125 BPM eighth-note rock groove
        this.bgmTimer = setInterval(() => {
            if (!this.ctx || this.ctx.state !== 'running' || this.duckBGM) return;
            const masterVol = 0.18;

            const step = riffNotes[this.bgmStep % riffNotes.length];
            this.playGrungeGuitarNote(step.freq, step.dur, step.accent, masterVol);
            if (this.bgmStep % 2 === 0) {
                this.playDrumKickOrSnare((this.bgmStep % 4 === 2) ? 'snare' : 'kick', masterVol * 1.1);
            }
            this.bgmStep++;
        }, stepIntervalMs);
    }

    startRainAmbience() {
        if (!this.ctx) return;
        try {
            const bufferSize = this.ctx.sampleRate * 2;
            const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }
            const whiteNoise = this.ctx.createBufferSource();
            whiteNoise.buffer = noiseBuffer;
            whiteNoise.loop = true;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 950;
            filter.Q.value = 0.7;

            this.rainGain = this.ctx.createGain();
            this.rainGain.gain.value = 0.025;

            whiteNoise.connect(filter);
            filter.connect(this.rainGain);
            this.rainGain.connect(this.ctx.destination);
            whiteNoise.start(0);
        } catch (e) { }
    }

    playGrungeGuitarNote(freq, duration, accent, maxGain = 0.18) {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        // Root + Fifth power chord oscillators
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc1.type = 'sawtooth';
        osc2.type = 'square';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 1.498, now); // Power fifth

        // Overdrive waveshaper
        const shaper = this.ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
            const x = (i * 2) / 256 - 1;
            curve[i] = Math.tanh(x * (accent ? 6.5 : 4.0));
        }
        shaper.curve = curve;

        // Cabinet lowpass filter
        const cabFilter = this.ctx.createBiquadFilter();
        cabFilter.type = 'lowpass';
        cabFilter.frequency.setValueAtTime(accent ? 1850 : 1300, now);

        const gain = this.ctx.createGain();
        const peak = accent ? maxGain : maxGain * 0.7;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc1.connect(shaper);
        osc2.connect(shaper);
        shaper.connect(cabFilter);
        cabFilter.connect(gain);
        gain.connect(this.ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + duration + 0.02);
        osc2.stop(now + duration + 0.02);
    }

    playDrumKickOrSnare(type, vol = 0.18) {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        if (type === 'kick') {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.frequency.setValueAtTime(120, now);
            osc.frequency.exponentialRampToValueAtTime(36, now + 0.12);
            gain.gain.setValueAtTime(vol, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.16);
        } else {
            // Snare burst
            const bufSize = this.ctx.sampleRate * 0.1;
            const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.4));
            const src = this.ctx.createBufferSource();
            src.buffer = buf;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 400;
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(vol * 0.65, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            src.start(now);
        }
    }

    // Lighter flint strike sound ("chk-chk-fwoosh")
    playLighterFlick() {
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const bufSize = this.ctx.sampleRate * 0.35;
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            const env = i < bufSize * 0.15 ? 1.0 : Math.exp(-(i - bufSize * 0.15) / (bufSize * 0.3));
            data[i] = (Math.random() * 2 - 1) * env;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(3200, now);
        filter.frequency.exponentialRampToValueAtTime(800, now + 0.32);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(now);
    }

    // Continuous tobacco crackling sound while holding/inhaling
    setInhaleSound(isInhaling, heatRatio = 0.5) {
        if (isInhaling) {
            this.init();
            if (!this.ctx) return;
            if (!this.inhaleNode) {
                const bufSize = this.ctx.sampleRate * 1.5;
                const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
                const data = buf.getChannelData(0);
                for (let i = 0; i < bufSize; i++) {
                    // Crackling tobacco pop texture
                    const crackle = Math.random() > 0.96 ? (Math.random() * 2 - 1) * 2.5 : (Math.random() * 2 - 1) * 0.35;
                    data[i] = crackle;
                }
                this.inhaleNode = this.ctx.createBufferSource();
                this.inhaleNode.buffer = buf;
                this.inhaleNode.loop = true;

                this.inhaleFilter = this.ctx.createBiquadFilter();
                this.inhaleFilter.type = 'bandpass';
                this.inhaleFilter.frequency.value = 1200;

                this.inhaleGain = this.ctx.createGain();
                this.inhaleGain.gain.value = 0.08;

                this.inhaleNode.connect(this.inhaleFilter);
                this.inhaleFilter.connect(this.inhaleGain);
                this.inhaleGain.connect(this.ctx.destination);
                this.inhaleNode.start(0);
            }
            const targetFreq = 900 + heatRatio * 1800;
            this.inhaleFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.05);
            this.inhaleGain.gain.setTargetAtTime(0.08 + heatRatio * 0.14, this.ctx.currentTime, 0.05);
        } else if (this.inhaleGain && this.ctx) {
            this.inhaleGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
        }
    }

    // Trigger Taiwanese Hokkien Burn Voice + Sizzle Sound!
    playTaiwaneseBurnVoice() {
        this.init();
        // 有真人配音就只挑有音檔的台詞，免得一下真人一下機器聲
        const recorded = this.taiwaneseBurnLines.filter(l => l.audio && VoiceClips.has(l.audio));
        const pool = recorded.length ? recorded : this.taiwaneseBurnLines;
        const line = this.drawLine('burn', pool);
        const playedClip = !!line.audio && VoiceClips.play(line.audio);

        // 2. Web Speech API 念低沉急促的台語諧音（沒有真人配音時才念）
        const spoke = !playedClip && this.speakLine(line);

        if (this.ctx) {
            const now = this.ctx.currentTime;
            // Hot skin sizzle sound ("Tssss!")
            const sizzleBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.4, this.ctx.sampleRate);
            const ch = sizzleBuf.getChannelData(0);
            for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ch.length * 0.35));
            const sizzleSrc = this.ctx.createBufferSource();
            sizzleSrc.buffer = sizzleBuf;
            const sizzleFilter = this.ctx.createBiquadFilter();
            sizzleFilter.type = 'highpass';
            sizzleFilter.frequency.value = 2800;
            const sizzleGain = this.ctx.createGain();
            sizzleGain.gain.setValueAtTime(0.45, now);
            sizzleGain.gain.exponentialRampToValueAtTime(0.01, now + 0.38);
            sizzleSrc.connect(sizzleFilter);
            sizzleFilter.connect(sizzleGain);
            sizzleGain.connect(this.ctx.destination);
            sizzleSrc.start(now);

            // 3. 連瀏覽器語音都不支援時的最後備援：低沉短促的大叔悶哼（不再疊在 TTS 上面造成高音拖拍）
            if (!playedClip && !spoke) {
                const vOsc = this.ctx.createOscillator();
                const vGain = this.ctx.createGain();
                vOsc.type = 'sawtooth';
                vOsc.frequency.setValueAtTime(125, now + 0.03);
                vOsc.frequency.linearRampToValueAtTime(165, now + 0.11);
                vOsc.frequency.exponentialRampToValueAtTime(82, now + 0.38);

                const formant = this.ctx.createBiquadFilter();
                formant.type = 'bandpass';
                formant.frequency.setValueAtTime(520, now);
                formant.Q.value = 3.2;

                vGain.gain.setValueAtTime(0.001, now);
                vGain.gain.linearRampToValueAtTime(0.28, now + 0.04);
                vGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

                vOsc.connect(formant);
                formant.connect(vGain);
                vGain.connect(this.ctx.destination);
                vOsc.start(now + 0.03);
                vOsc.stop(now + 0.42);
            }
        }

        return line.text;
    }

    // 用瀏覽器語音念台詞（沒有真人配音時的備援）；成功送出回傳 true
    speakLine(line) {
        if (!('speechSynthesis' in window)) return false;
        try {
            window.speechSynthesis.cancel();
            const profile = this.pickVoiceProfile();
            const isAndroid = /Android/i.test(navigator.userAgent || '');
            const minPitch = isAndroid ? 0.1 : 0;
            const utter = new SpeechSynthesisUtterance(line.tts || line.text);
            utter.lang = (profile.voice && profile.voice.lang) || 'zh-TW';
            const rawPitch = (line.pitch ?? profile.pitch) * this.voicePitchScale;
            const rawRate = (line.rate ?? this.voiceRate) * profile.rateScale;
            utter.pitch = Math.max(minPitch, Math.min(2.0, rawPitch));
            utter.rate = Math.max(0.5, Math.min(3.0, rawRate));
            utter.volume = 1.0;
            if (profile.voice) utter.voice = profile.voice;
            window.speechSynthesis.speak(utter);
            return true;
        } catch (e) {
            return false;
        }
    }

    // 劇情：阿睿看到鐵盤煙灰缸眼睛一亮的「WOW」。有 audio10.mp3 就播，沒有就用合成音效
    playWowVoice() {
        this.init();
        if (VoiceClips.play(this.wowLine.audio)) return;
        this.playSynthWow();
    }

    // 找不到 WOW 音檔時的備援：低沉俐落的大叔合成人聲「哇～嗚」+ 三聲亮晶晶的鈴音
    playSynthWow() {
        if (!this.ctx) return;
        try {
            const ctx = this.ctx;
            const now = ctx.currentTime;
            const dur = 0.46;

            const osc = ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(88, now);
            osc.frequency.linearRampToValueAtTime(162, now + 0.17);
            osc.frequency.exponentialRampToValueAtTime(75, now + dur);

            const out = ctx.createGain();
            out.gain.setValueAtTime(0.001, now);
            out.gain.linearRampToValueAtTime(0.36, now + 0.06);
            out.gain.setValueAtTime(0.36, now + 0.26);
            out.gain.exponentialRampToValueAtTime(0.001, now + dur);
            out.connect(ctx.destination);

            // 兩個低沉男聲共振峰：「ㄨ」→「ㄚ」→「ㄨ」
            [[220, 640, 230], [580, 980, 560]].forEach(([from, peak, to]) => {
                const f = ctx.createBiquadFilter();
                f.type = 'bandpass';
                f.Q.value = 4.5;
                f.frequency.setValueAtTime(from, now);
                f.frequency.linearRampToValueAtTime(peak, now + 0.17);
                f.frequency.linearRampToValueAtTime(to, now + dur);
                osc.connect(f);
                f.connect(out);
            });
            osc.start(now);
            osc.stop(now + dur + 0.02);

            [1318.5, 1760, 2637].forEach((freq, i) => {
                const t = now + 0.1 + i * 0.09;
                const ping = ctx.createOscillator();
                const g = ctx.createGain();
                ping.type = 'sine';
                ping.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(0.001, t);
                g.gain.linearRampToValueAtTime(0.11, t + 0.012);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
                ping.connect(g);
                g.connect(ctx.destination);
                ping.start(t);
                ping.stop(t + 0.4);
            });
        } catch (e) { }
    }

    // 黃金過癮區五連擊的爽叫：只抽一句畫面上要顯示的台詞（不播任何聲音）
    pickPleasureLine() {
        return this.drawLine('pleasure', this.pleasureLines).text;
    }

    playCoughWarning() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.21);
    }
}

const audioEngine = new StreetAudioEngine();

// 雙擊開檔（file://）時瀏覽器不准 WebGL 讀本機的圖檔和影片，改用 Canvas 繪圖 + <img> 載入（上線後照常用 WebGL）
const IS_LOCAL_FILE = location.protocol === 'file:';

/**
 * 封面影片 video/video.mp4（點菸 + 搖滾樂）：自己建 <video> 再交給 Phaser 當貼圖，
 * 播放、切場景都由這裡控制。
 */
const CoverVideo = {
    el: null,

    load() {
        if (this.el) return;
        const v = document.createElement('video');
        v.loop = true;
        v.playsInline = true;
        v.setAttribute('playsinline', '');
        v.preload = 'auto';
        // 找不到或格式不支援：當作沒有影片，封面改用原圖
        v.addEventListener('error', () => { if (this.el === v) this.el = null; });
        v.src = withVersion('./video/video.mp4');
        this.el = v;
        // 先靜音播著，讓手機先把影片載下來（iOS 不播放就不會下載）；有聲播放留給玩家點「開始」的當下
        v.muted = true;
        v.play().catch(() => { });
    },

    // 從頭有聲播放；必須在玩家點擊的當下呼叫才能有聲音（被瀏覽器擋下時改成靜音播放）
    // （不要用「音量 0 試播」偵測能否有聲自動播放：Chrome 把音量 0 當成靜音，會誤判成允許）
    start() {
        const v = this.el;
        if (!v) return false;
        v.currentTime = 0;
        v.volume = 1;
        v.muted = false;
        v.play().catch(() => {
            v.muted = true;
            v.play().catch(() => { });
        });
        return true;
    },

    stop() {
        if (this.el) this.el.pause();
    }
};

/**
 * 真人配音（audio/ 資料夾裡的 audioXX.mp3：燙嘴台詞 01~09、劇情 WOW 10，見 StreetAudioEngine 的台詞表）：放了就播，沒放就退回瀏覽器語音。
 * 上線時下載後交給 Web Audio 播（燙嘴發生在遊戲中途，不是點擊當下，手機上 <audio> 會被擋）；
 * 雙擊開檔（file://）讀不到檔案內容，改用 <audio> 播。
 */
const VoiceClips = {
    clips: {},
    activeNodes: new Set(),

    load(srcs) {
        srcs.forEach(src => {
            if (this.clips[src]) return;
            const clip = this.clips[src] = { ready: false };
            if (IS_LOCAL_FILE) {
                const a = new Audio();
                a.preload = 'auto';
                a.addEventListener('canplaythrough', () => { clip.ready = true; }, { once: true });
                a.src = withVersion(src);
                clip.el = a;
            } else {
                // 沒放檔案會 404：當作沒有配音（網址帶版本號，改版後一定抓新檔；clips 仍用原本的路徑當 key）
                fetch(withVersion(src))
                    .then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
                    .then(data => { clip.data = data; this.decode(clip); })
                    .catch(() => { });
            }
        });
    },

    // AudioContext 要等玩家點「開始」才建立，下載先完成的等建好再解碼
    decode(clip) {
        const ctx = audioEngine.ctx;
        if (!ctx || !clip.data) return;
        const data = clip.data;
        clip.data = null;
        ctx.decodeAudioData(data, buf => { clip.buffer = buf; clip.ready = true; }, () => { });
    },

    decodeAll() {
        Object.values(this.clips).forEach(clip => this.decode(clip));
    },

    has(src) {
        return !!(this.clips[src] && this.clips[src].ready);
    },

    play(src) {
        const clip = this.clips[src];
        if (!clip || !clip.ready) return false;
        if (clip.el) {
            clip.el.currentTime = 0;
            clip.el.play().catch(() => { });
        } else {
            if (!audioEngine.ctx || audioEngine.ctx.state !== 'running') return false;
            const node = audioEngine.ctx.createBufferSource();
            node.buffer = clip.buffer;
            node.connect(audioEngine.ctx.destination);
            this.activeNodes.add(node);
            node.onended = () => this.activeNodes.delete(node);
            node.start();
        }
        return true;
    },

    stopAll() {
        Object.values(this.clips).forEach(clip => {
            if (clip.el && !clip.el.paused) {
                clip.el.pause();
                clip.el.currentTime = 0;
            }
        });
        this.activeNodes.forEach(node => {
            try { node.stop(); } catch (e) { }
        });
        this.activeNodes.clear();
    }
};
