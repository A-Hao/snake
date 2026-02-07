const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const levelElement = document.getElementById('game-level');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreElement = document.getElementById('final-score');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const statusBar = document.getElementById('status-bar');
const statusText = document.getElementById('status-text');
const bossContainer = document.getElementById('boss-container');
const bossHpFill = document.getElementById('boss-hp-fill');
const bossNameLabel = document.getElementById('boss-name');
const winnerText = document.getElementById('winner-text');

// 遊戲模式
const MODES = {
    SINGLE: 'single',
    TWO_PLAYER: 'two',
    VS_CPU: 'cpu'
};
let currentGameMode = MODES.SINGLE;

// 蛇類別定義
class Snake {
    constructor(id, x, y, color, isAI = false) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.color = color;
        this.isAI = isAI;
        this.trail = [];
        this.tail = 5;
        this.velocityX = 1;
        this.velocityY = 0;
        this.lastVelocityX = 1;
        this.lastVelocityY = 0;
        this.isInvincible = false;
        this.invincibilityTimer = 0;
        this.isBigHead = false;
        this.bigHeadTimer = 0;
        this.bigHeadGraceTimer = 0;
        this.isDead = false;
        this.score = 0;
        
        // 初始化身體
        for (let i = 0; i < this.tail; i++) {
            this.trail.push({ x: this.x - i, y: this.y });
        }
    }

    reset(x, y, vx, vy) {
        this.x = x;
        this.y = y;
        this.velocityX = vx;
        this.velocityY = vy;
        this.lastVelocityX = vx;
        this.lastVelocityY = vy;
        this.trail = [];
        this.tail = 5;
        this.isInvincible = false;
        this.invincibilityTimer = 0;
        this.isBigHead = false;
        this.bigHeadTimer = 0;
        this.bigHeadGraceTimer = 0;
        this.isDead = false;
        for (let i = 0; i < this.tail; i++) {
            this.trail.push({ x: this.x - i, y: this.y });
        }
    }
}

// 遊戲設定
const gridSize = 20;
const tileCount = canvas.width / gridSize;

// 遊戲狀態與速度控制
let baseSpeed = 150; 
let currentSpeed = baseSpeed;
const minSpeed = 50; 
const speedDecrement = 2; 

let gameTimeout; 
let renderAnimationId; 
let score = 0;
let highScore = localStorage.getItem('snake-high-score') || 0;
let level = 1;

// 蛇群
let snakes = [];

let foodX = 15;
let foodY = 15;
let isGameRunning = false;
let isVictoryScreen = false;
let isGameOver = false;
let isTransitioning = false;
let transitionStartTime = 0;
let transitionDuration = 2000;
let transitionType = 'waterfall';

// 手機觸控支援
let touchStartX = 0;
let touchStartY = 0;

// 特殊狀態 (全域或單蛇的狀態，這裡保留全域變數可能需要視情況轉移到 Snake 類中)
let specialItem = null; 
let wormholes = null; 
let speedResetCount = 0;
const maxSpeedResets = 3;

// 魔王系統
let boss = null;
const BOSS_INTERVAL = 8; // 每吃幾個食物出一次魔王
let foodCountInLevel = 0;

// 音效與音樂系統
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let bgmInterval;
const bgmGainNode = audioCtx.createGain();
bgmGainNode.connect(audioCtx.destination);
bgmGainNode.gain.setValueAtTime(0.4, audioCtx.currentTime); // 提高全域音量

// --- 全新多軌和弦音樂引擎 (Procedural Polyphonic Engine) ---
const AUDIO_CONFIG = {
    masterVolume: 0.35,
    echoVolume: 0.15,
    tickRate: 0.125, // 1 tick = 12.5ms (基礎節拍單位)
};

// 輔助函式：頻率轉換 (MIDI Note to Frequency)
function mtoaf(note) {
    if (note === 0 || note === null) return 0;
    return 440 * Math.pow(2, (note - 69) / 12);
}

// 音樂素材庫：定義豐富的和弦與旋律段落
const scales = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    mystic: [0, 2, 3, 6, 7, 9, 10]
};

// 樂曲架構定義：每個關卡現在包含多個音軌，且具有 Verse/Chorus 的演進感
const musicData = {
    1: { // Level 1: Adventure (C Major, Uplifting)
        bpm: 110,
        scale: scales.major,
        root: 60, // C4
        segments: [
            { // Part A (Verse)
                melody: [60,64,67,72, 60,64,67,72, 65,69,72,77, 67,71,74,79],
                chord: [48,52,55], // C Major
                bass: [36, 36, 36, 36],
                duration: 16
            },
            { // Part B (Chorus - Emotional peak)
                melody: [72,74,72,69, 72,74,72,67, 69,72,69,65, 67,64,62,60],
                chord: [45,48,52], // Am
                bass: [33, 33, 41, 43],
                duration: 16
            }
        ]
    },
    2: { // Level 2: Deep Blue (E Minor, Ethereal)
        bpm: 90,
        scale: scales.minor,
        root: 52, // E3
        segments: [
            {
                melody: [64,67,71,76, 74,71,67,64, 62,65,69,74, 72,69,65,62],
                chord: [52,55,59], 
                bass: [28, 28, 33, 33],
                duration: 16
            },
            {
                melody: [71,72,76,79, 81,79,76,72, 67,69,72,76, 74,71,67,64],
                chord: [48,52,55], 
                bass: [24, 24, 28, 28],
                duration: 16
            }
        ]
    },
    // ... 更多關卡將在 playNote 中動態生成或循環
};

function playBGM() {
    if (bgmInterval) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    // 建立延遲效果 (Echo/Reverb) 讓音樂更有現代感
    const delay = audioCtx.createDelay();
    delay.delayTime.value = 0.375;
    const delayFeedback = audioCtx.createGain();
    delayFeedback.gain.value = 0.3;
    const delayVolume = audioCtx.createGain();
    delayVolume.gain.value = AUDIO_CONFIG.echoVolume;

    delay.connect(delayFeedback);
    delayFeedback.connect(delay);
    delay.connect(delayVolume);
    delayVolume.connect(bgmGainNode);

    let tick = 0;
    let sequenceIndex = 0;
    let playingStarMode = false;

    function synth(freq, dur, type, vol, filterFreq = 2000, hasEcho = false) {
        if (freq <= 0) return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        const f = audioCtx.createBiquadFilter();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        
        f.type = 'lowpass';
        f.frequency.setValueAtTime(filterFreq, now);
        f.frequency.exponentialRampToValueAtTime(filterFreq / 4, now + dur);

        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);

        osc.connect(f);
        f.connect(g);
        g.connect(bgmGainNode);
        if (hasEcho) g.connect(delay);

        osc.start(now);
        osc.stop(now + dur);
    }

    function playTick() {
        if (!isGameRunning || isVictoryScreen) { stopBGM(); return; }
        
        const anyInvincible = snakes.some(s => s.isInvincible);
        if (anyInvincible !== playingStarMode) { playingStarMode = anyInvincible; tick = 0; }

        let currentData;
        if (playingStarMode) {
            // 無敵星星：現代 EDM 跑酷曲風 (High Energy)
            currentData = {
                bpm: 160,
                melody: [72, 75, 77, 80, 82, 84, 87, 92][tick % 8],
                chord: tick % 16 < 8 ? [60,63,67] : [65,68,72],
                bass: tick % 4 === 0 ? 36 : 0,
                drums: tick % 2 === 0
            };
        } else {
            // 一般關卡：根據關卡數與時間演進
            const timeInLevel = Math.floor(tick / 64);
            const levelConfig = musicData[level] || musicData[1];
            const segIdx = timeInLevel % levelConfig.segments.length;
            const segment = levelConfig.segments[segIdx];
            
            currentData = {
                bpm: levelConfig.bpm,
                melody: segment.melody[tick % segment.melody.length],
                chord: segment.chord,
                bass: segment.bass[Math.floor(tick / 4) % segment.bass.length],
                drums: tick % 8 === 0 || tick % 8 === 4
            };
        }

        const beatDur = 60 / currentData.bpm;
        const now = audioCtx.currentTime;

        // 1. Melody Track (現代鋸齒波 Synth)
        if (currentData.melody) {
            synth(mtoaf(currentData.melody), beatDur * 0.8, 'sawtooth', 0.1, 3000, true);
        }

        // 2. Harmony/Chords Track (溫暖三角形波 Pad)
        if (tick % 8 === 0 && currentData.chord) {
            currentData.chord.forEach(n => {
                synth(mtoaf(n), beatDur * 3.5, 'triangle', 0.08, 1000, true);
            });
        }

        // 3. Bass Track (深沉矩形波)
        if (currentData.bass && tick % 2 === 0) {
            synth(mtoaf(currentData.bass), beatDur * 0.6, 'square', 0.15, 500);
        }

        // 4. Percussion (模擬現代節拍)
        if (currentData.drums) {
            // Kick
            synth(60, 0.1, 'sine', 0.2, 100);
            // Snare-ish noise
            if (tick % 8 === 4) {
                const noise = audioCtx.createOscillator();
                const noiseG = audioCtx.createGain();
                noise.type = 'sawtooth';
                noise.frequency.setValueAtTime(200, now);
                noiseG.gain.setValueAtTime(0.05, now);
                noiseG.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                noise.connect(noiseG);
                noiseG.connect(bgmGainNode);
                noise.start(); noise.stop(now + 0.1);
            }
        }

        tick++;
        bgmInterval = setTimeout(playTick, (beatDur / 2) * 1000);
    }
    playTick();
}

function stopBGM() {
    if (bgmInterval) {
        clearTimeout(bgmInterval);
        bgmInterval = null;
    }
}

function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === 'eat') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(600, now);
        oscillator.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        oscillator.start(now);
        oscillator.stop(now + 0.1);
    } else if (type === 'boss_hit') {
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(300, now);
        oscillator.frequency.linearRampToValueAtTime(100, now + 0.2);
        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        oscillator.start(now);
        oscillator.stop(now + 0.2);
    } else if (type === 'powerup') {
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(400, now);
        oscillator.frequency.linearRampToValueAtTime(1000, now + 0.1);
        gainNode.gain.setValueAtTime(0.2, now);
        gainNode.gain.linearRampToValueAtTime(0.01, now + 0.3);
        oscillator.start(now);
        oscillator.stop(now + 0.3);
    } else if (type === 'teleport') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(200, now);
        oscillator.frequency.exponentialRampToValueAtTime(1000, now + 0.1);
        gainNode.gain.setValueAtTime(0.2, now);
        gainNode.gain.linearRampToValueAtTime(0.01, now + 0.2);
        oscillator.start(now);
        oscillator.stop(now + 0.2);
    } else if (type === 'reverse') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(800, now);
        oscillator.frequency.exponentialRampToValueAtTime(200, now + 0.3);
        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.linearRampToValueAtTime(0.01, now + 0.3);
        oscillator.start(now);
        oscillator.stop(now + 0.3);
    } else if (type === 'gameover') {
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(200, now);
        oscillator.frequency.exponentialRampToValueAtTime(50, now + 0.5);
        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        oscillator.start(now);
        oscillator.stop(now + 0.5);
    } else if (type === 'start') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(440, now);
        oscillator.frequency.setValueAtTime(880, now + 0.1);
        gainNode.gain.setValueAtTime(0.1, now);
        gainNode.gain.linearRampToValueAtTime(0.01, now + 0.3);
        oscillator.start(now);
        oscillator.stop(now + 0.3);
    } else if (type === 'victory') {
        oscillator.type = 'sine';
        const notes = [523.3, 659.3, 784.0, 1046.5];
        notes.forEach((f, i) => {
            oscillator.frequency.setValueAtTime(f, now + i * 0.1);
        });
        gainNode.gain.setValueAtTime(0.5, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
        oscillator.start(now);
        oscillator.stop(now + 0.8);
    }
}

highScoreElement.textContent = highScore;

const victoryScreen = document.getElementById('victory-screen');

document.addEventListener('keydown', keyDownEvent);
document.addEventListener('mousedown', () => {
    if (isVictoryScreen) nextLevel();
});
const modeBtns = document.querySelectorAll('.mode-btn');
modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        currentGameMode = btn.dataset.mode;
        btn.blur(); // 移除焦點，防止空白鍵再次觸發點擊
        enterFullScreen();
        startGame();
    });
});

restartBtn.addEventListener('click', () => {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    restartBtn.blur(); // 移除焦點，防止空白鍵再次觸發點擊
    enterFullScreen();
    startGame();
});

function enterFullScreen() {
    const docElm = document.documentElement;
    if (docElm.requestFullscreen) {
        docElm.requestFullscreen();
    } else if (docElm.mozRequestFullScreen) { /* Firefox */
        docElm.mozRequestFullScreen();
    } else if (docElm.webkitRequestFullScreen) { /* Chrome, Safari and Opera */
        docElm.webkitRequestFullScreen();
    } else if (docElm.msRequestFullscreen) { /* IE/Edge */
        docElm.msRequestFullscreen();
    }
}

function startGame() {
    if (gameTimeout) clearTimeout(gameTimeout);
    isGameRunning = false; 
    score = 0;
    level = 1;
    foodCountInLevel = 0;
    currentSpeed = baseSpeed;
    specialItem = null;
    wormholes = null;
    speedResetCount = 0;
    boss = null;
    
    // 初始化蛇群
    snakes = [];
    if (currentGameMode === MODES.SINGLE) {
        snakes.push(new Snake('p1', 10, 10, '#00ff9d'));
    } else if (currentGameMode === MODES.TWO_PLAYER) {
        snakes.push(new Snake('p1', 5, 10, '#00ff9d'));
        snakes.push(new Snake('p2', 15, 20, '#00d2ff'));
    } else if (currentGameMode === MODES.VS_CPU) {
        snakes.push(new Snake('p1', 5, 10, '#00ff9d'));
        snakes.push(new Snake('p2', 15, 20, '#ffaa00', true)); // 電腦蛇
    }

    statusBar.classList.add('hidden');
    bossContainer.classList.add('hidden');
    
    placeFood(false);
    playSound('start');
    
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    victoryScreen.classList.add('hidden');
    isVictoryScreen = false;
    isGameOver = false;
    scoreElement.textContent = score;
    levelElement.textContent = level;

    // 清除觸控座標
    touchStartX = 0; touchStartY = 0;

    // 開始過場動畫
    startTransition(() => {
        isGameRunning = true; // 過場結束，開始遊戲
        gameLogic();
        stopBGM();
        playBGM();
    });
    // 必須立刻呼叫繪圖迴圈，否則過場動畫不會動
    if (renderAnimationId) cancelAnimationFrame(renderAnimationId);
    renderAnimationId = null;
    renderLoop();
}

function spawnBoss() {
    bossContainer.classList.remove('hidden');
    const enemies = [];
    
    if (level === 1) {
        bossNameLabel.textContent = "LEVEL 1: 毛毛蟲 (CATERPILLARS)";
        for (let i = 0; i < 10; i++) {
            let startX = Math.floor(Math.random() * (tileCount - 5)) + 2;
            let startY = Math.floor(Math.random() * (tileCount - 5)) + 2;
            enemies.push({
                type: 'caterpillar',
                segments: [
                    {x: startX, y: startY},
                    {x: (startX - 1 + tileCount) % tileCount, y: startY},
                    {x: (startX - 2 + tileCount) % tileCount, y: startY}
                ],
                size: 1,
                hp: 1,
                moveTimer: 0,
                moveInterval: 300, // 速度快
                dirX: 1,
                dirY: 0
            });
        }
    } else if (level === 2) {
        bossNameLabel.textContent = "LEVEL 2: 青蛙 (FROG)";
        enemies.push({
            type: 'frog',
            x: Math.floor(tileCount / 2),
            y: Math.floor(tileCount / 2),
            size: 2,
            hp: 5,
            state: 'idle',
            timer: 2000
        });
    } else if (level === 3) {
        bossNameLabel.textContent = "LEVEL 3: 小雞 (CHICK)";
        enemies.push({
            type: 'chick',
            x: Math.floor(tileCount / 2),
            y: Math.floor(tileCount / 2),
            size: 2,
            hp: 8,
            moveTimer: 0,
            moveInterval: 250 // 加快
        });
    } else if (level === 4) {
        bossNameLabel.textContent = "LEVEL 4: 老鼠 (MICE)";
        for (let i = 0; i < 4; i++) {
            let startX = Math.floor(Math.random() * (tileCount - 2));
            let startY = Math.floor(Math.random() * (tileCount - 2));
            enemies.push({
                type: 'mouse',
                segments: [
                    {x: startX, y: startY},
                    {x: (startX - 1 + tileCount) % tileCount, y: startY},
                    {x: (startX - 2 + tileCount) % tileCount, y: startY}
                ],
                size: 1.5,
                hp: 3, 
                maxHp: 3,
                moveTimer: 0,
                moveInterval: 150, // 兩倍速
                dirX: 1,
                dirY: 0
            });
        }
    } else if (level === 5) {
        bossNameLabel.textContent = "LEVEL 5: 巨龍 (DRAGON)";
        enemies.push({
            type: 'dragon',
            x: Math.floor(tileCount / 2),
            y: Math.floor(tileCount / 2),
            size: 4, // 巨大化，4x4 尺寸
            hp: 40,
            state: 'flying', // flying, resting, charging
            timer: 5000,
            moveTimer: 0,
            moveInterval: 60, // 極速
            angle: 0
        });
    }
    
    boss = {
        enemies: enemies,
        maxHp: enemies.reduce((sum, e) => sum + (e.hp || 1), 0),
        currentHp: enemies.reduce((sum, e) => sum + (e.hp || 1), 0)
    };
    updateBossHp();
}

function updateBossHp() {
    const percent = (boss.currentHp / boss.maxHp) * 100;
    bossHpFill.style.width = percent + '%';
}

function victory(msg) {
    isVictoryScreen = true;
    isGameRunning = false;
    clearTimeout(gameTimeout);
    playSound('victory');
    stopBGM();
    
    // 更新勝利訊息
    const victoryTitle = document.querySelector('#victory-screen h2');
    const victoryMsg = document.querySelector('#victory-screen p');
    
    if (msg) {
        victoryTitle.textContent = "LEVEL COMPLETE!";
        victoryMsg.textContent = msg;
    } else {
        victoryTitle.textContent = "LEVEL CLEAR!";
        victoryMsg.textContent = "WELL DONE!";
    }
    
    victoryScreen.classList.remove('hidden');
}

function nextLevel() {
    isVictoryScreen = false;
    victoryScreen.classList.add('hidden');
    level++;
    levelElement.textContent = level;
    
    // 清除舊的物件以防干擾新關卡
    boss = null;
    if (bossContainer) bossContainer.classList.add('hidden');
    
    resetLevel();

    isGameRunning = false; // 過場時先不跑邏輯
    if (gameTimeout) clearTimeout(gameTimeout);
    if (renderAnimationId) cancelAnimationFrame(renderAnimationId);

    startTransition(() => {
        isGameRunning = true;
        gameLogic();
        playBGM();
    });
    if (renderAnimationId) cancelAnimationFrame(renderAnimationId);
    renderAnimationId = null;
    renderLoop();
}

function startTransition(callback) {
    isTransitioning = true;
    transitionStartTime = Date.now();
    // 隨機選擇一種過場方式，加入新的方塊陣效果
    const types = ['snake_block', 'waterfall', 'kaleidoscope', 'grid'];
    transitionType = types[Math.floor(Math.random() * types.length)];
    
    // 過場期間暫時不執行遊戲邏輯，但要維持繪圖
    if (gameTimeout) clearTimeout(gameTimeout);
    
    setTimeout(() => {
        isTransitioning = false;
        callback();
    }, transitionDuration);
}

function gameLogic() {
    if (!isGameRunning) return;

    update();
    
    // 更新所有蛇的狀態計時器
    snakes.forEach(snake => {
        if (snake.invincibilityTimer > 0) {
            snake.invincibilityTimer -= currentSpeed;
            if (snake.invincibilityTimer <= 0) {
                snake.isInvincible = false;
            }
        }

        if (snake.bigHeadTimer > 0) {
            snake.bigHeadTimer -= currentSpeed;
            if (snake.bigHeadGraceTimer > 0) snake.bigHeadGraceTimer -= currentSpeed;
            
            if (snake.bigHeadTimer <= 0) {
                snake.isBigHead = false;
                snake.bigHeadGraceTimer = 0;
            }
        }
    });

    // 更新狀態列顯示 (以 P1 為主或綜合顯示)
    const p1 = snakes.find(s => s.id === 'p1');
    if (p1) {
        if (p1.invincibilityTimer > 0) {
            const seconds = Math.ceil(p1.invincibilityTimer / 1000);
            statusText.textContent = `P1 INVINCIBLE: ${seconds}s`;
            statusBar.classList.remove('hidden');
            if (seconds <= 3) statusBar.classList.add('warning');
            else statusBar.classList.remove('warning');
        } else if (p1.bigHeadTimer > 0) {
            const seconds = Math.ceil(p1.bigHeadTimer / 1000);
            statusText.textContent = p1.bigHeadGraceTimer > 0 ? `P1 BIG HEAD (GRACE): ${seconds}s` : `P1 BIG HEAD: ${seconds}s`;
            statusBar.classList.remove('hidden');
            if (seconds <= 3) statusBar.classList.add('warning');
            else statusBar.classList.remove('warning');
        } else {
            statusBar.classList.add('hidden');
        }
    }

    // 隨機生成物品
    if (!specialItem && Math.random() < 0.08) spawnSpecialItem();
    if (!wormholes && Math.random() < 0.02) spawnWormholes();

    if (specialItem) {
        specialItem.ttl -= currentSpeed;
        if (specialItem.ttl <= 0) specialItem = null;
    }
    if (wormholes) {
        wormholes.ttl -= currentSpeed;
        if (wormholes.ttl <= 0) wormholes = null;
    }

    // 更新魔王邏輯
    if (boss) {
        updateBossLogic();
    }

    if (isGameRunning) {
        gameTimeout = setTimeout(gameLogic, currentSpeed);
    }
}

function updateBossLogic() {
    if (!boss || !boss.enemies) return;
    
    boss.enemies.forEach(enemy => {
        if (enemy.flashTimer > 0) enemy.flashTimer -= currentSpeed;
        
        switch (enemy.type) {
            case 'caterpillar':
                enemy.moveTimer += currentSpeed;
                if (enemy.moveTimer >= enemy.moveInterval) {
                    enemy.moveTimer = 0;
                    // 隨機轉向
                    if (Math.random() < 0.2) {
                        const rand = Math.random();
                        if (rand < 0.25) { enemy.dirX = 1; enemy.dirY = 0; }
                        else if (rand < 0.5) { enemy.dirX = -1; enemy.dirY = 0; }
                        else if (rand < 0.75) { enemy.dirX = 0; enemy.dirY = 1; }
                        else { enemy.dirX = 0; enemy.dirY = -1; }
                    }
                    
                    // 移動身體
                    const head = enemy.segments[0];
                    const newX = (head.x + enemy.dirX + tileCount) % tileCount;
                    const newY = (head.y + enemy.dirY + tileCount) % tileCount;
                    
                    enemy.segments.unshift({x: newX, y: newY});
                    enemy.segments.pop();
                    
                    // 同步主體座標方便碰撞計算 (這裡是中心參考)
                    enemy.x = newX;
                    enemy.y = newY;
                }
                break;
                
            case 'frog':
                enemy.timer -= currentSpeed;
                if (enemy.state === 'idle' && enemy.timer <= 0) {
                    enemy.state = 'jumping';
                    enemy.timer = 500;
                    enemy.x = Math.floor(Math.random() * (tileCount - 2));
                    enemy.y = Math.floor(Math.random() * (tileCount - 2));
                } else if (enemy.state === 'jumping' && enemy.timer <= 0) {
                    enemy.state = 'idle';
                    enemy.timer = 2000;
                }
                break;
                
            case 'chick':
                enemy.moveTimer += currentSpeed;
                if (enemy.moveTimer >= enemy.moveInterval) {
                    enemy.moveTimer = 0;
                    enemy.x += (Math.random() > 0.5 ? 1 : -1);
                    enemy.y += (Math.random() > 0.5 ? 1 : -1);
                }
                break;
                
            case 'mouse':
                enemy.moveTimer += currentSpeed;
                if (enemy.moveTimer >= enemy.moveInterval) {
                    enemy.moveTimer = 0;
                    // 老鼠隨機亂竄，頻率更高
                    if (Math.random() < 0.4) {
                        const rand = Math.random();
                        if (rand < 0.25) { enemy.dirX = 1; enemy.dirY = 0; }
                        else if (rand < 0.5) { enemy.dirX = -1; enemy.dirY = 0; }
                        else if (rand < 0.75) { enemy.dirX = 0; enemy.dirY = 1; }
                        else { enemy.dirX = 0; enemy.dirY = -1; }
                    }
                    
                    const head = enemy.segments[0];
                    const newX = (head.x + enemy.dirX * 1 + tileCount) % tileCount;
                    const newY = (head.y + enemy.dirY * 1 + tileCount) % tileCount;
                    
                    enemy.segments.unshift({x: newX, y: newY});
                    enemy.segments.pop();
                    
                    enemy.x = newX;
                    enemy.y = newY;
                }
                break;
                
            case 'dragon':
                enemy.timer -= currentSpeed;
                if (enemy.state === 'flying') {
                    enemy.moveTimer += currentSpeed;
                    if (enemy.moveTimer >= enemy.moveInterval) {
                        enemy.moveTimer = 0;
                        // 螺旋路徑或隨機追逐
                        enemy.angle += 0.2;
                        enemy.x += Math.cos(enemy.angle) * 1.5;
                        enemy.y += Math.sin(enemy.angle) * 1.5;
                    }
                    if (enemy.timer <= 0) {
                        enemy.state = 'resting';
                        enemy.timer = 1500;
                    }
                } else if (enemy.state === 'resting') {
                    if (enemy.timer <= 0) {
                        enemy.state = 'charging';
                        enemy.timer = 2000;
                    }
                } else if (enemy.state === 'charging') {
                    enemy.moveTimer += currentSpeed;
                    if (enemy.moveTimer >= enemy.moveInterval / 2) {
                        enemy.moveTimer = 0;
                        // 快速向蛇的方向偏移
                        const p1 = snakes[0];
                        enemy.x += (p1.x > enemy.x ? 1.5 : -1.5);
                        enemy.y += (p1.y > enemy.y ? 1.5 : -1.5);
                    }
                    if (enemy.timer <= 0) {
                        enemy.state = 'flying';
                        enemy.timer = 5000;
                    }
                }
                break;
        }
        
        enemy.x = Math.max(0, Math.min(tileCount - (enemy.size || 1), enemy.x));
        enemy.y = Math.max(0, Math.min(tileCount - (enemy.size || 1), enemy.y));
    });
}

function renderLoop() {
    if (!isGameRunning && !isTransitioning) {
        renderAnimationId = null;
        return;
    }
    draw();
    renderAnimationId = requestAnimationFrame(renderLoop);
}

function reverseSnake(snake) {
    snake.trail.reverse();
    const newHead = snake.trail[snake.trail.length - 1];
    snake.x = newHead.x;
    snake.y = newHead.y;
    if (snake.trail.length > 1) {
        const neck = snake.trail[snake.trail.length - 2];
        snake.velocityX = snake.x - neck.x;
        snake.velocityY = snake.y - neck.y;
        if (snake.velocityX > 1) snake.velocityX = -1;
        if (snake.velocityX < -1) snake.velocityX = 1;
        if (snake.velocityY > 1) snake.velocityY = -1;
        if (snake.velocityY < -1) snake.velocityY = 1;
    } else {
        snake.velocityX *= -1;
        snake.velocityY *= -1;
    }
    snake.lastVelocityX = snake.velocityX;
    snake.lastVelocityY = snake.velocityY;
}

function update() {
    snakes.forEach(snake => {
        if (snake.isDead) return;

        // 電腦 AI 邏輯
        if (snake.isAI) {
            updateAI(snake);
        }

        snake.x += snake.velocityX;
        snake.y += snake.velocityY;

        // 牆壁穿過
        if (snake.x < 0) snake.x = tileCount - 1;
        if (snake.x > tileCount - 1) snake.x = 0;
        if (snake.y < 0) snake.y = tileCount - 1;
        if (snake.y > tileCount - 1) snake.y = 0;

        // 定義頭部涵蓋的格子 (大頭時 3x3)
        const headCells = [];
        if (snake.isBigHead) {
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    let tx = (snake.x + dx + tileCount) % tileCount;
                    let ty = (snake.y + dy + tileCount) % tileCount;
                    headCells.push({ x: tx, y: ty });
                }
            }
        } else {
            headCells.push({ x: snake.x, y: snake.y });
        }
        snake.headCells = headCells; // 暫存用於後續判斷
    });

    // 碰撞檢測
    snakes.forEach(snake => {
        if (snake.isDead) return;

        const headCells = snake.headCells;

        // 0. 對撞檢測 (Head-to-Head)
        for (let otherSnake of snakes) {
            if (snake === otherSnake) continue;
            if (otherSnake.isDead) continue;
            if (snake.x === otherSnake.x && snake.y === otherSnake.y) {
                snake.isDead = true;
                otherSnake.isDead = true;
                gameOver();
                return;
            }
        }

        // 1. 魔王碰撞檢測
        if (boss && boss.enemies) {
            let anyHit = false;
            boss.enemies.forEach((enemy, index) => {
                const size = enemy.size || 1;
                let hitEnemy = false;
                
                if (enemy.segments) {
                    for (let seg of enemy.segments) {
                        for (let head of headCells) {
                            if (head.x === seg.x && head.y === seg.y) {
                                hitEnemy = true; break;
                            }
                        }
                        if (hitEnemy) break;
                    }
                } else {
                    for (let head of headCells) {
                        if (head.x >= enemy.x && head.x < enemy.x + size && head.y >= enemy.y && head.y < enemy.y + size) {
                            hitEnemy = true; break;
                        }
                    }
                }

                if (hitEnemy) {
                    if (!enemy.flashTimer || enemy.flashTimer <= 0) {
                        enemy.hp--;
                        boss.currentHp--;
                        playSound('boss_hit');
                        enemy.flashTimer = 500;
                        updateBossHp();
                        if (enemy.hp <= 0) boss.enemies.splice(index, 1);
                        if (boss.enemies.length === 0) {
                            boss = null;
                            bossContainer.classList.add('hidden');
                            victory();
                        }
                    }
                    anyHit = true;
                }
            });
            if (anyHit) return; // 撞到魔王不算撞到身體
        }

        // 2. 撞到自己或別人的身體
        if (!snake.isInvincible && snake.bigHeadGraceTimer <= 0) {
            for (let otherSnake of snakes) {
                const skipSegments = (snake === otherSnake && snake.isBigHead) ? 4 : (snake === otherSnake ? 0 : -1);
                for (let i = 0; i < otherSnake.trail.length - (skipSegments + 1); i++) {
                    for (let head of headCells) {
                        if (otherSnake.trail[i].x === head.x && otherSnake.trail[i].y === head.y) {
                            snake.isDead = true;
                            gameOver();
                            return;
                        }
                    }
                }
            }
        }

        // 更新軌跡
        snake.trail.push({ x: snake.x, y: snake.y });
        while (snake.trail.length > snake.tail) snake.trail.shift();

        snake.lastVelocityX = snake.velocityX;
        snake.lastVelocityY = snake.velocityY;

        // 3. 吃食物
        let foodHit = false;
        for (let head of headCells) {
            if (head.x === foodX && head.y === foodY) {
                foodHit = true; break;
            }
        }

        if (foodHit) {
            snake.tail++;
            score++;
            snake.score++;
            foodCountInLevel++;
            scoreElement.textContent = score;
            playSound('eat');
            
            const effectiveDecrement = speedDecrement + (level - 1) * 0.5;
            if (currentSpeed > minSpeed) currentSpeed -= effectiveDecrement;
            
            if (!boss && foodCountInLevel >= 10) {
                spawnBoss();
            }
            placeFood();
        }

        // 4. 吃特殊物品
        if (specialItem) {
            let itemHit = false;
            for (let head of headCells) {
                if (head.x === specialItem.x && head.y === specialItem.y) {
                    itemHit = true; break;
                }
            }
            if (itemHit) {
                if (specialItem.type === 'boost3') { snake.tail += 3; score += 3; }
                else if (specialItem.type === 'boost5') { snake.tail += 5; score += 5; }
                else if (specialItem.type === 'invincible') { snake.isInvincible = true; snake.invincibilityTimer = 15000; }
                else if (specialItem.type === 'bigHead') { 
                    snake.isBigHead = true; 
                    snake.bigHeadTimer = 10000; 
                    snake.bigHeadGraceTimer = 3000;
                }
                else if (specialItem.type === 'speedReset') {
                    if (speedResetCount < maxSpeedResets) {
                        currentSpeed = baseSpeed;
                        speedResetCount++;
                        statusText.textContent = `SPEED RESET! (${maxSpeedResets - speedResetCount} LEFT)`;
                        statusBar.classList.remove('hidden');
                        setTimeout(() => { if(!snake.isInvincible && !snake.isBigHead) statusBar.classList.add('hidden'); }, 2000);
                    }
                } else if (specialItem.type === 'reverse') {
                    reverseSnake(snake);
                    playSound('reverse');
                }
                scoreElement.textContent = score;
                playSound('powerup');
                specialItem = null;
            }
        }

        // 5. 蟲洞
        if (wormholes) {
            for (let head of headCells) {
                if (head.x === wormholes.a.x && head.y === wormholes.a.y) {
                    snake.x = wormholes.b.x; snake.y = wormholes.b.y; 
                    if (snake.isBigHead) snake.bigHeadGraceTimer = 1000;
                    playSound('teleport'); break;
                } else if (head.x === wormholes.b.x && head.y === wormholes.b.y) {
                    snake.x = wormholes.a.x; snake.y = wormholes.a.y; 
                    if (snake.isBigHead) snake.bigHeadGraceTimer = 1000;
                    playSound('teleport'); break;
                }
            }
        }
    });
}

function updateAI(snake) {
    // 簡單 AI: 朝向食物移動，避開牆壁和身體
    const head = { x: snake.x, y: snake.y };
    let bestDir = { x: snake.velocityX, y: snake.velocityY };
    
    // 可能的方向
    const dirs = [
        { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }
    ];

    // 排除與當前方向相反的方向
    const filteredDirs = dirs.filter(d => !(d.x === -snake.lastVelocityX && d.y === -snake.lastVelocityY));

    // 評分每個方向
    let bestScore = -Infinity;

    filteredDirs.forEach(d => {
        const nextX = (snake.x + d.x + tileCount) % tileCount;
        const nextY = (snake.y + d.y + tileCount) % tileCount;
        
        let score = 0;
        
        // 距離食物越近分數越高
        const dist = Math.abs(nextX - foodX) + Math.abs(nextY - foodY);
        score -= dist;

        // 檢查碰撞
        let collision = false;
        snakes.forEach(s => {
            for (let seg of s.trail) {
                if (seg.x === nextX && seg.y === nextY) {
                    collision = true;
                    break;
                }
            }
        });

        if (collision) score -= 1000;

        // 檢查魔王碰撞 (避開魔王)
        if (boss && boss.enemies) {
            boss.enemies.forEach(enemy => {
                const size = enemy.size || 1;
                if (nextX >= enemy.x && nextX < enemy.x + size && nextY >= enemy.y && nextY < enemy.y + size) {
                    score -= 500; // 避開魔王區域
                }
            });
        }

        if (score > bestScore) {
            bestScore = score;
            bestDir = d;
        }
    });

    snake.velocityX = bestDir.x;
    snake.velocityY = bestDir.y;
}

function resetLevel() {
    foodCountInLevel = 0;
    // 隨關卡增加初始速度
    currentSpeed = Math.max(minSpeed, baseSpeed - (level - 1) * 15); 
    placeFood(false);
    specialItem = null;
    wormholes = null;
    boss = null;
    if (bossContainer) bossContainer.classList.add('hidden');

    if (currentGameMode === MODES.SINGLE) {
        if (snakes[0]) snakes[0].reset(10, 10, 1, 0);
    } else if (snakes.length >= 2) {
        if (snakes[0]) snakes[0].reset(5, 10, 1, 0);
        if (snakes[1]) snakes[1].reset(15, 20, -1, 0);
    }
}

function draw() {
    if (isTransitioning) {
        drawTransition();
        return;
    }
    ctx.fillStyle = '#0b0e14';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const time = Date.now() / 20;

    // 畫魔王/敵對生物
    if (boss && boss.enemies) {
        boss.enemies.forEach(enemy => {
            const isFlashing = enemy.flashTimer > 0 && Math.floor(time/5) % 2 === 0;
            if (!isFlashing) {
                ctx.shadowBlur = 20;
                const size = enemy.size || 1;
                const px = enemy.x * gridSize;
                const py = enemy.y * gridSize;
                const pSize = size * gridSize;

                switch (enemy.type) {
                    case 'caterpillar':
                        enemy.segments.forEach((seg, sIdx) => {
                            ctx.fillStyle = sIdx === 0 ? '#00ff00' : '#00dd00';
                            ctx.shadowColor = '#00ff00';
                            ctx.beginPath();
                            ctx.arc(seg.x * gridSize + gridSize/2, seg.y * gridSize + gridSize/2, gridSize/2 - (sIdx * 2), 0, Math.PI*2);
                            ctx.fill();
                            if (sIdx === 0) {
                                ctx.fillStyle = 'black';
                                ctx.fillRect(seg.x * gridSize + 4, seg.y * gridSize + 6, 2, 2);
                                ctx.fillRect(seg.x * gridSize + gridSize - 6, seg.y * gridSize + 6, 2, 2);
                            }
                        });
                        break;
                    case 'frog':
                        ctx.fillStyle = enemy.state === 'jumping' ? '#55ff55aa' : '#228B22';
                        ctx.shadowColor = '#00ff00';
                        drawRoundedRect(px, py, pSize, pSize, 10);
                        ctx.fillStyle = 'white';
                        ctx.fillRect(px + 8, py + 4, 6, 6);
                        ctx.fillRect(px + pSize - 14, py + 4, 6, 6);
                        break;
                    case 'chick':
                        ctx.fillStyle = '#FFD700';
                        ctx.shadowColor = '#ffff00';
                        drawRoundedRect(px, py, pSize, pSize, 15);
                        ctx.fillStyle = '#FFA500';
                        ctx.fillRect(px + pSize/2 - 5, py + pSize/2, 10, 8);
                        ctx.fillStyle = 'black';
                        ctx.fillRect(px + 6, py + 8, 4, 4);
                        ctx.fillRect(px + pSize - 10, py + 8, 4, 4);
                        break;
                    case 'mouse':
                        enemy.segments.forEach((seg, sIdx) => {
                            ctx.fillStyle = sIdx === 0 ? '#888888' : '#777777';
                            ctx.shadowColor = '#aaaaaa';
                            const mpx = seg.x * gridSize;
                            const mpy = seg.y * gridSize;
                            ctx.beginPath();
                            ctx.ellipse(mpx + gridSize/2, mpy + gridSize/2, gridSize/2, gridSize/3, 0, 0, Math.PI*2);
                            ctx.fill();
                            if (sIdx === 0) {
                                ctx.beginPath();
                                ctx.arc(mpx + 4, mpy + 4, 4, 0, Math.PI*2);
                                ctx.arc(mpx + gridSize - 4, mpy + 4, 4, 0, Math.PI*2);
                                ctx.fill();
                            }
                        });
                        break;
                    case 'dragon':
                        const dragonHue = (time * 2) % 360;
                        ctx.fillStyle = `hsl(${dragonHue}, 100%, 40%)`;
                        ctx.shadowColor = `hsl(${dragonHue}, 100%, 50%)`;
                        const flap = Math.sin(time / 5) * 30;
                        ctx.beginPath();
                        ctx.moveTo(px + pSize/2, py + pSize/2);
                        ctx.lineTo(px - 40, py - flap);
                        ctx.lineTo(px + pSize + 40, py - flap);
                        ctx.closePath();
                        ctx.fill();
                        drawRoundedRect(px, py, pSize, pSize, 20);
                        ctx.fillStyle = 'red';
                        ctx.shadowBlur = 15;
                        ctx.shadowColor = 'red';
                        ctx.beginPath();
                        ctx.arc(px + pSize/4, py + pSize/3, 8, 0, Math.PI*2);
                        ctx.arc(px + 3*pSize/4, py + pSize/3, 8, 0, Math.PI*2);
                        ctx.fill();
                        break;
                }
            }
        });
        ctx.shadowBlur = 0;
    }

    // 蟲洞
    if (wormholes) {
        const drawPortal = (p) => {
            const rot = time / 10;
            ctx.shadowBlur = 20; ctx.shadowColor = '#8a2be2'; ctx.fillStyle = '#1a0033';
            ctx.beginPath(); ctx.arc(p.x * gridSize + gridSize/2, p.y * gridSize + gridSize/2, gridSize/1.5, 0, Math.PI*2); ctx.fill();
            ctx.strokeStyle = '#8a2be2'; ctx.lineWidth = 2;
            for(let j=0; j<3; j++) {
                ctx.beginPath(); ctx.arc(p.x * gridSize + gridSize/2, p.y * gridSize + gridSize/2, (gridSize/2) * (j/3 + 0.3), rot + j, rot + j + 2); ctx.stroke();
            }
        };
        drawPortal(wormholes.a); drawPortal(wormholes.b);
    }

    // 食物
    if (!boss) {
        let foodHue = (time * 2) % 360;
        ctx.fillStyle = `hsl(${foodHue}, 100%, 60%)`; ctx.shadowBlur = 20; ctx.shadowColor = `hsl(${foodHue}, 100%, 50%)`;
        ctx.beginPath(); ctx.arc(foodX * gridSize + gridSize/2, foodY * gridSize + gridSize/2, gridSize/2 - 2, 0, Math.PI*2); ctx.fill();
    }

    // 特殊物品
    if (specialItem) {
        ctx.shadowBlur = 25; const x = specialItem.x * gridSize; const y = specialItem.y * gridSize;
        if (specialItem.type === 'boost3') { ctx.fillStyle = '#00ffff'; ctx.shadowColor = '#00ffff'; ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4); ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px "Press Start 2P"'; ctx.fillText('3', x + 6, y + gridSize - 4); }
        else if (specialItem.type === 'boost5') { ctx.fillStyle = '#ff00ff'; ctx.shadowColor = '#ff00ff'; ctx.fillRect(x + 1, y + 1, gridSize - 2, gridSize - 2); ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px "Press Start 2P"'; ctx.fillText('5', x + 6, y + gridSize - 4); }
        else if (specialItem.type === 'invincible') { ctx.fillStyle = '#ffff00'; ctx.shadowColor = '#ffff00'; const centerX = x + gridSize/2; const centerY = y + gridSize/2; ctx.beginPath(); for(let i=0; i<5; i++) { ctx.lineTo(centerX + Math.cos((18+i*72)/180*Math.PI)*10, centerY - Math.sin((18+i*72)/180*Math.PI)*10); ctx.lineTo(centerX + Math.cos((54+i*72)/180*Math.PI)*5, centerY - Math.sin((54+i*72)/180*Math.PI)*5); } ctx.closePath(); ctx.fill(); }
        else if (specialItem.type === 'bigHead') { ctx.fillStyle = '#ff4444'; ctx.shadowColor = '#ff4444'; ctx.beginPath(); ctx.arc(x+gridSize/2, y+gridSize/2, gridSize/2, 0, Math.PI*2); ctx.fill(); ctx.fillStyle='#fff'; ctx.font='bold 10px sans-serif'; ctx.fillText('BIG', x, y+gridSize-2); }
        else if (specialItem.type === 'speedReset') { ctx.fillStyle = '#00ff00'; ctx.shadowColor = '#00ff00'; ctx.beginPath(); ctx.arc(x + gridSize/2, y + gridSize/2, gridSize/2 - 2, 0, Math.PI*2); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x + gridSize/2, y + gridSize/2); ctx.lineTo(x + gridSize/2, y + 4); ctx.stroke(); }
        else if (specialItem.type === 'reverse') { ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ffffff'; ctx.font = 'bold 24px "Press Start 2P"'; ctx.fillText('⇄', x - 4, y + gridSize + 4); }
    }

    // 畫所有蛇
    snakes.forEach(snake => {
        if (snake.isDead) return;

        for (let i = 0; i < snake.trail.length; i++) {
            let hue = (i * 10 + time) % 360;
            let isHead = i === snake.trail.length - 1;
            
            let flash = false;
            if (snake.isInvincible && Math.floor(time/5) % 2 === 0) flash = true;

            if (isHead) {
                ctx.shadowBlur = 25;
                if (snake.isBigHead) {
                    const isBigFlash = (snake.bigHeadTimer < 3000 || snake.bigHeadGraceTimer > 0) && Math.floor(time/3) % 2 === 0;
                    if (!isBigFlash) {
                        ctx.fillStyle = snake.isInvincible ? (flash ? '#ffffff' : '#ffff00') : '#ffffff';
                        ctx.shadowColor = snake.isInvincible ? '#ffff00' : snake.color;
                        for (let dx = -1; dx <= 1; dx++) {
                            for (let dy = -1; dy <= 1; dy++) {
                                let tx = (snake.trail[i].x + dx + tileCount) % tileCount;
                                let ty = (snake.trail[i].y + dy + tileCount) % tileCount;
                                ctx.fillRect(tx * gridSize + 1, ty * gridSize + 1, gridSize - 2, gridSize - 2);
                            }
                        }
                    }
                } else {
                    ctx.fillStyle = snake.isInvincible ? (flash ? '#ffffff' : '#ffff00') : '#ffffff';
                    ctx.shadowColor = snake.isInvincible ? '#ffff00' : snake.color;
                    ctx.fillRect(snake.trail[i].x * gridSize + 1, snake.trail[i].y * gridSize + 1, gridSize - 2, gridSize - 2);
                }
            } else {
                ctx.fillStyle = snake.isInvincible ? (flash ? '#ffffff' : '#ffff00') : snake.color;
                ctx.shadowBlur = 15;
                ctx.shadowColor = snake.isInvincible ? '#ffff00' : snake.color;
                ctx.globalAlpha = 0.8; // 身體稍微透明
                ctx.fillRect(snake.trail[i].x * gridSize + 1, snake.trail[i].y * gridSize + 1, gridSize - 2, gridSize - 2);
                ctx.globalAlpha = 1.0;
            }
        }
    });

    ctx.shadowBlur = 0;
}

function drawTransition() {
    const elapsed = Date.now() - transitionStartTime;
    const progress = elapsed / transitionDuration;
    const time = Date.now() / 20;

    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    switch (transitionType) {
        case 'snake_block':
            // 貪食蛇方塊陣：一格一格填充畫面
            const totalCells = tileCount * tileCount;
            const cellsToDraw = Math.floor(progress * totalCells * 1.2); // 稍微加速填充
            for (let i = 0; i < Math.min(cellsToDraw, totalCells); i++) {
                const gx = i % tileCount;
                const gy = Math.floor(i / tileCount);
                const hue = (i * 0.5 + time) % 360;
                ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
                ctx.shadowBlur = 10;
                ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
                ctx.fillRect(gx * gridSize + 1, gy * gridSize + 1, gridSize - 2, gridSize - 2);
            }
            break;

        case 'waterfall':
            // 瀑布效果：改為更像貪食蛇方塊落下的感覺
            for (let x = 0; x < tileCount; x++) {
                const speed = 1 + (x % 3);
                const offset = Math.floor((time * speed) % (tileCount + 10));
                for (let y = 0; y < 5; y++) {
                    const drawY = (offset - y + tileCount) % tileCount;
                    const hue = (x * 10 + drawY * 5 + time) % 360;
                    ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
                    ctx.fillRect(x * gridSize + 1, drawY * gridSize + 1, gridSize - 2, gridSize - 2);
                }
            }
            break;

        case 'kaleidoscope':
            // 萬花筒效果：改為方塊組成
            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;
            const numPoints = 8;
            ctx.save();
            ctx.translate(centerX, centerY);
            for (let i = 0; i < numPoints; i++) {
                ctx.rotate((Math.PI * 2) / numPoints);
                for (let j = 0; j < 6; j++) {
                    const dist = (j * gridSize * 2 + time * 3) % (canvas.width / 2);
                    const hue = (i * 45 + j * 20 + time) % 360;
                    ctx.fillStyle = `hsl(${hue}, 100%, 60%)`;
                    ctx.shadowBlur = 10;
                    ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
                    ctx.fillRect(dist, 0, gridSize - 4, gridSize - 4);
                }
            }
            ctx.restore();
            break;

        case 'grid':
            // 強化原本的閃爍點陣，更有方塊感
            const density = Math.floor(progress * 200);
            for (let i = 0; i < density; i++) {
                const gx = Math.floor(Math.abs(Math.sin(i + time)) * tileCount);
                const gy = Math.floor(Math.abs(Math.cos(i * 1.5 + time)) * tileCount);
                const hue = (gx * 10 + gy * 10 + time) % 360;
                ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
                ctx.shadowBlur = 15;
                ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
                ctx.fillRect(gx * gridSize + 1, gy * gridSize + 1, gridSize - 2, gridSize - 2);
            }
            break;
    }

    // 顯示 Loading 或準備字樣
    ctx.shadowBlur = 20;
    ctx.shadowColor = 'white';
    ctx.fillStyle = 'white';
    ctx.font = '30px "Press Start 2P"';
    ctx.textAlign = 'center';
    ctx.fillText('LEVEL ' + level, canvas.width / 2, canvas.height / 2);
}

function drawRoundedRect(x, y, width, height, radius) {
    ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.lineTo(x + width - radius, y); ctx.quadraticCurveTo(x + width, y, x + width, y + radius); ctx.lineTo(x + width, y + height - radius); ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height); ctx.lineTo(x + radius, y + height); ctx.quadraticCurveTo(x, y + height, x, y + height - radius); ctx.lineTo(x, y + radius); ctx.quadraticCurveTo(x, y, x + radius, y); ctx.closePath(); ctx.fill();
}

function spawnSpecialItem() {
    const types = ['boost3', 'boost5', 'invincible', 'reverse', 'bigHead'];
    if (speedResetCount < maxSpeedResets) types.push('speedReset');
    specialItem = { x: Math.floor(Math.random() * tileCount), y: Math.floor(Math.random() * tileCount), type: types[Math.floor(Math.random() * types.length)], ttl: 8000 };
}

function spawnWormholes() {
    const aliveSnakes = snakes.filter(s => !s.isDead);
    let portalA, portalB;

    if (aliveSnakes.length > 0) {
        // 入口 A：接近所有玩家的平均中心位置
        const avgX = aliveSnakes.reduce((sum, s) => sum + s.x, 0) / aliveSnakes.length;
        const avgY = aliveSnakes.reduce((sum, s) => sum + s.y, 0) / aliveSnakes.length;
        
        // 增加一點輕微隨機偏移，讓位置更自然
        portalA = {
            x: Math.floor(Math.max(0, Math.min(tileCount - 1, avgX + (Math.random() * 6 - 3)))),
            y: Math.floor(Math.max(0, Math.min(tileCount - 1, avgY + (Math.random() * 6 - 3))))
        };

        // 出口 B：靠近目標 (食物/蛋)
        // 放在食物周圍 2-4 格的範圍內，作為捷徑但不是直接重疊
        const angle = Math.random() * Math.PI * 2;
        const dist = 2 + Math.random() * 2;
        portalB = {
            x: Math.floor(Math.max(0, Math.min(tileCount - 1, foodX + Math.cos(angle) * dist))),
            y: Math.floor(Math.max(0, Math.min(tileCount - 1, foodY + Math.sin(angle) * dist)))
        };
        
        // 確保兩個傳送門位置不重疊
        if (portalA.x === portalB.x && portalA.y === portalB.y) {
            portalB.x = (portalB.x + 2) % tileCount;
        }
    } else {
        portalA = { x: Math.floor(Math.random() * tileCount), y: Math.floor(Math.random() * tileCount) };
        portalB = { x: Math.floor(Math.random() * tileCount), y: Math.floor(Math.random() * tileCount) };
    }

    wormholes = { a: portalA, b: portalB, ttl: 15000 };
}

function placeFood(playEffect = true) {
    if (playEffect) playSound('eat');
    let validPosition = false;
    while (!validPosition) {
        foodX = Math.floor(Math.random() * tileCount);
        foodY = Math.floor(Math.random() * tileCount);
        validPosition = true;
        // 檢查所有蛇的身體
        for (let snake of snakes) {
            for (let segment of snake.trail) {
                if (segment.x === foodX && segment.y === foodY) {
                    validPosition = false;
                    break;
                }
            }
            if (!validPosition) break;
        }
    }
}

function keyDownEvent(e) {
    if (isVictoryScreen) {
        nextLevel();
        return;
    }
    if (isGameOver) {
        startGame();
        return;
    }
    if (!isGameRunning || isTransitioning) return;

    // 避免空白鍵或方向鍵捲動頁面
    if ([32, 37, 38, 39, 40].includes(e.keyCode)) {
        e.preventDefault();
    }

    const p1 = snakes.find(s => s.id === 'p1');
    if (p1 && !p1.isDead) {
        switch (e.keyCode) {
            case 37: changeDirection(p1, 'left'); break;
            case 38: changeDirection(p1, 'up'); break;
            case 39: changeDirection(p1, 'right'); break;
            case 40: changeDirection(p1, 'down'); break;
        }
    }

    const p2 = snakes.find(s => s.id === 'p2');
    if (p2 && !p2.isAI && !p2.isDead) {
        switch (e.keyCode) {
            case 65: changeDirection(p2, 'left'); break;
            case 87: changeDirection(p2, 'up'); break;
            case 68: changeDirection(p2, 'right'); break;
            case 83: changeDirection(p2, 'down'); break;
        }
    }
}

// 統一的方向改變邏輯
function changeDirection(snake, dir) {
    switch (dir) {
        case 'left':
            if (snake.lastVelocityX !== 1) { snake.velocityX = -1; snake.velocityY = 0; }
            break;
        case 'up':
            if (snake.lastVelocityY !== 1) { snake.velocityX = 0; snake.velocityY = -1; }
            break;
        case 'right':
            if (snake.lastVelocityX !== -1) { snake.velocityX = 1; snake.velocityY = 0; }
            break;
        case 'down':
            if (snake.lastVelocityY !== -1) { snake.velocityX = 0; snake.velocityY = 1; }
            break;
    }
}

// 畫面按鍵監聽
document.getElementById('key-up').addEventListener('mousedown', (e) => { e.preventDefault(); const p1 = snakes.find(s => s.id === 'p1'); if (p1) changeDirection(p1, 'up'); });
document.getElementById('key-down').addEventListener('mousedown', (e) => { e.preventDefault(); const p1 = snakes.find(s => s.id === 'p1'); if (p1) changeDirection(p1, 'down'); });
document.getElementById('key-left').addEventListener('mousedown', (e) => { e.preventDefault(); const p1 = snakes.find(s => s.id === 'p1'); if (p1) changeDirection(p1, 'left'); });
document.getElementById('key-right').addEventListener('mousedown', (e) => { e.preventDefault(); const p1 = snakes.find(s => s.id === 'p1'); if (p1) changeDirection(p1, 'right'); });

// 同步支援觸控點擊
document.getElementById('key-up').addEventListener('touchstart', (e) => { e.preventDefault(); const p1 = snakes.find(s => s.id === 'p1'); if (p1) changeDirection(p1, 'up'); });
document.getElementById('key-down').addEventListener('touchstart', (e) => { e.preventDefault(); const p1 = snakes.find(s => s.id === 'p1'); if (p1) changeDirection(p1, 'down'); });
document.getElementById('key-left').addEventListener('touchstart', (e) => { e.preventDefault(); const p1 = snakes.find(s => s.id === 'p1'); if (p1) changeDirection(p1, 'left'); });
document.getElementById('key-right').addEventListener('touchstart', (e) => { e.preventDefault(); const p1 = snakes.find(s => s.id === 'p1'); if (p1) changeDirection(p1, 'right'); });

// 手勢滑動支援
document.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
    
    // 如果在勝利或失敗畫面，點擊螢幕任何地方也可以繼續
    if (isVictoryScreen) { nextLevel(); }
    else if (isGameOver) { startGame(); }
}, false);

document.addEventListener('touchend', e => {
    if (!isGameRunning || isTransitioning) return;
    
    const touchEndX = e.changedTouches[0].screenX;
    const touchEndY = e.changedTouches[0].screenY;
    
    const dx = touchEndX - touchStartX;
    const dy = touchEndY - touchStartY;
    
    // 確保滑動距離夠長，避免誤觸
    if (Math.abs(dx) < 30 && Math.abs(dy) < 30) return;
    
    const p1 = snakes.find(s => s.id === 'p1');
    if (!p1 || p1.isDead) return;

    if (Math.abs(dx) > Math.abs(dy)) {
        // 水平滑動
        if (dx > 0) changeDirection(p1, 'right');
        else changeDirection(p1, 'left');
    } else {
        // 垂直滑動
        if (dy > 0) changeDirection(p1, 'down');
        else changeDirection(p1, 'up');
    }
}, false);

function gameOver() {
    // 挑戰電腦模式的特殊判定
    if (currentGameMode === MODES.VS_CPU) {
        const p1 = snakes.find(s => s.id === 'p1');
        const cpu = snakes.find(s => s.id === 'p2');

        // 如果玩家死了，就是真的 Game Over，不進入下一個關卡
        if (p1 && p1.isDead) {
            // 讓它掉到後面的標準 Game Over 邏輯
        } else if (cpu && cpu.isDead) {
            // 只有電腦死了，玩家還活著，視為勝過電腦並過關
            isGameRunning = false;
            clearTimeout(gameTimeout);
            if (renderAnimationId) cancelAnimationFrame(renderAnimationId);
            renderAnimationId = null;
            stopBGM();

            let resultMsg = "";
            if (p1.score > cpu.score) {
                resultMsg = `YOU WIN! Score: ${p1.score} vs ${cpu.score} (CPU Crashed)`;
            } else if (cpu.score > p1.score) {
                resultMsg = `YOU BEAT THE CPU! But CPU had higher score: ${p1.score} vs ${cpu.score}`;
            } else {
                resultMsg = `CPU CRASHED! It's a draw: ${p1.score} vs ${cpu.score}`;
            }
            victory(resultMsg);
            return;
        }
    }

    isGameRunning = false; 
    isGameOver = true;
    clearTimeout(gameTimeout); 
    if (renderAnimationId) cancelAnimationFrame(renderAnimationId); 
    renderAnimationId = null;
    playSound('gameover');
    stopBGM();

    if (currentGameMode === MODES.SINGLE) {
        winnerText.textContent = "";
    } else {
        const deadSnake = snakes.find(s => s.isDead);
        const aliveSnake = snakes.find(s => !s.isDead);
        if (deadSnake && aliveSnake) {
            if (currentGameMode === MODES.TWO_PLAYER) {
                winnerText.textContent = (aliveSnake.id === 'p1' ? "PLAYER 1 WINS!" : "PLAYER 2 WINS!");
            } else if (currentGameMode === MODES.VS_CPU) {
                // 這裡一定是 P1 死了
                winnerText.textContent = "COMPUTER WINS!";
            }
        } else {
            winnerText.textContent = "DRAW!";
        }
    }

    if (score > highScore) { highScore = score; localStorage.setItem('snake-high-score', highScore); highScoreElement.textContent = highScore; }
    finalScoreElement.textContent = score; gameOverScreen.classList.remove('hidden');
}
