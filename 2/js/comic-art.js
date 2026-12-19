/**
 * ============================================================================
 * 街友本色 II：高細節台式重墨水彩漫畫角色、長椅與備援場景繪製器
 * ============================================================================
 * - 封面、劇情、地圖、反應特寫（img0~4, img9~10）與五個過夜位子實景底圖（spot-<prop>）
 *   優先使用 images/*.jpg 的手繪重墨水彩漫畫圖；載不到時才退回本檔的備援背景。
 * - 遊戲主畫面（PlayScene）上的互動式公園木條鐵鑄長椅（後層 stage-bench + 前景扶手 stage-bench-front）、
 *   阿睿的四種動態佔位姿勢（pose-0 ~ pose-3）與八種各路搶位／巡邏人物（npc-*），
 *   皆以雙倍解析度（ART_RES = 2）搭配粗細墨線、排線陰影（cross-hatching）、水彩漸層與服裝皺摺精細繪製。
 */

const ART_TEXT_SAMPLE = '給撐到天亮的人寒流特報快訊今晚報到平地低溫度各地公園長椅一位難求喀啦哼台灣香蕉特級品福德正神管理室公園巡查禁止躺臥乖乖有人勿擾金嗓王台啤LIVE';

const ART_COLORS = {
    ink: '#090b0f',
    skin: '#cfa080',
    skinShade: '#9e6f52',
    skinHi: '#e5bea2',
    hair: '#111317',
    beanie: '#414b43',
    beanieDark: '#2a322c',
    beanieHi: '#5b685d',
    parka: '#44573c',
    parkaDark: '#283523',
    parkaHi: '#627a56',
    patch: '#6e5038',
    shirt: '#262b30',
    jeans: '#2c4863',
    jeansDark: '#192b3d',
    jeansHi: '#476b8c',
    boot: '#5c412e',
    bootDark: '#362418',
    sock: '#9ca3af',
    card: '#ab804c',
    cardLight: '#c59b66',
    cardDark: '#75542d',
    wood: '#784e2f',
    woodDark: '#4a2e1a',
    woodHi: '#9e6b43',
    iron: '#1d2229',
    ironHi: '#4b5563'
};

function makeArtTexture(scene, key, w, h, res, draw) {
    if (scene.textures.exists(key)) return key;
    const canvasTex = scene.textures.createCanvas(key, Math.round(w * res), Math.round(h * res));
    const ctx = canvasTex.getContext();
    ctx.save();
    ctx.scale(res, res);
    draw(ctx, w, h);
    ctx.restore();
    canvasTex.refresh();
    return key;
}

// ------------------------------------------------------------------
// 漫畫墨線與水彩排線基礎筆刷
// ------------------------------------------------------------------
function tracePts(ctx, pts, close = true) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (close) ctx.closePath();
}

function inkPoly(ctx, pts, fill, strokeW = 2.8, hatch = null) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    tracePts(ctx, pts, true);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }
    if (hatch) {
        ctx.save();
        ctx.clip();
        drawHatching(ctx, hatch.x, hatch.y, hatch.w, hatch.h, hatch.step ?? 5, hatch.angle ?? -0.6, hatch.alpha ?? 0.24);
        ctx.restore();
        tracePts(ctx, pts, true);
    }
    if (strokeW > 0) {
        ctx.strokeStyle = ART_COLORS.ink;
        ctx.lineWidth = strokeW;
        ctx.stroke();
    }
    ctx.restore();
}

function drawHatching(ctx, x, y, w, h, step = 5, angle = -0.65, alpha = 0.25) {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(angle);
    ctx.strokeStyle = `rgba(8,10,14,${alpha})`;
    ctx.lineWidth = 1.05;
    const span = Math.hypot(w, h);
    for (let d = -span / 2; d <= span / 2; d += step) {
        ctx.beginPath();
        ctx.moveTo(d, -span / 2);
        ctx.lineTo(d, span / 2);
        ctx.stroke();
    }
    ctx.restore();
}

function inkFold(ctx, pts, width = 1.6, alpha = 0.72) {
    ctx.save();
    ctx.strokeStyle = `rgba(10,12,16,${alpha})`;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    tracePts(ctx, pts, false);
    ctx.stroke();
    ctx.restore();
}

function patchedSquare(ctx, cx, cy, w, h, rot = 0, color = ART_COLORS.patch) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.strokeStyle = ART_COLORS.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 2);
    ctx.fill();
    ctx.stroke();
    // 縫線針腳
    ctx.lineWidth = 1.2;
    for (let x = -w / 2 + 3; x <= w / 2 - 3; x += 4.5) {
        ctx.beginPath();
        ctx.moveTo(x, -h / 2 - 2); ctx.lineTo(x, -h / 2 + 2.5);
        ctx.moveTo(x, h / 2 - 2.5); ctx.lineTo(x, h / 2 + 2);
        ctx.stroke();
    }
    ctx.restore();
}

function denimRip(ctx, cx, cy, rx, ry, rot = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = ART_COLORS.skinShade;
    ctx.strokeStyle = '#93b4d4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 破洞橫向白棉線
    ctx.strokeStyle = 'rgba(235,240,246,0.85)';
    ctx.lineWidth = 1.1;
    for (let y = -ry + 2; y <= ry - 2; y += 2.6) {
        const span = Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))) * rx;
        ctx.beginPath();
        ctx.moveTo(-span, y);
        ctx.lineTo(span, y);
        ctx.stroke();
    }
    ctx.strokeStyle = ART_COLORS.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx + 0.8, ry + 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

const STAGE_BENCH_TEX = { w: 430, h: 240, seatY: 112 };

class ComicArtGenerator {
    static generateAllTextures(scene) {
        const W = GAME_W, H = GAME_H;
        makeArtTexture(scene, 'img0', W, H, 1, ctx => ComicArtGenerator.drawCover(ctx, W, H));
        makeArtTexture(scene, 'img1', W, H, 1, ctx => ComicArtGenerator.drawFarewell(ctx, W, H));
        makeArtTexture(scene, 'img2', W, H, 1, ctx => ComicArtGenerator.drawParkMap(ctx, W, H));
        makeArtTexture(scene, 'img3', W, H, 1, ctx => ComicArtGenerator.drawColdNight(ctx, W, H));
        makeArtTexture(scene, 'img4', W, H, 1, ctx => ComicArtGenerator.drawWarmup(ctx, W, H));

        // 遊戲主畫面獨立公園長椅備援貼圖（僅在手繪整合圖 pose-0.png 未載入時才產生）
        if (!scene.textures.exists('pose-0')) {
            makeArtTexture(scene, 'stage-bench', STAGE_BENCH_TEX.w, STAGE_BENCH_TEX.h, ART_RES, (ctx, w) => {
                ComicArtGenerator.drawDetailedBench(ctx, w / 2, STAGE_BENCH_TEX.seatY, BENCH.len, 'back');
            });
            makeArtTexture(scene, 'stage-bench-front', STAGE_BENCH_TEX.w, STAGE_BENCH_TEX.h, ART_RES, (ctx, w) => {
                ComicArtGenerator.drawDetailedBench(ctx, w / 2, STAGE_BENCH_TEX.seatY, BENCH.len, 'front');
            });
        }

        for (let i = 0; i < 4; i++) {
            makeArtTexture(scene, `pose-${i}`, POSE_SPRITE.w, POSE_SPRITE.h, ART_RES, ctx => ComicArtGenerator.drawPose(ctx, i));
        }
        Object.keys(NPC_SPRITES).forEach(name => {
            makeArtTexture(scene, `npc-${name}`, NPC_SIZE.w, NPC_SIZE.h, ART_RES, ctx => NPC_SPRITES[name].draw(ctx));
        });

        // 手電筒體積光束（多層柔邊錐光 + 空氣光束線條）
        makeArtTexture(scene, 'fx-beam', 420, 200, 1, (ctx, w, h) => {
            for (let i = 0; i < 7; i++) {
                const spread = (h / 2) * (1 - i * 0.12);
                const g = ctx.createLinearGradient(0, 0, w, 0);
                g.addColorStop(0, 'rgba(255,250,218,0.26)');
                g.addColorStop(0.55, 'rgba(255,242,190,0.11)');
                g.addColorStop(1, 'rgba(255,240,185,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(0, h / 2 - 4);
                ctx.lineTo(w, h / 2 - spread);
                ctx.lineTo(w, h / 2 + spread);
                ctx.lineTo(0, h / 2 + 4);
                ctx.closePath();
                ctx.fill();
            }
            ctx.strokeStyle = 'rgba(255,253,235,0.22)';
            ctx.lineWidth = 1.5;
            [-0.28, -0.1, 0.12, 0.3].forEach(k => {
                ctx.beginPath();
                ctx.moveTo(8, h / 2);
                ctx.lineTo(w * 0.88, h / 2 + h * k);
                ctx.stroke();
            });
        });

        // 灑水器的水滴
        makeArtTexture(scene, 'fx-drop', 6, 16, 2, (ctx, w, h) => {
            const g = ctx.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, 'rgba(186,230,253,0)');
            g.addColorStop(1, 'rgba(224,242,254,0.95)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    // 各位子的遊戲背景：優先用實景手繪漫畫圖 spot-<prop>，載不到才退回程式備援圖
    static spotBackdropKey(scene, spot) {
        const realKey = `spot-${spot.prop}`;
        if (scene.textures.exists(realKey)) return realKey;
        return makeArtTexture(scene, `bg-${spot.id}`, GAME_W, GAME_H, 1, (ctx, W, H) => ComicArtGenerator.drawSpotBackdrop(ctx, W, H, spot));
    }

    // ------------------------------------------------------------------
    // 高細節台灣公園木條鑄鐵長椅（後層本體 + 前層鑄鐵捲花扶手）
    // ------------------------------------------------------------------
    static drawDetailedBench(ctx, cx, seatY, len, layer = 'all') {
        const L = cx - len / 2;
        const R = cx + len / 2;
        const legL = L + 24;
        const legR = R - 24;
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        if (layer === 'all' || layer === 'back') {
            // 1. 潮濕石板地接觸濃影 + 水窪木色微弱倒影
            const sh = ctx.createRadialGradient(cx, seatY + 86, 18, cx, seatY + 86, len * 0.56);
            sh.addColorStop(0, 'rgba(3,5,9,0.78)');
            sh.addColorStop(0.68, 'rgba(4,6,11,0.45)');
            sh.addColorStop(1, 'rgba(4,6,11,0)');
            ctx.fillStyle = sh;
            ctx.beginPath();
            ctx.ellipse(cx, seatY + 86, len * 0.55, 22, 0, 0, Math.PI * 2);
            ctx.fill();

            const refl = ctx.createLinearGradient(0, seatY + 78, 0, seatY + 114);
            refl.addColorStop(0, 'rgba(180,125,70,0.16)');
            refl.addColorStop(1, 'rgba(180,125,70,0)');
            ctx.fillStyle = refl;
            ctx.fillRect(L + 16, seatY + 80, len - 32, 28);

            // 2. 後排鑄鐵支架與椅背豎骨
            [legL + 8, cx, legR - 8].forEach((bx, idx) => {
                inkPoly(ctx, [
                    [bx - 5, seatY - 82],
                    [bx + 5, seatY - 82],
                    [bx + 7, seatY + (idx === 1 ? 8 : 74)],
                    [bx - 6, seatY + (idx === 1 ? 8 : 74)]
                ], '#171b21', 2.6);
                ctx.strokeStyle = 'rgba(148,163,184,0.28)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(bx - 3, seatY - 78);
                ctx.lineTo(bx - 3, seatY - 6);
                ctx.stroke();
            });

            // 斜撐鐵條
            ctx.strokeStyle = '#15191f';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(legL + 10, seatY + 34); ctx.lineTo(legL + 58, seatY + 6);
            ctx.moveTo(legR - 10, seatY + 34); ctx.lineTo(legR - 58, seatY + 6);
            ctx.stroke();

            // 3. 三條厚實舊木椅背板（帶木紋、裂痕、排線暗面、路燈暖邊光與鉚釘）
            const drawPlank = (x, y, w, h, tilt = 0, seed = 1) => {
                const g = ctx.createLinearGradient(0, y, 0, y + h);
                g.addColorStop(0, '#9b6840');
                g.addColorStop(0.35, '#7c5030');
                g.addColorStop(1, '#4c2f1b');
                inkPoly(ctx, [
                    [x + tilt, y],
                    [x + w - tilt, y],
                    [x + w, y + h],
                    [x, y + h]
                ], g, 2.8, { x, y: y + h * 0.45, w, h: h * 0.55, step: 5.5, alpha: 0.26 });

                // 上緣暖色反光
                ctx.fillStyle = 'rgba(255,222,168,0.24)';
                ctx.fillRect(x + 4, y + 1.5, w - 8, 2.5);

                // 木節與木紋細線
                ctx.strokeStyle = 'rgba(32,18,8,0.48)';
                ctx.lineWidth = 1.1;
                for (let k = 0; k < 4; k++) {
                    const gy = y + 4 + ((k * 4.3 + seed * 2) % (h - 6));
                    ctx.beginPath();
                    ctx.moveTo(x + 8, gy);
                    ctx.bezierCurveTo(x + w * 0.33, gy + (k % 2 ? 2.2 : -2), x + w * 0.68, gy + (k % 2 ? -1.8 : 2), x + w - 8, gy);
                    ctx.stroke();
                }
                const knotX = x + ((seed * 73) % (w - 90)) + 45;
                ctx.beginPath();
                ctx.ellipse(knotX, y + h * 0.52, 7, 2.6, 0.08, 0, Math.PI * 2);
                ctx.stroke();

                // 固定圓頭鐵螺栓
                [legL + 8, cx, legR - 8].forEach(rx => {
                    ctx.fillStyle = '#272c35';
                    ctx.strokeStyle = ART_COLORS.ink;
                    ctx.lineWidth = 1.4;
                    ctx.beginPath();
                    ctx.arc(rx, y + h / 2, 2.3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                });
            };

            drawPlank(L + 4, seatY - 78, len - 8, 17, 2, 1);
            drawPlank(L + 2, seatY - 56, len - 4, 17, 1, 2);
            drawPlank(L, seatY - 34, len, 17, 0, 3);

            // 4. 透視椅面（兩塊深淺木條 + 前緣厚木板立面）
            const seatBack = L + 10;
            const seatBackW = len - 20;
            inkPoly(ctx, [
                [seatBack, seatY - 14],
                [seatBack + seatBackW, seatY - 14],
                [L + len - 4, seatY - 6],
                [L + 4, seatY - 6]
            ], '#7d5232', 2.4);
            inkPoly(ctx, [
                [L + 4, seatY - 6],
                [R - 4, seatY - 6],
                [R + 2, seatY + 2],
                [L - 2, seatY + 2]
            ], '#9e6a42', 2.6);
            // 椅面立面前緣
            drawPlank(L - 2, seatY + 2, len + 4, 13, 0, 5);

            // 5. 前排左右鑄鐵彎曲椅腳（椅面以下）
            [legL, legR].forEach((lx, sideIdx) => {
                const dir = sideIdx === 0 ? -1 : 1;
                inkPoly(ctx, [
                    [lx - 7, seatY + 8],
                    [lx + 7, seatY + 8],
                    [lx + 7 + dir * 10, seatY + 84],
                    [lx - 7 + dir * 10, seatY + 84]
                ], '#20262e', 3.0);
                // 椅腳底盤
                inkPoly(ctx, [
                    [lx - 13 + dir * 10, seatY + 82],
                    [lx + 13 + dir * 10, seatY + 82],
                    [lx + 15 + dir * 10, seatY + 88],
                    [lx - 15 + dir * 10, seatY + 88]
                ], '#14181e', 2.5);
                // 鑄鐵冷色反光邊
                ctx.strokeStyle = 'rgba(186,205,228,0.34)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(lx - 4, seatY + 12);
                ctx.lineTo(lx - 4 + dir * 9, seatY + 80);
                ctx.stroke();
            });
        }

        if (layer === 'all' || layer === 'front') {
            // 6. 前景左右鑄鐵古典捲花扶手（覆蓋在阿睿外側，營造真實立體包覆感）
            [[legL, -1], [legR, 1]].forEach(([lx, dir]) => {
                ctx.save();
                ctx.strokeStyle = ART_COLORS.ink;
                ctx.lineWidth = 9.5;
                ctx.beginPath();
                ctx.moveTo(lx - dir * 4, seatY - 46);
                ctx.bezierCurveTo(lx + dir * 14, seatY - 48, lx + dir * 20, seatY - 26, lx + dir * 8, seatY + 4);
                ctx.stroke();

                ctx.strokeStyle = '#262d37';
                ctx.lineWidth = 4.8;
                ctx.stroke();

                ctx.strokeStyle = 'rgba(226,232,240,0.35)';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(lx - dir * 3, seatY - 47);
                ctx.bezierCurveTo(lx + dir * 13, seatY - 48, lx + dir * 17, seatY - 30, lx + dir * 8, seatY - 4);
                ctx.stroke();

                // 捲花渦卷圓頭
                ctx.fillStyle = '#262d37';
                ctx.strokeStyle = ART_COLORS.ink;
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.arc(lx + dir * 10, seatY - 32, 6.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#64748b';
                ctx.beginPath();
                ctx.arc(lx + dir * 10, seatY - 32, 2.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
        }

        ctx.restore();
    }

    // ------------------------------------------------------------------
    // 阿睿寫實漫畫角色元件（重墨線條、五官鬍渣、亂髮毛帽、補丁軍綠大衣、破洞牛仔褲）
    // ------------------------------------------------------------------
    static ruiHead(ctx, x, y, r, rot, mood) {
        const C = ART_COLORS;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // 後腦與頸側凌亂黑長髮
        inkPoly(ctx, [
            [-r * 0.95, -r * 0.2],
            [-r * 1.28, r * 0.45],
            [-r * 1.15, r * 1.25],
            [-r * 0.72, r * 0.95],
            [-r * 0.52, r * 1.28],
            [-r * 0.15, r * 0.75]
        ], C.hair, 2.2);

        // 脖子與鎖骨陰影
        inkPoly(ctx, [
            [-r * 0.42, r * 0.55],
            [r * 0.25, r * 0.62],
            [r * 0.18, r * 1.18],
            [-r * 0.52, r * 1.12]
        ], C.skinShade, 2.2);

        // 臉部立體輪廓（額頭、顴骨、下巴）
        const faceGrad = ctx.createLinearGradient(-r, -r, r, r);
        faceGrad.addColorStop(0, C.skinShade);
        faceGrad.addColorStop(0.55, C.skin);
        faceGrad.addColorStop(1, C.skinHi);
        inkPoly(ctx, [
            [-r * 0.78, -r * 0.52],
            [r * 0.76, -r * 0.54],
            [r * 0.92, -r * 0.08],
            [r * 0.88, r * 0.46],
            [r * 0.52, r * 0.98],
            [r * 0.05, r * 1.02],
            [-r * 0.58, r * 0.74],
            [-r * 0.82, r * 0.18]
        ], faceGrad, 2.5);

        // 挺鼻與鼻翼
        inkPoly(ctx, [
            [r * 0.74, -r * 0.18],
            [r * 1.18, r * 0.16],
            [r * 0.82, r * 0.29]
        ], C.skinHi, 2.2);

        // 下巴與嘴周青黑鬍渣（底色 + 密點短線）
        ctx.fillStyle = 'rgba(20,23,28,0.34)';
        ctx.beginPath();
        ctx.moveTo(-r * 0.36, r * 0.32);
        ctx.quadraticCurveTo(r * 0.45, r * 0.18, r * 0.88, r * 0.34);
        ctx.lineTo(r * 0.54, r * 0.96);
        ctx.lineTo(r * 0.02, r * 1.0);
        ctx.lineTo(-r * 0.48, r * 0.7);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(15,17,22,0.65)';
        ctx.lineWidth = 1.1;
        [[-0.22, 0.58], [-0.05, 0.75], [0.16, 0.84], [0.38, 0.82], [0.56, 0.7], [0.32, 0.34], [0.55, 0.35], [0.7, 0.38]].forEach(([sx, sy]) => {
            ctx.beginPath();
            ctx.moveTo(r * sx, r * sy);
            ctx.lineTo(r * sx + 1.5, r * sy + 2.5);
            ctx.stroke();
        });

        // 顴骨消瘦排線與眼袋紋
        inkFold(ctx, [[r * 0.05, r * 0.16], [r * 0.32, r * 0.34]], 1.2, 0.45);
        inkFold(ctx, [[r * 0.25, -r * 0.02], [r * 0.58, r * 0.02]], 1.1, 0.45);

        // 濃黑眉毛與表情五官
        ctx.fillStyle = C.hair;
        ctx.beginPath();
        ctx.moveTo(r * 0.14, -r * 0.36);
        ctx.lineTo(r * 0.76, -r * 0.44);
        ctx.lineTo(r * 0.74, -r * 0.28);
        ctx.lineTo(r * 0.16, -r * 0.24);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.1;
        if (mood === 'open') {
            // 警覺半睜死魚眼
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.ellipse(r * 0.46, -r * 0.15, r * 0.23, r * 0.14, -0.05, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#111827';
            ctx.beginPath();
            ctx.arc(r * 0.54, -r * 0.15, r * 0.09, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(r * 0.58, -r * 0.18, r * 0.035, 0, Math.PI * 2);
            ctx.fill();
            // 抿嘴
            inkFold(ctx, [[r * 0.36, r * 0.54], [r * 0.76, r * 0.5]], 2.1, 0.9);
        } else if (mood === 'shiver') {
            // 冷到緊閉雙眼 + 咬牙發抖
            inkFold(ctx, [[r * 0.24, -r * 0.2], [r * 0.64, -r * 0.14], [r * 0.28, -r * 0.06]], 2.1, 0.95);
            ctx.fillStyle = '#f8fafc';
            inkPoly(ctx, [[r * 0.32, r * 0.48], [r * 0.76, r * 0.46], [r * 0.72, r * 0.64], [r * 0.34, r * 0.62]], '#f8fafc', 1.8);
            inkFold(ctx, [[r * 0.46, r * 0.47], [r * 0.46, r * 0.63]], 1.1, 0.8);
            inkFold(ctx, [[r * 0.6, r * 0.47], [r * 0.6, r * 0.63]], 1.1, 0.8);
        } else if (mood === 'smile') {
            // 大字熟睡爽笑 + 鼻涕泡/白牙
            ctx.beginPath();
            ctx.arc(r * 0.46, -r * 0.14, r * 0.21, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
            inkPoly(ctx, [
                [r * 0.28, r * 0.46],
                [r * 0.8, r * 0.42],
                [r * 0.7, r * 0.74],
                [r * 0.36, r * 0.68]
            ], '#fef9c3', 2.0);
            // 熟睡小鼻涕泡
            ctx.fillStyle = 'rgba(224,242,254,0.78)';
            ctx.strokeStyle = 'rgba(30,41,59,0.75)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(r * 1.14, r * 0.28, r * 0.22, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(r * 1.08, r * 0.2, r * 0.06, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // 放鬆閉目養神
            ctx.beginPath();
            ctx.arc(r * 0.46, -r * 0.18, r * 0.21, 0.15 * Math.PI, 0.85 * Math.PI);
            ctx.stroke();
            inkFold(ctx, [[r * 0.36, r * 0.52], [r * 0.6, r * 0.56], [r * 0.78, r * 0.48]], 2.0, 0.9);
        }

        // 鬢角散落髮絲（蓋在臉頰旁，貼近一代原畫造型）
        inkPoly(ctx, [
            [-r * 0.34, -r * 0.36],
            [-r * 0.02, -r * 0.32],
            [-r * 0.16, r * 0.55],
            [-r * 0.46, r * 0.82],
            [-r * 0.52, r * 0.18]
        ], C.hair, 1.8);

        // 軍綠灰針織羅紋毛帽（帽頂 + 反摺羅紋帽簷）
        const hatGrad = ctx.createLinearGradient(0, -r * 1.4, 0, -r * 0.2);
        hatGrad.addColorStop(0, C.beanieHi);
        hatGrad.addColorStop(0.65, C.beanie);
        hatGrad.addColorStop(1, C.beanieDark);
        inkPoly(ctx, [
            [-r * 1.04, -r * 0.35],
            [-r * 0.94, -r * 0.98],
            [-r * 0.38, -r * 1.32],
            [r * 0.42, -r * 1.24],
            [r * 0.88, -r * 0.82],
            [r * 0.96, -r * 0.36]
        ], hatGrad, 2.5);

        // 反摺帽簷 + 針織直線紋理
        inkPoly(ctx, [
            [-r * 1.1, -r * 0.54],
            [r * 1.02, -r * 0.52],
            [r * 1.0, -r * 0.2],
            [-r * 1.06, -r * 0.22]
        ], C.beanie, 2.5);
        ctx.strokeStyle = 'rgba(12,15,14,0.55)';
        ctx.lineWidth = 1.2;
        for (let hx = -r * 0.88; hx <= r * 0.86; hx += r * 0.24) {
            ctx.beginPath();
            ctx.moveTo(hx, -r * 0.5);
            ctx.lineTo(hx - 1, -r * 0.23);
            ctx.stroke();
        }
        ctx.restore();
    }

    static hand(ctx, x, y, r = 6.5, rot = 0, color = ART_COLORS.skin) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        inkPoly(ctx, [
            [-r * 0.9, -r * 0.55],
            [r * 0.85, -r * 0.65],
            [r * 1.1, r * 0.15],
            [r * 0.65, r * 0.8],
            [-r * 0.75, r * 0.7]
        ], color, 2.2);
        inkFold(ctx, [[r * 0.15, -r * 0.3], [r * 0.8, -r * 0.25]], 1.1, 0.6);
        inkFold(ctx, [[r * 0.15, r * 0.15], [r * 0.82, r * 0.18]], 1.1, 0.6);
        ctx.restore();
    }

    static boot(ctx, x, y, rot = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        const g = ctx.createLinearGradient(0, -14, 0, 10);
        g.addColorStop(0, '#78563d');
        g.addColorStop(0.6, ART_COLORS.boot);
        g.addColorStop(1, ART_COLORS.bootDark);
        // 舊皮靴筒與鞋頭
        inkPoly(ctx, [
            [-13, -15], [-1, -15], [2, -5], [19, -2], [22, 4], [20, 9], [-13, 9]
        ], g, 2.5);
        // 厚橡膠鞋底齒紋
        inkPoly(ctx, [[-14, 6], [21, 6], [21, 11], [-14, 11]], '#1c1917', 2.2);
        // 鞋帶與折痕
        ctx.strokeStyle = '#d6c7b2';
        ctx.lineWidth = 1.3;
        [[-2, -9], [2, -6], [6, -4]].forEach(([lx, ly]) => {
            ctx.beginPath(); ctx.moveTo(lx, ly - 2.5); ctx.lineTo(lx + 3, ly + 1.5); ctx.stroke();
        });
        ctx.restore();
    }

    static sockFoot(ctx, x, y, rot = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        inkPoly(ctx, [
            [-12, -8], [4, -7], [16, -4], [18, 4], [6, 8], [-12, 7]
        ], '#94a3b8', 2.4);
        // 襪口條紋
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-7, -7); ctx.lineTo(-7, 7);
        ctx.moveTo(-3, -7); ctx.lineTo(-3, 7);
        ctx.stroke();
        // 破洞露出的大拇趾
        ctx.fillStyle = ART_COLORS.skin;
        ctx.strokeStyle = ART_COLORS.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(16, -1, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    // 經典台灣茄芷袋（紅白藍綠編織網袋 + 黑包邊與雙提把）
    static bag(ctx, x, y, w, h, rot = 0) {
        const stripes = ['#dc2626', '#f5f5f0', '#1d4ed8', '#f5f5f0', '#15803d', '#f5f5f0'];
        ctx.save();
        ctx.translate(x + w / 2, y + h / 2);
        ctx.rotate(rot);
        const ox = -w / 2, oy = -h / 2;
        ctx.strokeStyle = ART_COLORS.ink;
        ctx.lineWidth = 3;
        // 雙提把
        ctx.beginPath();
        ctx.ellipse(ox + w * 0.34, oy + 2, w * 0.15, h * 0.28, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(ox + w * 0.66, oy + 2, w * 0.15, h * 0.28, 0, Math.PI, Math.PI * 2);
        ctx.stroke();

        // 鼓鼓的袋身
        ctx.beginPath();
        ctx.moveTo(ox + 3, oy);
        ctx.quadraticCurveTo(0, oy + 2, ox + w - 3, oy);
        ctx.quadraticCurveTo(ox + w + 4, 0, ox + w - 2, oy + h);
        ctx.quadraticCurveTo(0, oy + h + 3, ox + 2, oy + h);
        ctx.quadraticCurveTo(ox - 4, 0, ox + 3, oy);
        ctx.closePath();
        ctx.save();
        ctx.clip();
        const sw = (w + 10) / 9;
        for (let i = 0; i < 10; i++) {
            ctx.fillStyle = stripes[i % stripes.length];
            ctx.fillRect(ox - 5 + i * sw, oy - 4, sw + 0.5, h + 10);
        }
        // 編織網格與底部暗影
        drawHatching(ctx, ox, oy + h * 0.45, w, h * 0.6, 5, 0.5, 0.22);
        const sh = ctx.createLinearGradient(0, oy, 0, oy + h);
        sh.addColorStop(0, 'rgba(255,255,255,0.14)');
        sh.addColorStop(0.6, 'rgba(0,0,0,0)');
        sh.addColorStop(1, 'rgba(0,0,0,0.38)');
        ctx.fillStyle = sh;
        ctx.fillRect(ox - 5, oy - 4, w + 10, h + 10);
        ctx.restore();
        ctx.lineWidth = 2.6;
        ctx.stroke();
        // 黑色布滾邊袋口
        ctx.fillStyle = '#18181b';
        ctx.fillRect(ox + 1, oy - 1, w - 2, 4);
        ctx.restore();
    }

    // 瓦楞水果紙箱墊（帶膠帶、折線、瓦楞切面與「台灣香蕉」印刷）
    static cardboard(ctx, cx, cy, w, h, rot = 0, label = true) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
        g.addColorStop(0, ART_COLORS.cardLight);
        g.addColorStop(0.55, ART_COLORS.card);
        g.addColorStop(1, ART_COLORS.cardDark);
        inkPoly(ctx, [
            [-w / 2, -h / 2],
            [w / 2, -h / 2],
            [w / 2 + (h < 18 ? 3 : 0), h / 2],
            [-w / 2 - (h < 18 ? 3 : 0), h / 2]
        ], g, 2.4);

        // 封箱膠帶與折痕線
        ctx.strokeStyle = 'rgba(72,46,20,0.75)';
        ctx.lineWidth = 1.4;
        if (w > h * 2.4) {
            // 鋪平在長椅上的厚瓦楞紙板：畫出瓦楞波浪切邊與折翼接縫
            [-0.28, 0.04, 0.32].forEach(t => {
                ctx.beginPath();
                ctx.moveTo(w * t, -h / 2 + 1);
                ctx.lineTo(w * t - 4, h / 2 - 1);
                ctx.stroke();
            });
            ctx.fillStyle = 'rgba(218,182,120,0.55)';
            ctx.fillRect(-16, -h / 2 + 1, 32, Math.max(2, h - 2));
        } else {
            ctx.fillStyle = 'rgba(214,178,116,0.52)';
            ctx.fillRect(-w / 2 + 2, -3, w - 4, 6);
            ctx.beginPath();
            ctx.moveTo(-w / 2 + 2, 0);
            ctx.lineTo(w / 2 - 2, 0);
            ctx.stroke();
            if (label && Math.max(w, h) > 54 && Math.min(w, h) > 24) {
                ctx.strokeStyle = 'rgba(22,101,52,0.75)';
                ctx.lineWidth = 1.6;
                ctx.strokeRect(-w * 0.38, -h * 0.34, w * 0.76, h * 0.68);
                ctx.fillStyle = 'rgba(20,83,45,0.85)';
                ctx.font = `900 ${Math.round(Math.min(w, h) * 0.24)}px ${FONT_SERIF}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('台灣香蕉', 0, 1);
            }
        }
        ctx.restore();
    }

    // 雕塑立體衣袖 / 褲管（起點寬度 w0 → 關節 w1 → 末端 w2，帶皺摺與排線，徹底告別火柴人粗線）
    static sculptedSegment(ctx, p0, p1, w0, w1, fill, darkFill) {
        const dx = p1[0] - p0[0];
        const dy = p1[1] - p0[1];
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        const mx = (p0[0] + p1[0]) / 2 + nx * 1.5;
        const my = (p0[1] + p1[1]) / 2 + ny * 1.5;
        const wm = (w0 + w1) * 0.53;
        const g = ctx.createLinearGradient(p0[0] + nx * w0, p0[1] + ny * w0, p0[0] - nx * w0, p0[1] - ny * w0);
        g.addColorStop(0, fill);
        g.addColorStop(0.68, fill);
        g.addColorStop(1, darkFill || ART_COLORS.ink);
        const pts = [
            [p0[0] + nx * w0 * 0.5, p0[1] + ny * w0 * 0.5],
            [mx + nx * wm * 0.5, my + ny * wm * 0.5],
            [p1[0] + nx * w1 * 0.5, p1[1] + ny * w1 * 0.5],
            [p1[0] - nx * w1 * 0.5, p1[1] - ny * w1 * 0.5],
            [mx - nx * wm * 0.5, my - ny * wm * 0.5],
            [p0[0] - nx * w0 * 0.5, p0[1] - ny * w0 * 0.5]
        ];
        inkPoly(ctx, pts, g, 2.5);
        // 關節皺摺墨線
        inkFold(ctx, [
            [mx - nx * wm * 0.35, my - ny * wm * 0.35],
            [mx + nx * wm * 0.12 + dx * 0.06, my + ny * wm * 0.12 + dy * 0.06]
        ], 1.4, 0.55);
    }

    // ------------------------------------------------------------------
    // 阿睿的四種佔位姿勢（透明底；椅面在 y = POSE_SPRITE.seatY = 206，長椅 x = 56 ~ 404）
    // ------------------------------------------------------------------
    static drawPose(ctx, pose) {
        const C = ART_COLORS;
        const A = ComicArtGenerator;
        const SY = POSE_SPRITE.seatY; // 206

        if (pose === 0) {
            // 【0. 縮成一團】冷到縮在長椅左角抱膝發抖，家當緊緊收在身旁
            A.cardboard(ctx, 266, SY - 48, 44, 98, -0.13, true);
            A.bag(ctx, 184, SY - 44, 54, 42, 0.04);

            // 臀部下的小塊折疊紙板
            A.cardboard(ctx, 130, SY - 3, 96, 8, 0, false);

            // 後側小腿與破舊皮靴
            A.sculptedSegment(ctx, [152, SY - 56], [148, SY - 10], 22, 18, C.jeansDark, '#101c28');
            A.boot(ctx, 152, SY - 6, 0.06);

            // 拱起縮緊的軍綠連帽大衣軀幹 + 連帽領口
            const parkaGrad = ctx.createLinearGradient(82, SY - 96, 156, SY);
            parkaGrad.addColorStop(0, C.parkaHi);
            parkaGrad.addColorStop(0.55, C.parka);
            parkaGrad.addColorStop(1, C.parkaDark);
            inkPoly(ctx, [
                [88, SY - 16],
                [82, SY - 64],
                [98, SY - 96],
                [134, SY - 92],
                [150, SY - 52],
                [142, SY - 6],
                [98, SY - 4]
            ], parkaGrad, 2.8, { x: 82, y: SY - 48, w: 66, h: 46, step: 5, alpha: 0.28 });
            // 連帽皺摺
            inkPoly(ctx, [[90, SY - 88], [108, SY - 106], [128, SY - 96], [112, SY - 78]], C.parka, 2.4);
            patchedSquare(ctx, 102, SY - 48, 15, 17, -0.18);

            // 前側曲起抱緊的大腿與破洞膝蓋
            A.sculptedSegment(ctx, [108, SY - 14], [158, SY - 62], 26, 23, C.jeans, C.jeansDark);
            A.sculptedSegment(ctx, [158, SY - 60], [156, SY - 10], 22, 18, C.jeans, C.jeansDark);
            denimRip(ctx, 157, SY - 54, 7, 4.5, 0.2);
            A.boot(ctx, 160, SY - 5, 0.02);

            // 雙手環抱膝蓋的大衣袖子
            A.sculptedSegment(ctx, [110, SY - 74], [142, SY - 54], 22, 18, C.parka, C.parkaDark);
            A.sculptedSegment(ctx, [142, SY - 54], [170, SY - 42], 18, 14, C.parkaHi, C.parka);
            A.hand(ctx, 172, SY - 40, 6.2, 0.2);

            // 低頭縮進衣領發抖的頭 + 寒風發抖線
            A.ruiHead(ctx, 132, 98, 20, 0.48, 'shiver');
            ctx.strokeStyle = 'rgba(226,232,240,0.65)';
            ctx.lineWidth = 1.8;
            [[72, SY - 76], [70, SY - 52]].forEach(([sx, sy]) => {
                ctx.beginPath();
                ctx.moveTo(sx, sy); ctx.lineTo(sx - 5, sy + 6); ctx.lineTo(sx - 1, sy + 12);
                ctx.stroke();
            });

        } else if (pose === 1) {
            // 【1. 乖乖坐著】紙箱鋪開一半，茄芷袋佔旁邊，雙腳踩地警覺張望
            A.cardboard(ctx, 186, SY - 3, 186, 9, 0, false);
            A.bag(ctx, 258, SY - 46, 58, 44, 0.03);

            // 後側右腿
            A.sculptedSegment(ctx, [160, SY - 14], [218, SY - 10], 24, 21, C.jeansDark, '#0f1c29');
            A.sculptedSegment(ctx, [218, SY - 10], [226, SY + 64], 20, 17, C.jeansDark, '#0f1c29');
            A.boot(ctx, 232, SY + 70, 0.05);

            // 軍綠連帽大衣軀幹（自然坐姿垂墜下擺、拉鍊與口袋蓋）
            const parkaGrad = ctx.createLinearGradient(112, SY - 108, 184, SY + 10);
            parkaGrad.addColorStop(0, C.parkaHi);
            parkaGrad.addColorStop(0.55, C.parka);
            parkaGrad.addColorStop(1, C.parkaDark);
            inkPoly(ctx, [
                [116, SY + 4],
                [114, SY - 58],
                [124, SY - 102],
                [164, SY - 100],
                [178, SY - 44],
                [182, SY + 6],
                [138, SY + 12]
            ], parkaGrad, 2.8, { x: 114, y: SY - 44, w: 68, h: 54, step: 5.5, alpha: 0.25 });

            // 內搭黑衣領口、拉鍊與抽繩
            inkPoly(ctx, [[142, SY - 100], [162, SY - 98], [166, SY - 52], [154, SY - 52]], C.shirt, 2);
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(164, SY - 94); ctx.lineTo(172, SY + 4); ctx.stroke();
            // 大衣口袋蓋與補丁
            inkPoly(ctx, [[128, SY - 32], [158, SY - 30], [158, SY - 18], [128, SY - 20]], C.parkaDark, 1.8);
            patchedSquare(ctx, 128, SY - 62, 15, 17, -0.08);
            // 連帽
            inkPoly(ctx, [[114, SY - 96], [128, SY - 114], [152, SY - 104], [134, SY - 88]], C.parka, 2.4);

            // 前側左腿（破膝牛仔褲）
            A.sculptedSegment(ctx, [142, SY - 10], [204, SY - 6], 26, 22, C.jeans, C.jeansDark);
            A.sculptedSegment(ctx, [204, SY - 6], [208, SY + 70], 21, 18, C.jeans, C.jeansDark);
            denimRip(ctx, 205, SY + 6, 7.5, 5, 0.08);
            A.boot(ctx, 214, SY + 76, 0.02);

            // 手臂撐在大腿上
            A.sculptedSegment(ctx, [132, SY - 86], [158, SY - 48], 22, 18, C.parka, C.parkaDark);
            A.sculptedSegment(ctx, [158, SY - 48], [194, SY - 24], 18, 14, C.parkaHi, C.parka);
            A.hand(ctx, 198, SY - 21, 6.5, 0.15);

            A.ruiHead(ctx, 152, 74, 20, -0.03, 'open');

        } else if (pose === 2) {
            // 【2. 舒服半躺】斜靠左扶手、單手枕頭後、雙腿伸直交疊霸佔大半張長椅
            A.cardboard(ctx, 218, SY - 3, 318, 10, 0, false);
            A.bag(ctx, 358, SY + 36, 54, 40, 0.08);

            // 後側伸直右腿
            A.sculptedSegment(ctx, [200, SY - 18], [282, SY - 24], 24, 20, C.jeansDark, '#0f1c29');
            A.sculptedSegment(ctx, [282, SY - 24], [354, SY - 18], 20, 17, C.jeansDark, '#0f1c29');
            A.boot(ctx, 362, SY - 24, -1.42);

            // 後手枕在腦後
            A.sculptedSegment(ctx, [114, SY - 62], [78, SY - 96], 20, 16, C.parkaDark, '#1a2317');
            A.sculptedSegment(ctx, [78, SY - 96], [96, SY - 84], 15, 13, C.parka, C.parkaDark);

            // 斜躺軍綠大衣軀幹
            const parkaGrad = ctx.createLinearGradient(96, SY - 80, 212, SY);
            parkaGrad.addColorStop(0, C.parkaHi);
            parkaGrad.addColorStop(0.6, C.parka);
            parkaGrad.addColorStop(1, C.parkaDark);
            inkPoly(ctx, [
                [96, SY - 56],
                [118, SY - 74],
                [206, SY - 34],
                [204, SY - 2],
                [118, SY - 6]
            ], parkaGrad, 2.8, { x: 100, y: SY - 44, w: 104, h: 42, step: 5.5, alpha: 0.25 });
            patchedSquare(ctx, 146, SY - 48, 16, 15, 0.35);
            inkPoly(ctx, [[88, SY - 64], [98, SY - 82], [118, SY - 72], [106, SY - 52]], C.parka, 2.3);

            // 前側左腿（破膝蓋 + 翹腳）
            A.sculptedSegment(ctx, [196, SY - 14], [276, SY - 18], 25, 21, C.jeans, C.jeansDark);
            A.sculptedSegment(ctx, [276, SY - 18], [344, SY - 12], 21, 18, C.jeans, C.jeansDark);
            denimRip(ctx, 268, SY - 19, 7.5, 4.8, -0.1);
            patchedSquare(ctx, 304, SY - 14, 15, 12, 0.05, '#476b8c');
            A.boot(ctx, 352, SY - 18, -1.48);

            // 前手搭在肚子上
            A.sculptedSegment(ctx, [122, SY - 52], [150, SY - 24], 20, 17, C.parkaHi, C.parka);
            A.sculptedSegment(ctx, [150, SY - 24], [184, SY - 22], 17, 14, C.parkaHi, C.parka);
            A.hand(ctx, 188, SY - 22, 6.2, 0.05);

            A.ruiHead(ctx, 86, 126, 20, -0.78, 'closed');

        } else {
            // 【3. 大字躺平】王者 C 位完全體！雙層紙箱鋪滿超界、茄芷袋當枕頭、脫鞋露破襪、插「有人/勿擾」牌
            // 地上備用紙板與脫下的兩隻舊皮靴
            A.cardboard(ctx, 240, SY + 78, 360, 8, 0.01, false);
            A.boot(ctx, 304, SY + 68, -0.05);
            A.boot(ctx, 344, SY + 72, 0.14);

            // 右端竹竿插著手寫「有人」紙牌
            ctx.strokeStyle = '#785532';
            ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(426, SY - 2); ctx.lineTo(432, SY - 80); ctx.stroke();
            ctx.strokeStyle = ART_COLORS.ink;
            ctx.lineWidth = 1.8;
            ctx.stroke();
            A.cardboard(ctx, 432, SY - 96, 50, 38, 0.09, false);
            ctx.save();
            ctx.translate(432, SY - 96);
            ctx.rotate(0.09);
            ctx.fillStyle = '#991b1b';
            ctx.font = `900 16px ${FONT_SERIF}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('有人', 0, -4);
            ctx.font = `900 10px ${FONT_SERIF}`;
            ctx.fillStyle = '#292524';
            ctx.fillText('勿擾', 0, 11);
            ctx.restore();

            // 鋪滿整張長椅的厚瓦楞紙箱床墊
            A.cardboard(ctx, 232, SY - 4, 412, 11, 0, false);

            // 左端鼓鼓的茄芷袋枕頭
            A.bag(ctx, 28, SY - 40, 66, 36, -0.08);

            // 後手豪邁往上攤開
            A.sculptedSegment(ctx, [118, SY - 32], [86, SY - 62], 19, 15, C.parkaDark, '#192216');
            A.hand(ctx, 81, SY - 66, 6, -0.6, C.skinShade);

            // 後腿伸直 + 破襪子
            A.sculptedSegment(ctx, [238, SY - 22], [322, SY - 28], 23, 19, C.jeansDark, '#0f1c29');
            A.sculptedSegment(ctx, [322, SY - 28], [392, SY - 22], 19, 16, C.jeansDark, '#0f1c29');
            A.sockFoot(ctx, 398, SY - 28, -1.42);

            // 平躺軍綠大衣軀幹（帶拉鍊、口袋、補丁與皺摺）
            const parkaGrad = ctx.createLinearGradient(0, SY - 54, 0, SY - 4);
            parkaGrad.addColorStop(0, C.parkaHi);
            parkaGrad.addColorStop(0.55, C.parka);
            parkaGrad.addColorStop(1, C.parkaDark);
            inkPoly(ctx, [
                [98, SY - 38],
                [136, SY - 48],
                [244, SY - 42],
                [246, SY - 8],
                [102, SY - 8]
            ], parkaGrad, 2.8, { x: 100, y: SY - 28, w: 146, h: 22, step: 5.5, alpha: 0.25 });
            inkPoly(ctx, [[168, SY - 36], [198, SY - 36], [198, SY - 22], [168, SY - 22]], C.parkaDark, 1.7);
            patchedSquare(ctx, 142, SY - 32, 16, 14, 0.08);
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(112, SY - 42); ctx.lineTo(242, SY - 38); ctx.stroke();

            // 前側左腿（破洞牛仔褲 + 破襪露趾）
            A.sculptedSegment(ctx, [238, SY - 18], [320, SY - 22], 25, 21, C.jeans, C.jeansDark);
            A.sculptedSegment(ctx, [320, SY - 22], [396, SY - 15], 21, 17, C.jeans, C.jeansDark);
            denimRip(ctx, 308, SY - 22, 8, 5, -0.05);
            patchedSquare(ctx, 348, SY - 17, 15, 11, 0.06, '#476b8c');
            A.sockFoot(ctx, 404, SY - 20, -1.5);

            // 枕在茄芷袋上熟睡傻笑的頭
            A.ruiHead(ctx, 76, 162, 20.5, -Math.PI / 2 + 0.14, 'smile');

            // 前手慵懶垂到長椅下方晃盪
            A.sculptedSegment(ctx, [130, SY - 24], [136, SY + 18], 20, 17, C.parkaHi, C.parka);
            A.sculptedSegment(ctx, [136, SY + 18], [126, SY + 56], 17, 14, C.parka, C.parkaDark);
            A.hand(ctx, 125, SY + 61, 6.4, 1.5);
        }
    }

    // ------------------------------------------------------------------
    // 備援場景繪製（僅在 images/*.jpg 未載入時使用）
    // ------------------------------------------------------------------
    static rng(seed) {
        let s = seed;
        return () => (s = (s * 16807) % 2147483647) / 2147483647;
    }

    static nightSky(ctx, W, h, seed = 7) {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#060912');
        g.addColorStop(0.6, '#111b31');
        g.addColorStop(1, '#22304a');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, h);
        const r = ComicArtGenerator.rng(seed);
        for (let i = 0; i < 65; i++) {
            ctx.fillStyle = `rgba(255,255,240,${0.2 + r() * 0.55})`;
            ctx.fillRect(r() * W, r() * h * 0.75, 1.4, 1.4);
        }
    }

    static city(ctx, W, baseY, seed = 3) {
        const r = ComicArtGenerator.rng(seed);
        let x = -10;
        while (x < W) {
            const w = 34 + r() * 52;
            const h = 48 + r() * 130;
            ctx.fillStyle = r() < 0.5 ? '#0c1220' : '#111a2c';
            ctx.fillRect(x, baseY - h, w, h);
            for (let wy = baseY - h + 8; wy < baseY - 6; wy += 12) {
                for (let wx = x + 5; wx < x + w - 6; wx += 10) {
                    if (r() < 0.22) {
                        ctx.fillStyle = r() < 0.7 ? 'rgba(253,224,140,0.72)' : 'rgba(147,197,253,0.55)';
                        ctx.fillRect(wx, wy, 4, 5);
                    }
                }
            }
            x += w + 2;
        }
    }

    static tree(ctx, x, y, r) {
        ctx.strokeStyle = ART_COLORS.ink;
        ctx.lineWidth = 3;
        ctx.fillStyle = '#1d140e';
        ctx.fillRect(x - r * 0.12, y, r * 0.24, r * 1.25);
        [[0, 0, 1, '#0d2219'], [-0.45, 0.2, 0.7, '#123024'], [0.45, 0.25, 0.68, '#0f281d'], [0, -0.35, 0.65, '#16392a']].forEach(([dx, dy, s, c]) => {
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.arc(x + dx * r, y + dy * r, r * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
    }

    static lampPost(ctx, x, topY, groundY) {
        ctx.strokeStyle = ART_COLORS.ink;
        ctx.lineWidth = 3;
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(x - 4, topY, 8, groundY - topY);
        ctx.strokeRect(x - 4, topY, 8, groundY - topY);
        inkPoly(ctx, [[x - 16, topY + 2], [x + 16, topY + 2], [x + 10, topY - 16], [x - 10, topY - 16]], '#1f2937', 3);
        const g = ctx.createRadialGradient(x, topY + 6, 2, x, topY + 6, 75);
        g.addColorStop(0, 'rgba(255,236,170,0.9)');
        g.addColorStop(0.25, 'rgba(255,220,140,0.35)');
        g.addColorStop(1, 'rgba(255,220,140,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 75, topY - 70, 150, 150);
    }

    static ground(ctx, W, H, y, tint = '#1a2230') {
        const g = ctx.createLinearGradient(0, y, 0, H);
        g.addColorStop(0, tint);
        g.addColorStop(1, '#080b10');
        ctx.fillStyle = g;
        ctx.fillRect(0, y, W, H - y);
        ctx.strokeStyle = 'rgba(0,0,0,0.32)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
            const yy = y + 60 + i * 34;
            ctx.beginPath();
            ctx.moveTo(0, yy);
            ctx.lineTo(W, yy - 14);
            ctx.stroke();
        }
    }

    static signBoard(ctx, x, y, w, h, text, bg, fg, size) {
        ctx.fillStyle = bg;
        ctx.strokeStyle = ART_COLORS.ink;
        ctx.lineWidth = 2.5;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = fg;
        ctx.font = `900 ${size}px ${FONT_SERIF}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x + w / 2, y + h / 2 + 1);
    }

    static warmGlow(ctx, x, y, r, rgb, a) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${rgb},${a})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    static temple(ctx, cx, y, w) {
        const L = cx - w / 2;
        ctx.strokeStyle = ART_COLORS.ink;
        ctx.lineWidth = 3;
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(L + w * 0.12, y + 60, w * 0.76, 120);
        ctx.strokeRect(L + w * 0.12, y + 60, w * 0.76, 120);
        ComicArtGenerator.warmGlow(ctx, cx, y + 130, 75, '255,190,90', 0.55);
        ctx.fillStyle = '#3b0a0a';
        ctx.fillRect(cx - w * 0.13, y + 92, w * 0.26, 88);
        ctx.strokeRect(cx - w * 0.13, y + 92, w * 0.26, 88);
        ctx.fillStyle = '#9a3412';
        inkPoly(ctx, [[L - 10, y + 64], [L + w * 0.08, y + 22], [L + w * 0.92, y + 22], [L + w + 10, y + 64]], '#9a3412', 3);
        ComicArtGenerator.signBoard(ctx, cx - 46, y + 66, 92, 22, '福德正神', '#111827', '#fbbf24', 14);
    }

    static lantern(ctx, x, y, w, h) {
        ctx.strokeStyle = ART_COLORS.ink;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x, y - h / 2 - 36); ctx.lineTo(x, y - h / 2); ctx.stroke();
        ComicArtGenerator.warmGlow(ctx, x, y, w * 1.6, '255,90,60', 0.42);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x - w * 0.32, y - h / 2 - 2, w * 0.64, 5);
        ctx.fillRect(x - w * 0.32, y + h / 2 - 3, w * 0.64, 5);
    }

    static drawSpotBackdrop(ctx, W, H, spot) {
        const A = ComicArtGenerator;
        const horizon = 560;
        A.nightSky(ctx, W, horizon, 11);
        A.city(ctx, W, horizon, 5);
        A.tree(ctx, 130, 480, 62);
        A.tree(ctx, 488, 492, 68);
        A.ground(ctx, W, H, horizon, spot.prop === 'pavilion' ? '#15261c' : '#1a2230');
        if (spot.prop === 'temple') {
            A.temple(ctx, 270, 340, 300);
            A.lantern(ctx, 190, 440, 28, 36);
            A.lantern(ctx, 350, 440, 28, 36);
        }
        A.lampPost(ctx, 56, 330, 720);
        A.applyComicFinish(ctx, W, H);
    }

    static drawCover(ctx, W, H) {
        const A = ComicArtGenerator;
        A.nightSky(ctx, W, 480, 21);
        A.city(ctx, W, 460, 9);
        A.tree(ctx, 64, 370, 72);
        A.ground(ctx, W, H, 460, '#1a2230');
        A.temple(ctx, 330, 210, 260);
        const s = 300 / BENCH.len;
        A.drawDetailedBench(ctx, 260, 540, 300, 'back');
        ctx.save();
        ctx.translate(260 - (POSE_SPRITE.w / 2) * s, 540 - POSE_SPRITE.seatY * s);
        ctx.scale(s, s);
        A.drawPose(ctx, 3);
        ctx.restore();
        A.drawDetailedBench(ctx, 260, 540, 300, 'front');
        A.applyComicFinish(ctx, W, H);
    }

    static drawFarewell(ctx, W, H) {
        const A = ComicArtGenerator;
        A.nightSky(ctx, W, 480, 23);
        A.city(ctx, W, 480, 23);
        A.ground(ctx, W, H, 460, '#1d2230');
        A.temple(ctx, 190, 260, 230);
        A.drawDetailedBench(ctx, 220, 560, 260, 'all');
        A.cardboard(ctx, 220, 548, 96, 46, -0.05, false);
        A.applyComicFinish(ctx, W, H);
    }

    static drawColdNight(ctx, W, H) {
        const A = ComicArtGenerator;
        A.nightSky(ctx, W, 580, 31);
        A.ground(ctx, W, H, 560);
        A.temple(ctx, 270, 280, 340);
        A.drawDetailedBench(ctx, 270, 625, 350, 'all');
        A.cardboard(ctx, 270, 612, 110, 52, 0.04, false);
        A.applyComicFinish(ctx, W, H);
    }

    static drawWarmup(ctx, W, H) {
        const A = ComicArtGenerator;
        A.nightSky(ctx, W, 560, 41);
        A.city(ctx, W, 560, 17);
        A.ground(ctx, W, H, 560);
        A.lampPost(ctx, 360, 150, 740);
        A.drawDetailedBench(ctx, 200, 640, 280, 'all');
        A.applyComicFinish(ctx, W, H);
    }

    static drawParkMap(ctx, W, H) {
        const A = ComicArtGenerator;
        ctx.fillStyle = '#10251b';
        ctx.fillRect(0, 0, W, H);
        const center = PARK_SPOTS[4].mapPos;
        ctx.strokeStyle = '#3f4652';
        ctx.lineWidth = 24;
        ctx.lineCap = 'round';
        PARK_SPOTS.forEach(sp => {
            ctx.beginPath();
            ctx.moveTo(center.x, center.y);
            ctx.lineTo(sp.mapPos.x, sp.mapPos.y);
            ctx.stroke();
        });
        A.temple(ctx, center.x, center.y - 80, 120);
        A.applyComicFinish(ctx, W, H);
    }

    static applyComicFinish(ctx, W, H) {
        ctx.save();
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 120; i++) {
            const x = (i * 37) % W;
            const y = (i * 83) % H;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + 8, y + 24);
            ctx.stroke();
        }
        const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, H * 0.65);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(4,6,10,0.62)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
    }
}

/**
 * ============================================================================
 * 八種台式漫畫公園人物（優先使用 images/npc-*.png 的 440x530 手繪去背圖，ART_RES=2 下邏輯尺寸 220x265）
 * ============================================================================
 */
const NPC_SIZE = { w: 220, h: 265 };

function npcGroundShadow(ctx, cx = 78, y = 240, rx = 38, ry = 8) {
    const g = ctx.createRadialGradient(cx, y, 4, cx, y, rx);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
}

function npcComicHead(ctx, x, y, r, opts = {}) {
    ctx.save();
    ctx.translate(x, y);
    // 脖子
    inkPoly(ctx, [[-r * 0.35, r * 0.6], [r * 0.25, r * 0.6], [r * 0.22, r * 1.08], [-r * 0.38, r * 1.08]], opts.skinDark || '#ad7d5e', 2.1);
    // 立體臉型
    inkPoly(ctx, [
        [-r * 0.78, -r * 0.55],
        [r * 0.76, -r * 0.55],
        [r * 0.9, r * 0.05],
        [r * 0.82, r * 0.58],
        [r * 0.42, r * 0.96],
        [-r * 0.22, r * 0.94],
        [-r * 0.76, r * 0.48]
    ], opts.skin || '#d9a988', 2.4);
    // 鼻子
    inkPoly(ctx, [[r * 0.74, -r * 0.14], [r * 1.14, r * 0.18], [r * 0.78, r * 0.28]], opts.skin || '#d9a988', 2.0);
    // 眉毛與眼神
    ctx.fillStyle = opts.browColor || '#18181b';
    ctx.save();
    ctx.translate(r * 0.44, -r * 0.34);
    ctx.rotate(opts.stern ? 0.22 : -0.05);
    ctx.fillRect(-r * 0.26, -2.2, r * 0.52, 3.8);
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ART_COLORS.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(r * 0.45, -r * 0.12, r * 0.2, r * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(r * 0.52, -r * 0.12, r * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // 嘴巴表情
    if (opts.mouth === 'shout') {
        inkPoly(ctx, [[r * 0.36, r * 0.46], [r * 0.74, r * 0.44], [r * 0.68, r * 0.7], [r * 0.38, r * 0.66]], '#450a0a', 1.8);
    } else if (opts.mouth === 'smile') {
        inkFold(ctx, [[r * 0.34, r * 0.48], [r * 0.55, r * 0.6], [r * 0.74, r * 0.46]], 1.9, 0.9);
    } else {
        inkFold(ctx, [[r * 0.36, r * 0.54], [r * 0.72, r * 0.48]], 1.9, 0.9);
    }
    ctx.restore();
}

function npcComicBody(ctx, o) {
    const A = ComicArtGenerator;
    const hipY = o.hipY ?? 152;
    const shY = o.shoulderY ?? 86;
    const cx = o.cx ?? 74;
    const legs = o.legs ?? [[[cx - 10, hipY], [cx - 14, 232]], [[cx + 10, hipY], [cx + 16, 232]]];

    if (o.backArm) {
        A.sculptedSegment(ctx, o.backArm[0], o.backArm[1], 17, 15, o.topDark || o.top, '#0f172a');
        A.sculptedSegment(ctx, o.backArm[1], o.backArm[2], 15, 12, o.topDark || o.top, '#0f172a');
    }

    // 雙腿與鞋子
    legs.forEach((pts, idx) => {
        const c1 = idx === 0 ? (o.bottomDark || o.bottom) : o.bottom;
        const mid = pts.length === 3 ? pts[1] : [(pts[0][0] + pts[1][0]) / 2 + 2, (pts[0][1] + pts[1][1]) / 2];
        const end = pts[pts.length - 1];
        A.sculptedSegment(ctx, pts[0], mid, 20, 17, c1, '#090d14');
        A.sculptedSegment(ctx, mid, end, 17, 14, c1, '#090d14');
        if (o.slippers) {
            // 台灣經典藍白拖
            inkPoly(ctx, [[end[0] - 8, end[1] + 2], [end[0] + 16, end[1] + 2], [end[0] + 17, end[1] + 7], [end[0] - 8, end[1] + 7]], '#eff6ff', 2);
            inkPoly(ctx, [[end[0] + 1, end[1] - 3], [end[0] + 11, end[1] - 2], [end[0] + 12, end[1] + 4], [end[0] + 1, end[1] + 4]], '#1d4ed8', 1.8);
        } else {
            inkPoly(ctx, [[end[0] - 9, end[1] - 3], [end[0] + 15, end[1] - 1], [end[0] + 17, end[1] + 6], [end[0] - 9, end[1] + 6]], o.shoes ?? '#18181b', 2.2);
        }
    });

    // 雕塑外套／上衣軀幹
    const bw = (o.bodyW ?? 44) / 2;
    inkPoly(ctx, [
        [cx - bw - 2, shY + 2],
        [cx + bw, shY],
        [cx + bw + 4, hipY + 4],
        [cx - bw - 4, hipY + 4]
    ], o.top, 2.7, { x: cx - bw, y: shY + 22, w: bw * 2, h: hipY - shY - 18, step: 5.5, alpha: 0.22 });
}

const NPC_SPRITES = {
    // 1. 巡守員：深藍防風外套 + 螢光反光背心 + 巡守帽 + 戰術強光手電筒（beam 對齊手繪圖手電筒燈頭）
    patrol: {
        beam: { x: 188, y: 65 },
        draw(ctx) {
            const A = ComicArtGenerator;
            npcGroundShadow(ctx, 76, 240, 38, 8);
            npcComicBody(ctx, {
                top: '#1e3a5f', topDark: '#132640', bottom: '#172033', bottomDark: '#0f1624',
                backArm: [[66, 92], [52, 126], [56, 158]]
            });
            // 螢光黃反光背心 + 3M 銀白反光條
            inkPoly(ctx, [[54, 88], [94, 88], [97, 150], [52, 150]], '#a3e635', 2.4);
            inkPoly(ctx, [[68, 88], [80, 88], [76, 112]], '#1e3a5f', 2);
            ctx.fillStyle = '#f1f5f9';
            ctx.strokeStyle = ART_COLORS.ink;
            ctx.lineWidth = 1.4;
            ctx.fillRect(54, 118, 41, 7); ctx.strokeRect(54, 118, 41, 7);
            ctx.fillRect(53, 134, 43, 7); ctx.strokeRect(53, 134, 43, 7);

            npcComicHead(ctx, 75, 58, 17, { skin: '#d6a483', stern: true, mouth: 'shout' });
            // 巡守鴨舌帽 + 帽徽
            inkPoly(ctx, [[56, 50], [60, 36], [86, 36], [93, 49]], '#172554', 2.4);
            inkPoly(ctx, [[76, 46], [106, 48], [104, 53], [76, 51]], '#0f172a', 2.2);
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath(); ctx.arc(82, 43, 3.2, 0, Math.PI * 2); ctx.fill();

            // 前手舉強光手電筒
            A.sculptedSegment(ctx, [76, 94], [102, 106], 17, 15, '#1e3a5f', '#12243d');
            A.sculptedSegment(ctx, [102, 106], [122, 106], 15, 13, '#1e3a5f', '#12243d');
            A.hand(ctx, 124, 106, 5.5);
            inkPoly(ctx, [[120, 100], [142, 98], [146, 96], [146, 116], [142, 114], [120, 112]], '#18181b', 2.3);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(143, 98, 4, 16);
        }
    },

    // 2. 公園管理員：卡其公務背心、粗框眼鏡、銀哨子、手電筒（beam 對齊手繪圖手電筒燈頭）
    manager: {
        beam: { x: 188, y: 65 },
        draw(ctx) {
            const A = ComicArtGenerator;
            npcGroundShadow(ctx, 76, 240, 38, 8);
            npcComicBody(ctx, {
                top: '#cbd5e1', topDark: '#94a3b8', bottom: '#334155', bottomDark: '#1e293b',
                backArm: [[66, 92], [48, 120], [56, 144]]
            });
            // 卡其多口袋管理背心 + 吊牌哨子
            inkPoly(ctx, [[53, 88], [95, 88], [98, 152], [51, 152]], '#a8997c', 2.4);
            inkPoly(ctx, [[58, 124], [72, 124], [72, 142], [58, 142]], '#8c7d62', 1.7);
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(68, 88); ctx.lineTo(78, 118); ctx.stroke();
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath(); ctx.arc(79, 120, 3.5, 0, Math.PI * 2); ctx.fill();

            // 左手夾巡查紀錄板
            inkPoly(ctx, [[36, 112], [62, 108], [66, 146], [40, 150]], '#7c4a27', 2.2);
            inkPoly(ctx, [[40, 116], [59, 113], [62, 142], [43, 145]], '#f8fafc', 1.4);

            npcComicHead(ctx, 75, 58, 17, { skin: '#dbb092', stern: true, mouth: 'shout' });
            // 分線油頭與粗框眼鏡
            inkPoly(ctx, [[56, 52], [58, 38], [84, 37], [91, 47], [66, 46]], '#1f2937', 2.2);
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.2;
            ctx.strokeRect(76, 50, 13, 9);
            ctx.beginPath(); ctx.moveTo(66, 53); ctx.lineTo(76, 53); ctx.stroke();

            // 右手拿手電筒照人
            A.sculptedSegment(ctx, [78, 94], [102, 110], 16, 14, '#cbd5e1', '#94a3b8');
            A.sculptedSegment(ctx, [102, 110], [122, 112], 14, 12, '#d6a483', '#ad7d5e');
            A.hand(ctx, 124, 112, 5.2);
            inkPoly(ctx, [[120, 107], [142, 105], [142, 119], [120, 117]], '#27272a', 2.2);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(140, 106, 4, 12);
        }
    },

    // 3. 廣場舞阿姨：蓬鬆捲捲頭、台灣阿嬤桃紅碎花背心、拉著發光重低音卡拉 OK 音響車
    auntie: {
        draw(ctx) {
            const A = ComicArtGenerator;
            npcGroundShadow(ctx, 90, 240, 52, 9);
            // 拉桿重低音音響推車
            ctx.strokeStyle = '#3f3f46';
            ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(110, 168); ctx.lineTo(102, 126); ctx.stroke();
            inkPoly(ctx, [[104, 164], [146, 164], [148, 228], [102, 228]], '#27272a', 2.6);
            // LED 霓虹喇叭單體
            [[125, 182, 10, '#ec4899'], [125, 208, 13, '#38bdf8']].forEach(([sx, sy, sr, neon]) => {
                ctx.fillStyle = '#09090b';
                ctx.strokeStyle = neon;
                ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#52525b';
                ctx.beginPath(); ctx.arc(sx, sy, sr * 0.4, 0, Math.PI * 2); ctx.fill();
            });
            [[110, 232], [140, 232]].forEach(([wx, wy]) => {
                ctx.fillStyle = '#111827';
                ctx.beginPath(); ctx.arc(wx, wy, 6.5, 0, Math.PI * 2); ctx.fill();
            });

            npcComicBody(ctx, {
                cx: 68, bodyW: 46,
                top: '#be185d', topDark: '#831843', bottom: '#18181b', bottomDark: '#09090b', shoes: '#dc2626',
                backArm: [[58, 92], [38, 74], [30, 54]]
            });
            // 碎花圖騰與珍珠項鍊
            ctx.fillStyle = '#fbcfe8';
            [[56, 104], [76, 108], [64, 124], [80, 132], [54, 138]].forEach(([fx, fy]) => {
                ctx.beginPath(); ctx.arc(fx, fy, 3.5, 0, Math.PI * 2); ctx.fill();
            });

            npcComicHead(ctx, 69, 60, 16.5, { skin: '#e2b294', mouth: 'smile' });
            // 蓬鬆大媽燙捲頭
            ctx.fillStyle = '#291720';
            ctx.strokeStyle = ART_COLORS.ink;
            ctx.lineWidth = 2.2;
            [[52, 54, 10], [55, 43, 10], [67, 38, 11], [80, 41, 10], [86, 51, 9], [50, 66, 9]].forEach(([hx, hy, hr]) => {
                ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            });

            // 前手拉音響拉桿 + 飄出音符
            A.sculptedSegment(ctx, [72, 94], [88, 114], 15, 13, '#be185d', '#831843');
            A.sculptedSegment(ctx, [88, 114], [102, 126], 13, 11, '#e2b294', '#b88769');
            A.hand(ctx, 102, 126, 5, 0, '#e2b294');
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = ART_COLORS.ink;
            ctx.lineWidth = 3;
            ctx.font = `900 20px ${FONT_SERIF}`;
            ctx.strokeText('♫', 124, 152);
            ctx.fillText('♫', 124, 152);
        }
    },

    // 4. 宿敵紙箱哥：背後綁著比人還高的三層紙箱山、破舊咖啡大衣、紅毛帽與濃密絡腮鬍
    boxbro: {
        draw(ctx) {
            const A = ComicArtGenerator;
            npcGroundShadow(ctx, 74, 240, 44, 9);
            // 背後高聳的戰利品紙箱塔 + 麻繩綑綁
            A.cardboard(ctx, 40, 132, 56, 58, -0.06, true);
            A.cardboard(ctx, 38, 78, 52, 50, 0.05, true);
            A.cardboard(ctx, 42, 34, 44, 38, -0.09, false);

            npcComicBody(ctx, {
                cx: 80, bodyW: 48,
                top: '#6b4c2b', topDark: '#452f19', bottom: '#293325', bottomDark: '#192017', shoes: '#3f2a1d',
                backArm: [[72, 94], [62, 128], [68, 156]]
            });
            // 肩背麻繩
            ctx.strokeStyle = '#d6b887';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(56, 92); ctx.lineTo(98, 140);
            ctx.moveTo(14, 80); ctx.lineTo(64, 84);
            ctx.moveTo(14, 134); ctx.lineTo(62, 134);
            ctx.stroke();
            patchedSquare(ctx, 74, 124, 15, 16, 0.1, '#4a3520');

            npcComicHead(ctx, 82, 60, 17, { skin: '#c89674', stern: true });
            // 濃密大絡腮鬍與紅色舊毛帽
            inkPoly(ctx, [[68, 62], [99, 60], [96, 78], [82, 84], [68, 76]], '#1c1917', 2);
            inkPoly(ctx, [[63, 52], [67, 36], [92, 37], [99, 52]], '#b91c1c', 2.4);
            inkPoly(ctx, [[61, 48], [101, 49], [100, 56], [61, 55]], '#7f1d1d', 2.2);

            A.sculptedSegment(ctx, [84, 96], [102, 126], 17, 15, '#6b4c2b', '#452f19');
            A.sculptedSegment(ctx, [102, 126], [112, 148], 15, 13, '#6b4c2b', '#452f19');
            A.hand(ctx, 113, 150, 5.5, 0, '#3f3f46'); // 露指手套
        }
    },

    // 5. 鴿王阿伯：白色吊嘎汗衫、卡其短褲、台灣藍白拖、提飼料袋撒米、腳邊肥嘟嘟鴿子群
    pigeons: {
        draw(ctx) {
            const A = ComicArtGenerator;
            npcGroundShadow(ctx, 86, 240, 52, 8);
            npcComicBody(ctx, {
                cx: 68, hipY: 160, shoulderY: 100, bodyW: 40,
                top: '#f5f5f4', topDark: '#d6d3d1', bottom: '#a3895f', bottomDark: '#786240',
                slippers: true,
                legs: [[[60, 160], [58, 196], [56, 232]], [[76, 160], [82, 196], [84, 232]]],
                backArm: [[60, 104], [42, 90], [34, 76]]
            });
            // 吊嘎領口露出皮膚
            inkPoly(ctx, [[62, 100], [78, 100], [75, 116], [65, 114]], '#d4a07c', 1.8);

            npcComicHead(ctx, 70, 74, 16.5, { skin: '#d4a07c', browColor: '#9ca3af', mouth: 'smile' });
            // 地中海灰白髮
            inkPoly(ctx, [[52, 68], [54, 78], [64, 80], [62, 66]], '#d6d3d1', 1.8);

            // 前手拿紅白塑膠袋撒金黃飼料米粒
            A.sculptedSegment(ctx, [72, 106], [92, 130], 14, 12, '#d4a07c', '#a87958');
            A.sculptedSegment(ctx, [92, 130], [108, 144], 12, 10, '#d4a07c', '#a87958');
            inkPoly(ctx, [[100, 144], [122, 142], [125, 168], [98, 168]], '#fef2f2', 2);
            ctx.fillStyle = '#facc15';
            [[126, 158], [134, 170], [122, 180], [138, 188], [116, 194]].forEach(([gx, gy]) => {
                ctx.beginPath(); ctx.arc(gx, gy, 2, 0, Math.PI * 2); ctx.fill();
            });

            // 肥鴿子大軍（灰羽、紫綠頸環、橘紅嘴與小腳）
            [[106, 226, 1], [130, 218, 0.92], [142, 232, 1.05], [92, 214, 0.85]].forEach(([px, py, ps], idx) => {
                ctx.save();
                ctx.translate(px, py);
                ctx.scale(ps, ps);
                inkPoly(ctx, [[-11, 2], [-6, -7], [6, -6], [11, 1], [4, 7], [-9, 6]], idx % 2 ? '#64748b' : '#94a3b8', 2);
                ctx.fillStyle = '#10b981';
                ctx.fillRect(4, -7, 5, 4);
                ctx.fillStyle = '#94a3b8';
                ctx.strokeStyle = ART_COLORS.ink;
                ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(8, -9, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                inkPoly(ctx, [[12, -10], [17, -8], [12, -7]], '#f97316', 1.4);
                ctx.restore();
            });
        }
    },

    // 6. 找暗處的情侶：共用一條紅圍巾貼緊緊的年輕情侶 + 臉紅愛心
    couple: {
        draw(ctx) {
            npcGroundShadow(ctx, 80, 240, 48, 9);
            // 女生（粉紅針織外套 + 長黑髮）
            ctx.save();
            ctx.translate(-16, 22);
            ctx.scale(0.9, 0.9);
            npcComicBody(ctx, {
                cx: 72, bodyW: 40,
                top: '#ec4899', topDark: '#be185d', bottom: '#1e293b', bottomDark: '#0f172a'
            });
            npcComicHead(ctx, 73, 58, 16, { skin: '#ecc2a6', mouth: 'smile' });
            inkPoly(ctx, [[54, 52], [58, 36], [84, 38], [88, 52], [72, 48], [62, 92], [50, 88]], '#18181b', 2.2);
            ctx.restore();

            // 男生（深藍連帽外套 + 棒球帽，手摟肩膀）
            ctx.save();
            ctx.translate(24, 14);
            ctx.scale(0.94, 0.94);
            npcComicBody(ctx, {
                cx: 72, bodyW: 44,
                top: '#2563eb', topDark: '#1d4ed8', bottom: '#0f172a', bottomDark: '#020617',
                backArm: [[60, 92], [36, 96], [24, 102]]
            });
            npcComicHead(ctx, 74, 58, 16.5, { skin: '#d9a988', mouth: 'smile' });
            inkPoly(ctx, [[56, 48], [60, 35], [86, 36], [92, 48]], '#111827', 2.2);
            inkPoly(ctx, [[76, 45], [102, 47], [100, 51], [76, 49]], '#111827', 2);
            ComicArtGenerator.sculptedSegment(ctx, [78, 94], [92, 128], 16, 14, '#2563eb', '#1e40af');
            ctx.restore();

            // 共圍的紅色保暖長圍巾與愛心
            inkPoly(ctx, [[40, 82], [108, 76], [110, 90], [96, 118], [84, 116], [92, 90], [42, 94]], '#dc2626', 2.3);
            ctx.fillStyle = '#f43f5e';
            ctx.strokeStyle = ART_COLORS.ink;
            ctx.lineWidth = 3;
            ctx.font = `900 24px ${FONT_SERIF}`;
            ctx.strokeText('♥', 68, 30);
            ctx.fillText('♥', 68, 30);
        }
    },

    // 7. 醉漢：領帶綁額頭、白襯衫敞開歪斜搖晃、滿臉通紅高舉綠色金牌台啤玻璃瓶
    drunk: {
        draw(ctx) {
            const A = ComicArtGenerator;
            npcGroundShadow(ctx, 78, 240, 40, 8);
            ctx.save();
            ctx.translate(74, 236);
            ctx.rotate(0.13);
            ctx.translate(-74, -236);
            npcComicBody(ctx, {
                cx: 74, bodyW: 44,
                top: '#f1f5f9', topDark: '#cbd5e1', bottom: '#374151', bottomDark: '#1f2937',
                legs: [[[64, 152], [52, 194], [58, 232]], [[84, 152], [96, 192], [88, 232]]],
                backArm: [[64, 92], [42, 112], [32, 102]]
            });
            // 襯衫下擺外露皺摺
            inkPoly(ctx, [[54, 146], [94, 148], [98, 164], [66, 158]], '#e2e8f0', 2);

            npcComicHead(ctx, 75, 58, 17, { skin: '#e69583', mouth: 'shout' });
            // 醉醺醺紅臉頰 + 額頭綁紅領帶
            ctx.fillStyle = 'rgba(220,38,38,0.52)';
            ctx.beginPath(); ctx.arc(84, 62, 6.5, 0, Math.PI * 2); ctx.fill();
            inkPoly(ctx, [[56, 48], [59, 36], [86, 37], [91, 48]], '#18181b', 2.2);
            inkPoly(ctx, [[55, 45], [94, 46], [94, 52], [55, 51]], '#dc2626', 2);
            inkPoly(ctx, [[55, 48], [38, 56], [42, 63], [57, 52]], '#dc2626', 1.8);

            // 高舉綠色台灣啤酒瓶
            A.sculptedSegment(ctx, [80, 94], [108, 84], 16, 14, '#f1f5f9', '#cbd5e1');
            A.sculptedSegment(ctx, [108, 84], [122, 66], 14, 12, '#e69583', '#b87060');
            A.hand(ctx, 123, 64, 5.2, 0, '#e69583');
            ctx.save();
            ctx.translate(124, 58);
            ctx.rotate(-0.42);
            inkPoly(ctx, [[-7, -24], [7, -24], [7, 8], [-7, 8]], '#15803d', 2.2);
            inkPoly(ctx, [[-3.5, -38], [3.5, -38], [4.5, -24], [-4.5, -24]], '#166534', 2);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(-5, -14, 10, 11);
            ctx.restore();
            ctx.restore();
        }
    },

    // 8. 晨運太極團：銀白眉鬚功夫阿伯、白色盤扣唐裝練功服、深蹲馬步雙掌推出太極氣勁
    taichi: {
        draw(ctx) {
            const A = ComicArtGenerator;
            npcGroundShadow(ctx, 78, 240, 48, 9);
            npcComicBody(ctx, {
                cx: 74, hipY: 156, bodyW: 46,
                top: '#f8fafc', topDark: '#e2e8f0', bottom: '#f1f5f9', bottomDark: '#cbd5e1', shoes: '#0f172a',
                legs: [[[62, 156], [42, 192], [44, 232]], [[86, 156], [108, 192], [104, 232]]],
                backArm: [[64, 92], [42, 74], [36, 52]]
            });
            // 唐裝對襟盤扣與黑腰帶
            inkFold(ctx, [[74, 88], [74, 154]], 2, 0.75);
            [98, 112, 126, 140].forEach(by => {
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(69, by, 10, 2.5);
            });
            inkPoly(ctx, [[50, 148], [98, 148], [98, 156], [50, 156]], '#1e293b', 2);

            npcComicHead(ctx, 75, 58, 16.5, { skin: '#d8aa88', browColor: '#f8fafc', stern: true });
            // 白髮髻與長白山羊鬍
            inkPoly(ctx, [[56, 50], [60, 36], [84, 37], [88, 48]], '#e2e8f0', 2.1);
            inkPoly(ctx, [[82, 72], [92, 72], [89, 92]], '#f8fafc', 1.8);

            // 右掌向前推出太極掌風
            A.sculptedSegment(ctx, [80, 94], [108, 92], 18, 16, '#f8fafc', '#cbd5e1');
            A.sculptedSegment(ctx, [108, 92], [132, 88], 16, 14, '#f8fafc', '#cbd5e1');
            A.hand(ctx, 136, 86, 5.8, -0.9);
            ctx.strokeStyle = 'rgba(253,224,71,0.75)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(142, 86, 13, -0.9, 0.9);
            ctx.stroke();
        }
    }
};
