/**
 * ============================================================================
 * 街友本色 II - 公園C位爭奪戰：遊戲資料
 * ============================================================================
 * 玩法（跟一代同一套手感）：壓住＝攤開佔位（囂張值上升）、放開＝縮起來裝無辜（囂張值下降）
 * - 驅離線（紅）：囂張值碰到就被趕走（＝一代的燙傷）。平常在 100，巡守員手電筒照過來時往下降。
 * - 擠位線（藍）：囂張值掉到線下太久，位子就被別人坐走（＝一代的菸癮發作）。有人來搶位時往上升。
 * - 理直氣壯區（金）：貼在驅離線下方，停在裡面分數最高（＝一代的黃金過癮區），會跟著驅離線一起移動。
 * 60 秒 = 一整晚（18:00 → 06:00），每 5 秒過一小時。
 * 誰會出現、什麼時候出現、一次來幾個人全部用抽籤（見 buildNightEvents、RIVAL_ODDS），每一晚都不一樣；
 * 只是不同時段比較常遇到不同的人（例如廣場舞阿姨多半在傍晚、太極團只會在 04:00 以後）。
 */

const NIGHT = { seconds: 60, startHour: 18, hours: 12 };
const SEC_PER_HOUR = NIGHT.seconds / NIGHT.hours;

/**
 * 過夜位子（越好的位子難度越高；名字諧音飯店，一代是諧音菸牌）
 * spreadRate / shrinkRate：壓住時囂張值每秒上升、放開時每秒下降多少
 * zoneWidth：理直氣壯區寬度（倍率越高越窄）
 * patrolCeil：巡邏時驅離線降到哪裡；rivalFloor：有人來搶位時擠位線升到哪裡；dawnFloor：晨運太極團來搶位時擠位線升到哪裡（比一般人兇）
 * eventGap：事件之間的平均空檔（秒，每次隨機 0.4 ~ 1.5 倍）；patrolBias：每次來的是巡邏的人的機率；pincerChance：巡邏和搶位同時來（夾擊）的機率
 * mapPos：公園地圖（img2）上那個位子的座標（540x960 遊戲座標）
 */
const PARK_SPOTS = [
    {
        id: 'wen_hua',
        name: '蚊華東方',
        subtitle: '涼亭外的破長椅，蚊子吃到飽',
        stars: '★☆☆☆☆',
        difficultyLabel: '簡單',
        badgeColor: '#2ecc71',
        spreadRate: 30,
        shrinkRate: 42,
        zoneWidth: 40,
        scoreMultiplier: 1.0,
        evictPenalty: 180,
        squeezePenalty: 130,
        patrolCeil: 62,
        rivalFloor: 38,
        dawnFloor: 50,
        eventGap: 4.2,
        patrolBias: 0.45,
        pincerChance: 0,
        mapPos: { x: 146, y: 222 },
        prop: 'pavilion',
        desc: '沒人要搶、巡邏也懶得來，攤開縮起來都慢慢的，新手首選。'
    },
    {
        id: 'xi_lai',
        name: '喜來凳',
        subtitle: '溜滑梯下的板凳，清晨會被小孩踩',
        stars: '★★☆☆☆',
        difficultyLabel: '適中',
        badgeColor: '#f1c40f',
        spreadRate: 39,
        shrinkRate: 45,
        zoneWidth: 32,
        scoreMultiplier: 1.6,
        evictPenalty: 290,
        squeezePenalty: 210,
        patrolCeil: 56,
        rivalFloor: 44,
        dawnFloor: 56,
        eventGap: 3.6,
        patrolBias: 0.5,
        pincerChance: 0.1,
        mapPos: { x: 408, y: 196 },
        prop: 'slide',
        desc: '位子普通、來的人也普通，事件開始變多，適合暖身練手感。'
    },
    {
        id: 'wc',
        name: 'W.C. 飯店',
        subtitle: '公廁旁的長椅，有燈有水有插座',
        stars: '★★★☆☆',
        difficultyLabel: '困難',
        badgeColor: '#e67e22',
        spreadRate: 50,
        shrinkRate: 49,
        zoneWidth: 24,
        scoreMultiplier: 2.6,
        evictPenalty: 480,
        squeezePenalty: 350,
        patrolCeil: 50,
        rivalFloor: 50,
        dawnFloor: 62,
        eventGap: 3.0,
        patrolBias: 0.4,
        pincerChance: 0.22,
        mapPos: { x: 454, y: 458 },
        prop: 'toilet',
        desc: '人來人往一直有人想坐過來，攤開的速度也明顯加快！'
    },
    {
        id: 'han_she',
        name: '寒舍挨罵',
        subtitle: '管理室門口，最乾最亮，但天天被罵',
        stars: '★★★★☆',
        difficultyLabel: '地獄',
        badgeColor: '#e74c3c',
        spreadRate: 62,
        shrinkRate: 53,
        zoneWidth: 18,
        scoreMultiplier: 4.0,
        evictPenalty: 740,
        squeezePenalty: 540,
        patrolCeil: 44,
        rivalFloor: 54,
        dawnFloor: 66,
        eventGap: 2.5,
        patrolBias: 0.65,
        pincerChance: 0.32,
        mapPos: { x: 122, y: 546 },
        prop: 'office',
        desc: '管理員就在門內，手電筒三不五時照過來，稍微攤開就被請走！'
    },
    {
        id: 'yuan_shan',
        name: '圓山大板凳',
        subtitle: '土地公廟屋簷下，全公園的 C 位',
        stars: '★★★★★',
        difficultyLabel: '傳說',
        badgeColor: '#c084fc',
        spreadRate: 75,
        shrinkRate: 58,
        zoneWidth: 14,
        scoreMultiplier: 6.0,
        evictPenalty: 1100,
        squeezePenalty: 820,
        patrolCeil: 40,
        rivalFloor: 58,
        dawnFloor: 70,
        eventGap: 2.1,
        patrolBias: 0.5,
        pincerChance: 0.42,
        mapPos: { x: 285, y: 368 },
        prop: 'temple',
        desc: '有屋頂有供品、灑水器噴不到！六倍暴利積分，但全公園都在搶！'
    }
];

// 高難度過癮區較窄、且巡邏頻繁壓低上限：依區域寬度與控溫難度給予補正，確保挑戰高難度位子真正划算且爽臉節奏一致
PARK_SPOTS.forEach(spot => {
    spot.streakComp = Math.sqrt(PARK_SPOTS[0].zoneWidth / spot.zoneWidth);
    spot.difficultyComp = 1 + (PARK_SPOTS[0].zoneWidth - spot.zoneWidth) * 0.016;
});

// 囂張值物理（單位：% 或秒）
const SPREAD = {
    start: 30,            // 開局的囂張值
    baseFloor: 12,        // 平常的擠位線
    idleGrace: 1.6,       // 平常縮在擠位線下多久，紙箱哥就趁機坐過來
    rivalGrace: 0.65,     // 有人來搶位時，掉到擠位線下的寬限
    scrambleGrace: 1.3,   // 灑水器停了大家衝回來搶位（大風吹）時的寬限
    lineSpeed: 42,        // 驅離線 / 擠位線每秒移動多少（略低於縮起速度，看到預告立即放開一定來得及閃過）
    minWindow: 15,        // 驅離線和擠位線之間至少留多寬（夾擊時才不會無解）
    zoneGap: 1,           // 理直氣壯區上緣比驅離線低多少
    stunSec: 1.25         // 被趕走 / 被擠走後多久才能再攤開
};

// 事件先預告（橫幅 + 計量表上的虛線預告線）多久，線才開始移動
const EVENT_WARN = 1.4;
// 自動灑水器：先噴水（驅離線壓到很低），停了以後大家衝回來搶位（擠位線升高）
const SPRINKLER = { spray: 2.8, scramble: 2.6, ceil: 24, chance: 0.7, hours: [23, 27.5], rush: [1, 2] };

// 理直氣壯區的加分倍數：每 0.3 秒重抽 x1.2 ~ x2.0（同一代的黃金過癮區）
const ZONE_BONUS = { min: 1.2, max: 2.0, rerollMs: 300 };

function rollZoneBonus() {
    const steps = Math.round((ZONE_BONUS.max - ZONE_BONUS.min) * 10);
    return Math.round((ZONE_BONUS.min * 10 + Phaser.Math.Between(0, steps))) / 10;
}

// 理直氣壯區再由下往上等分成幾段，越接近驅離線加分越多；畫面上不畫出來，讓玩家自己摸索
const ZONE_TIERS = [1.0, 1.2, 1.5, 2.0];

function zoneTierBonus(zoneMin, zoneMax, spread) {
    const t = (spread - zoneMin) / Math.max(1, zoneMax - zoneMin);
    const idx = Phaser.Math.Clamp(Math.floor(t * ZONE_TIERS.length), 0, ZONE_TIERS.length - 1);
    return ZONE_TIERS[idx];
}

// 好眠連擊：停在理直氣壯區每秒依 streakComp 補正累積 perSec 下，每滿 hits 下阿睿打呼露出爽臉（留 grace% 下緣點放緩衝）
const SLEEP_STREAK = { hits: 5, perSec: 3.4, grace: 3.5 };

// 每秒基本分（再乘上位子倍率、難度補正、舒適度、理直氣壯區倍數、連睡 Combo）
const SCORE_RATE = 19;

// 彩蛋：下棋阿伯掉的「屁死」（一代的菸屁股），點一下撿起來加分
const PISI_BONUS = { points: 180, life: 2.8, chances: [0.65, 0.25], window: [6, 52] };

/**
 * 公園裡的各路人馬
 * kind：ceiling = 壓低驅離線（要縮起來）、floor = 拉高擠位線（要攤開守住）
 * tex：程式畫的人物圖（comic-art.js 的 NPC_SPRITES）；warn：預告橫幅；hint：底部提示
 */
const NIGHT_CROWD = {
    patrol: {
        name: '巡守員', kind: 'ceiling', tex: 'npc-patrol', color: '#f87171',
        warn: '🔦 巡守員拿手電筒掃過來了！', hint: '🔦 手電筒在照！囂張值壓在紅線下！'
    },
    manager: {
        name: '公園管理員', kind: 'ceiling', tex: 'npc-manager', color: '#fca5a5',
        warn: '📋 管理員拿巡查板出來了，快縮起來！', hint: '📋 管理員在盯！囂張值壓在紅線下！'
    },
    auntie: {
        name: '廣場舞阿姨', kind: 'floor', tex: 'npc-auntie', color: '#f9a8d4',
        warn: '🔊 廣場舞阿姨拉著音響進場了！', hint: '🔊 阿姨在搶地盤！囂張值撐在藍線上！'
    },
    boxbro: {
        name: '宿敵紙箱哥', kind: 'floor', tex: 'npc-boxbro', color: '#93c5fd',
        warn: '📦 宿敵紙箱哥在旁邊繞來繞去…', hint: '📦 紙箱哥想坐過來！攤開守住！'
    },
    pigeons: {
        name: '鴿王阿伯', kind: 'floor', tex: 'npc-pigeons', color: '#93c5fd',
        warn: '🐦 鴿王阿伯撒飼料，鴿子大軍逼近！', hint: '🐦 鴿子要佔椅子了！攤開守住！'
    },
    couple: {
        name: '找暗處的情侶', kind: 'floor', tex: 'npc-couple', color: '#f9a8d4',
        warn: '💑 一對情侶在找暗一點的椅子…', hint: '💑 情侶想坐過來！攤開守住！'
    },
    drunk: {
        name: '醉漢', kind: 'floor', tex: 'npc-drunk', color: '#93c5fd',
        warn: '🍺 醉漢搖搖晃晃想躺下來！', hint: '🍺 醉漢要躺過來了！攤開守住！'
    },
    taichi: {
        name: '晨運太極團', kind: 'floor', tex: 'npc-taichi', color: '#fde68a',
        warn: '☯ 太極阿伯們來晨運，順便搶地盤！', hint: '☯ 太極團比誰都兇！囂張值撐在藍線上！'
    },
    sprinkler: {
        name: '自動灑水器', kind: 'ceiling', tex: null, color: '#7dd3fc',
        warn: '💦 喀喀喀…自動灑水器要噴了！', hint: '💦 灑水中！縮起來別被噴到！',
        scramble: '🌀 大風吹！灑水停了，大家衝回來搶位！', scrambleHint: '🌀 快攤開！搶回你的位子！'
    },
    complaint: {
        name: '路人', kind: 'ceiling', tex: null, color: '#f87171',
        warn: '📢 太囂張了，被路人檢舉！'
    }
};

const PATROL_ODDS = [
    { who: 'patrol', weight: 1.0, officeWeight: 0.55 },
    { who: 'manager', weight: 0.35, officeWeight: 1.45 }
];
const RIVAL_ODDS = [
    { who: 'auntie', peak: [18, 21.5], weight: 1.6, off: 0.1, count: [1, 2] },
    { who: 'couple', peak: [20, 25], weight: 1.0, off: 0.15 },
    { who: 'drunk', peak: [22, 28], weight: 1.0, off: 0.2 },
    { who: 'boxbro', peak: [18, 30], weight: 0.85, off: 0.85 },
    { who: 'pigeons', peak: [26, 30], weight: 1.0, off: 0.3 },
    { who: 'taichi', peak: [28, 30], weight: 2.2, off: 0, count: [1, 3] }
];

function hourAt(elapsed) {
    return NIGHT.startHour + elapsed / SEC_PER_HOUR;
}

function secondsAt(hour) {
    return (hour - NIGHT.startHour) * SEC_PER_HOUR;
}

function pickWeighted(items, weightOf) {
    const total = items.reduce((sum, it) => sum + weightOf(it), 0);
    let r = Math.random() * total;
    for (const it of items) {
        r -= weightOf(it);
        if (r < 0) return it;
    }
    return items[items.length - 1];
}

function randomCount(range) {
    return range ? Phaser.Math.Between(range[0], range[1]) : 1;
}

function pickRival(hour) {
    const r = pickWeighted(RIVAL_ODDS, o => (hour >= o.peak[0] && hour < o.peak[1] ? o.weight : o.off));
    return { who: r.who, count: randomCount(r.count) };
}

function pickPatrol(spot) {
    return pickWeighted(PATROL_ODDS, o => (spot.prop === 'office' ? o.officeWeight : o.weight)).who;
}

function buildNightEvents(spot) {
    const list = [];
    const rand = (a, b) => Phaser.Math.FloatBetween(a, b);
    const crowdEvent = (isPatrol, at, dur) => {
        if (isPatrol) return { type: 'patrol', who: pickPatrol(spot), count: 1, at, dur, state: 'pending' };
        const r = pickRival(hourAt(at + EVENT_WARN));
        return { type: 'rival', who: r.who, count: r.count, at, dur, state: 'pending' };
    };

    // 圓山大板凳在土地公廟屋簷下，灑水器噴不到；其他四個露天位子有機率啟動灑水器
    let quiet = null;
    if (spot.prop !== 'temple' && Math.random() < SPRINKLER.chance) {
        const at = rand(secondsAt(SPRINKLER.hours[0]), secondsAt(SPRINKLER.hours[1]));
        const dur = SPRINKLER.spray + SPRINKLER.scramble;
        list.push({ type: 'sprinkler', who: 'sprinkler', count: 0, at, dur, state: 'pending' });
        quiet = [at - 1, at + EVENT_WARN + dur + 1];
    }
    const hitsQuiet = (from, to) => !!quiet && from < quiet[1] && to > quiet[0];

    let t = rand(2.5, 5);
    while (t < NIGHT.seconds - EVENT_WARN - 1.5) {
        const dur = rand(2.4, 3.4);
        if (hitsQuiet(t, t + EVENT_WARN + dur)) {
            t = quiet[1] + rand(0, 1.5);
            continue;
        }
        const isPatrol = Math.random() < spot.patrolBias;
        list.push(crowdEvent(isPatrol, t, dur));
        if (Math.random() < spot.pincerChance) {
            const t2 = t + rand(0.9, 1.8);
            const d2 = Math.min(dur, NIGHT.seconds - t2 - EVENT_WARN);
            if (d2 > 1.6 && !hitsQuiet(t2, t2 + EVENT_WARN + d2)) list.push(crowdEvent(!isPatrol, t2, d2));
        }
        t += EVENT_WARN + dur + spot.eventGap * rand(0.4, 1.5);
    }
    return list.sort((a, b) => a.at - b.at);
}

// 結算稱號（分數由高到低，配合各難度倍率與占空曲線）
const RANKS = [
    {
        min: 18500, color: '#fbbf24',
        title: '【公園C位之王・街友本色】',
        quote: '「從黃昏睡到天亮，太極阿伯都要繞路，全公園尊稱阿睿一聲哥！」'
    },
    {
        min: 9500, color: '#4ade80',
        title: '【涼亭資深房客】',
        quote: '「攤得剛好、縮得及時，巡守員照了一整晚都抓不到把柄！」'
    },
    {
        min: 3200, color: '#38bdf8',
        title: '【長椅游擊隊】',
        quote: '「雖然被趕了幾次、罵了幾句台語，總算睡到一點覺。」'
    },
    {
        min: 0, color: '#9ca3af',
        title: '【被太極阿伯掃地出門的菜鳥】',
        quote: '「天還沒亮就被擠下椅子，阿睿在溜滑梯底下縮了一整晚…」'
    }
];

function rankFor(score) {
    return RANKS.find(r => score >= r.min) || RANKS[RANKS.length - 1];
}

// 開場劇情（對齊 images/1.jpg ~ 4.jpg 的實際焦點位置）
const STORY_SLIDES = [
    {
        img: 'img2',
        focus: { x: 270, y: 430 },
        title: '第一章：公園的規矩',
        text: '這座公園有一條不成文的規矩：\n每一處搶手的好位子，誰能撐到天亮就是誰的。'
    },
    {
        img: 'img1',
        focus: { x: 260, y: 555 },
        title: '第二章：C 位空出來了',
        text: '霸佔公園十年的阿土伯，昨天被女兒接回家了。\n他在長椅上留了一張紙箱：「給撐到天亮的人」'
    },
    {
        img: 'img3',
        focus: { x: 280, y: 615 },
        title: '第三章：寒流來襲',
        text: '偏偏今晚寒流來襲，各路人馬都在搶過夜好位，\n巡守員的手電筒，也比平常多照了好幾圈…'
    },
    {
        img: 'img4',
        focus: { x: 268, y: 420 },
        title: '第四章：躺平是一門技術',
        text: '攤太開會被趕走，縮太小會被擠走。\n阿睿拉了拉筋──躺平，也是需要技術的。'
    }
];

// Shared Game State
const GAME_STATE = {
    selectedSpot: PARK_SPOTS[1],
    lastResult: null
};

/**
 * ============================================================================
 * RENDER SETTINGS & ART CALIBRATION
 * ============================================================================
 */
const GAME_W = 540;
const GAME_H = 960;
const RENDER_SCALE = 2;
const ADD = Phaser.BlendModes.ADD;

const FONT_SERIF = '"Noto Serif", "Noto Serif TC", "Songti TC", "PMingLiU", serif';
const FONT_UI = FONT_SERIF;
const FONT_TITLE = FONT_SERIF;
const FONT_NUM = FONT_SERIF;
const INK = '#1c1917';
const PAPER = 0xf2e8cf;

(function patchTextResolution() {
    const factory = Phaser.GameObjects.GameObjectFactory.prototype;
    const createText = factory.text;
    factory.text = function (x, y, text, style) {
        return createText.call(this, x, y, text, { ...style, resolution: RENDER_SCALE });
    };
})();

const ART_RES = 2;

// 遊戲畫面的長椅：對齊五張實景公園石板地前景（y = 644 為椅面上緣，路人腳底在 GROUND_Y）
const BENCH = { x: 254, seatY: 644, len: 392 };
const GROUND_Y = 772;

// 阿睿與長椅整合手繪漫畫圖（images/pose-0.png ~ pose-3.png）：880x560（ART_RES=2 下邏輯尺寸 440x280），椅面在 y = seatY
const POSE_SPRITE = {
    w: 440,
    h: 280,
    seatY: 178,
    heads: [{ x: 134, y: 74 }, { x: 134, y: 56 }, { x: 130, y: 76 }, { x: 120, y: 114 }]
};
const POSE_NAMES = ['縮成一團', '乖乖坐著', '舒服半躺', '大字躺平'];

// 原圖與各場景關鍵燈光座標（540x960 遊戲座標，已對齊 images/*.jpg）
const ART_FX = {
    img0: {
        lanterns: [{ x: 312, y: 282, w: 22, h: 28, color: 0xff3b1f }, { x: 398, y: 276, w: 22, h: 28, color: 0xff3b1f }],
        lamp: { x: 206, y: 266 },
        bench: { x: 256, y: 558 },
        beam: { x: 512, y: 336 }
    },
    img1: {
        lanterns: [{ x: 74, y: 334, w: 18, h: 24, color: 0xff3b1f }, { x: 188, y: 356, w: 16, h: 22, color: 0xff3b1f }],
        lamp: { x: 392, y: 92 },
        taillight: { x: 468, y: 656 }
    },
    img2: {
        lamps: [{ x: 416, y: 76 }, { x: 285, y: 368 }, { x: 118, y: 562 }]
    },
    img3: {
        lanterns: [{ x: 247, y: 348, w: 42, h: 52, color: 0xff3b1f }, { x: 384, y: 358, w: 38, h: 48, color: 0xff3b1f }],
        treasure: { x: 285, y: 635 },
        beam: { x: 560, y: 460 }
    },
    img4: {
        lamp: { x: 360, y: 136 }
    },
    spots: {
        pavilion: { lamp: { x: 38, y: 414 } },
        slide: { lamp: { x: 58, y: 326 } },
        toilet: {
            lamp: { x: 46, y: 338 },
            neon: [{ x: 192, y: 516, w: 58, h: 96, color: 0xfef08a }, { x: 390, y: 534, w: 56, h: 88, color: 0xfde68a }]
        },
        office: {
            lamp: { x: 104, y: 344 },
            neon: [{ x: 360, y: 530, w: 92, h: 86, color: 0xfbbf24 }]
        },
        temple: {
            lamp: { x: 78, y: 314 },
            lanterns: [{ x: 226, y: 452, w: 28, h: 36, color: 0xff3b1f }, { x: 314, y: 452, w: 28, h: 36, color: 0xff3b1f }],
            censer: { x: 270, y: 545 }
        }
    }
};
