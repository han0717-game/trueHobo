/**
 * ============================================================================
 * 7. INITIALIZE PHASER 3 GAME
 * ============================================================================
 */
let phaserGame = null;
let adBlockDetected = false;

/**
 * 檢查有沒有新版：GitHub Pages 會把 index.html 快取 10 分鐘，玩家可能拿到舊的 index.html（連帶載入舊版號的檔案）。
 * 開啟時另外抓一次最新的 index.html（網址加時間戳、不走快取）比對 APP_VERSION，
 * 比較新就換到「?v=新版本號」的網址重新載入（新網址不會吃到任何快取）。
 */
function checkForNewVersion() {
    if (IS_LOCAL_FILE || !window.fetch) return;
    const params = new URLSearchParams(location.search);

    // 已經是新版：把網址上的 ?v= 收掉，玩家分享或加書籤時網址保持乾淨
    if (params.get('v') === APP_VERSION) {
        params.delete('v');
        const query = params.toString();
        history.replaceState(null, '', location.pathname + (query ? `?${query}` : '') + location.hash);
    }

    fetch(`${location.pathname}?vcheck=${Date.now()}`, { cache: 'no-store' })
        .then(r => (r.ok ? r.text() : Promise.reject(r.status)))
        .then(html => {
            const m = /APP_VERSION\s*=\s*'([^']+)'/.exec(html);
            const latest = m && m[1];
            if (!latest || latest === APP_VERSION) return;
            // 已經用新版號的網址重新載入過、拿到的還是舊版（CDN 還沒更新完）就不再重整，避免無限重整
            if (params.get('v') === latest) return;
            params.set('v', latest);
            location.replace(`${location.pathname}?${params}${location.hash}`);
        })
        .catch(() => { });
}

/**
 * 註冊 service worker（sw.js）。它不快取遊戲（一定要連網才能玩），只在開啟時沒網路顯示「無法連線」頁。
 * 網址帶 ?v=版本號：APP_VERSION 一改，瀏覽器就會換新版 sw.js。
 */
function registerServiceWorker() {
    if (IS_LOCAL_FILE || !('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
        navigator.serviceWorker.register(withVersion('./sw.js')).catch(() => { });
    });
}

/**
 * 停止目前所有聲音與封面影片（斷線、擋廣告阻擋、切到背景時共用）
 */
function silenceAllMedia() {
    audioEngine.setInhaleSound(false);
    VoiceClips.stopAll();
    if (audioEngine.ctx && audioEngine.ctx.state === 'running') {
        audioEngine.ctx.suspend().catch(() => { });
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    CoverVideo.stop();
}

/**
 * 玩到一半斷線：蓋上「無法連線」（index.html 的 #offline-overlay），遊戲、音效、封面影片全部停住；
 * 網路連回來就重新載入，從頭開始。
 */
function setupOfflineGuard() {
    const overlay = document.getElementById('offline-overlay');
    if (!overlay) return;
    const goOffline = () => {
        overlay.hidden = false;
        if (phaserGame) phaserGame.pause();
        silenceAllMedia();
    };
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', () => { if (!overlay.hidden) location.reload(); });
    if (navigator.onLine === false) goOffline();
}

/**
 * 切換分頁、滑回手機桌面或鎖定螢幕時自動暫停背景音樂與封面影片，回到前景（且未觸發斷線／擋廣告遮罩）時再恢復。
 */
function setupVisibilityGuard() {
    let wasCtxRunning = false;
    let wasVideoPlaying = false;

    const onHide = () => {
        wasCtxRunning = !!(audioEngine.ctx && audioEngine.ctx.state === 'running');
        wasVideoPlaying = !!(CoverVideo.el && !CoverVideo.el.paused);
        silenceAllMedia();
    };

    const onShow = () => {
        const offlineOverlay = document.getElementById('offline-overlay');
        if ((offlineOverlay && !offlineOverlay.hidden) || adBlockDetected) return;
        if (wasCtxRunning && audioEngine.ctx && audioEngine.ctx.state === 'suspended') {
            audioEngine.ctx.resume().catch(() => { });
        }
        if (wasVideoPlaying && CoverVideo.el) {
            CoverVideo.el.play().catch(() => { });
        }
        wasCtxRunning = false;
        wasVideoPlaying = false;
    };

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) onHide();
        else onShow();
    });
    window.addEventListener('pagehide', onHide);
}

/**
 * 底部固定橫幅廣告（468x60）：螢幕比 468px 窄時（手機直向）等比例縮小，避免左右被裁切，
 * 並同步更新 --ad-slot-h 讓 #game-wrapper 扣掉實際廣告高度，重新置中 Phaser 畫布。
 */
function setupAdBarLayout() {
    const AD_W = 468;
    const AD_H = 60;

    const refreshPhaserScale = () => {
        if (phaserGame && phaserGame.scale) {
            phaserGame.scale.getParentBounds();
            phaserGame.scale.refresh();
        }
    };

    const fitAdBar = () => {
        const adSlot = document.getElementById('ad-slot');
        if (!adSlot) return;
        const vw = document.documentElement.clientWidth || window.innerWidth;
        const scale = Math.min(1, vw / AD_W);
        adSlot.style.transform = scale < 1 ? `scale(${scale})` : '';
        document.documentElement.style.setProperty('--ad-slot-h', `${Math.ceil(AD_H * scale)}px`);
        refreshPhaserScale();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fitAdBar, { once: true });
    } else {
        fitAdBar();
    }
    window.addEventListener('resize', fitAdBar);

    const container = document.getElementById('phaser-container');
    if (container && window.ResizeObserver) {
        new ResizeObserver(refreshPhaserScale).observe(container);
    }

    return fitAdBar;
}

/**
 * 禁止開啟廣告遮蔽器：透過四層偵測（底部廣告腳本載入失敗、廣告網域連線測試、EasyList 誘餌元素、#ad-bar DOM 狀態）
 * 攔截擋廣告外掛、瀏覽器內建防護（Brave 等）與 DNS 擋廣告；確認非單純斷線後蓋上提示畫面並停止遊戲。
 */
function setupAdBlockGuard() {
    const overlay = document.getElementById('guard-overlay');
    if (!overlay) return;

    let bait = null;
    let checkTimer = null;

    const activateBlock = () => {
        if (adBlockDetected) return;
        adBlockDetected = true;
        if (checkTimer) {
            clearInterval(checkTimer);
            checkTimer = null;
        }
        overlay.hidden = false;
        const wrapper = document.getElementById('game-wrapper');
        if (wrapper) wrapper.style.display = 'none';
        if (phaserGame) {
            if (phaserGame.input) phaserGame.input.enabled = false;
            phaserGame.pause();
        }
        silenceAllMedia();
    };

    // 網路請求被擋時，先確認玩家本身有網路（真的斷線時交給 #offline-overlay，避免誤判）
    // 正式站優先 HEAD 同網域（快且不依賴第三方 CDN）；本機開檔或 localhost 則測 Phaser 所用的 jsDelivr CDN
    const confirmOnlineThenBlock = () => {
        if (adBlockDetected || navigator.onLine === false) return;
        if (!window.fetch) {
            activateBlock();
            return;
        }
        const isRemoteHttp = !IS_LOCAL_FILE && !/^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname);
        const pingUrl = isRemoteHttp
            ? `${location.pathname}?ping=${Date.now()}`
            : 'https://cdn.jsdelivr.net/npm/phaser@3.60.0/package.json';
        const pingOpts = isRemoteHttp
            ? { method: 'HEAD', cache: 'no-store' }
            : { method: 'HEAD', mode: 'no-cors', cache: 'no-store' };
        fetch(pingUrl, pingOpts)
            .then(r => {
                if ((!isRemoteHttp || r.ok || r.status > 0) && navigator.onLine !== false) activateBlock();
            })
            .catch(() => { });
    };

    // 1. 監聽底部實際廣告腳本（bauval.org）是否被攔截
    window.addEventListener('error', (e) => {
        const t = e && e.target;
        if (t && t.tagName === 'SCRIPT' && /bauval\.org/i.test(t.src || '')) {
            confirmOnlineThenBlock();
        }
    }, true);

    // 2. 建立擋廣告規則（EasyList 等）會自動隱藏的誘餌元素
    const ensureBait = () => {
        if (bait || !document.body) return;
        bait = document.createElement('div');
        bait.className = 'adsbox ad-banner ad-placement pub_300x250 textads banner-ads';
        bait.setAttribute('aria-hidden', 'true');
        bait.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:300px;height:250px;pointer-events:none;';
        bait.innerHTML = '&nbsp;';
        document.body.appendChild(bait);
    };

    const isHiddenByFilter = (el, minSize) => {
        if (!el || !document.body.contains(el)) return true;
        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.1) return true;
        if (el.offsetHeight < minSize || el.getBoundingClientRect().height < minSize) return true;
        return false;
    };

    // 3. 檢查誘餌元素與底部 #ad-bar / #ad-slot / 橫幅 iframe 是否被隱藏或移除
    const checkDomFilters = () => {
        if (adBlockDetected) return;
        ensureBait();
        if (bait && isHiddenByFilter(bait, 10)) {
            activateBlock();
            return;
        }
        const adBar = document.getElementById('ad-bar');
        const adSlot = document.getElementById('ad-slot');
        if (isHiddenByFilter(adBar, 10) || isHiddenByFilter(adSlot, 10)) {
            activateBlock();
            return;
        }
        const iframes = adSlot.querySelectorAll('iframe');
        for (let i = 0; i < iframes.length; i++) {
            const ifr = iframes[i];
            if (Number(ifr.getAttribute('width')) >= 100 && Number(ifr.getAttribute('height')) >= 30) {
                if (ifr.style.display !== 'none' && isHiddenByFilter(ifr, 10)) {
                    activateBlock();
                    return;
                }
            }
        }
    };

    // 4. 主動測試廣告網域連線（攔截 DNS 擋廣告、瀏覽器內建擋廣告與外掛網路規則）
    const probeAdNetwork = () => {
        if (adBlockDetected || !window.fetch || navigator.onLine === false) return;
        fetch(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?_=${Date.now()}`, {
            mode: 'no-cors',
            cache: 'no-store'
        }).catch(() => {
            confirmOnlineThenBlock();
        });
    };

    const startChecks = () => {
        ensureBait();
        // 等外掛樣式表注入後檢查，並持續定時巡檢（防止進遊戲後才開啟外掛或手動挑掉廣告列）
        setTimeout(checkDomFilters, 150);
        setTimeout(checkDomFilters, 800);
        checkTimer = setInterval(checkDomFilters, 2500);
        probeAdNetwork();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startChecks, { once: true });
    } else {
        startChecks();
    }
}

console.info(`街友本色 I - 煙屁股大作戰 v${APP_VERSION}`);
checkForNewVersion();
registerServiceWorker();
setupOfflineGuard();
setupAdBlockGuard();
setupVisibilityGuard();
const fitAdBar = setupAdBarLayout();

// DOM 就緒即啟動 Phaser，不必乾等底部第三方廣告 iframe 內部素材全部載完才顯示載入畫面
function bootGame() {
    fitAdBar();
    if (phaserGame || adBlockDetected) return;
    const config = {
        type: IS_LOCAL_FILE ? Phaser.CANVAS : Phaser.AUTO,
        // 本機開檔不能用 XHR 讀圖，改用 <img>
        loader: { imageLoadType: IS_LOCAL_FILE ? 'HTMLImageElement' : 'XHR' },
        parent: 'phaser-container',
        width: GAME_W * RENDER_SCALE,
        height: GAME_H * RENDER_SCALE,
        backgroundColor: '#080a0f',
        // 手機長壓抽菸時不要跳出系統長按選單（電腦版右鍵也一併關閉）
        disableContextMenu: true,
        scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH
        },
        scene: [BootScene, CoverScene, StoryScene, SelectButtScene, PlayScene, ResultScene]
    };

    phaserGame = new Phaser.Game(config);
    const offlineOverlay = document.getElementById('offline-overlay');
    if (offlineOverlay && !offlineOverlay.hidden) phaserGame.pause();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootGame, { once: true });
} else {
    bootGame();
}
window.addEventListener('load', fitAdBar, { once: true });
