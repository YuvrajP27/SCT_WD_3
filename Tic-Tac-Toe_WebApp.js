// --- UI/UX ENHANCED JS ---

// Page navigation logic
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
    // Hide AI thinking by default
    if (pageId !== 'game') document.getElementById('ai-thinking').style.display = 'none';
}

// Game state variables
let board = Array(9).fill('');
let currentPlayer = 'X';
let playerToken = 'X';
let aiToken = 'O';
let gameMode = 'player'; // 'player' or 'ai'
let aiDifficulty = 'easy';
let gameActive = false;
let scores = { total: 0, wins: 0, losses: 0, draws: 0 };
let matchHistory = [];
let winLine = [];

// Load scores/history from localStorage
function loadStats() {
    const saved = localStorage.getItem('ttt_stats');
    if (saved) {
        const data = JSON.parse(saved);
        scores = data.scores || scores;
        matchHistory = data.matchHistory || matchHistory;
    }
    updateScoreboard();
}

function saveStats() {
    localStorage.setItem('ttt_stats', JSON.stringify({ scores, matchHistory }));
}

// Token selection
function selectToken(token) {
    playerToken = token;
    aiToken = token === 'X' ? 'O' : 'X';
    document.querySelectorAll('.token-btn').forEach(btn => btn.classList.remove('selected'));
    event.target.classList.add('selected');
    checkSetupReady();
}

// Game mode selection
function selectGameMode(mode) {
    gameMode = mode;
    document.querySelectorAll('.btn.btn-secondary').forEach(btn => btn.classList.remove('selected'));
    event.target.classList.add('selected');
    document.getElementById('difficulty-selection').style.display = (mode === 'ai') ? 'block' : 'none';
    checkSetupReady();
}

// Difficulty selection
function selectDifficulty(diff) {
    aiDifficulty = diff;
    document.querySelectorAll('.difficulty-btn').forEach(btn => btn.classList.remove('selected'));
    event.target.classList.add('selected');
    checkSetupReady();
}

// Enable start button if setup is ready
function checkSetupReady() {
    const tokenSelected = document.querySelector('.token-btn.selected');
    const modeSelected = document.querySelector('.btn.btn-secondary.selected');
    const diffSelected = (gameMode === 'ai') ? document.querySelector('.difficulty-btn.selected') : true;
    document.getElementById('start-game-btn').style.display = (tokenSelected && modeSelected && diffSelected) ? 'block' : 'none';
}

// Start game
function startGame() {
    board = Array(9).fill('');
    winLine = [];
    gameActive = true;
    document.getElementById('game-board').innerHTML = '';
    for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.index = i;
        cell.onclick = () => handleCellClick(i);
        cell.setAttribute('tabindex', 0);
        cell.setAttribute('aria-label', `Cell ${i+1}`);
        cell.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') handleCellClick(i); };
        document.getElementById('game-board').appendChild(cell);
    }
    currentPlayer = 'X';
    updateCurrentPlayer();
    showPage('game');
    if (gameMode === 'ai' && aiToken === 'X') aiMove();
}

// Handle cell click
function handleCellClick(idx) {
    if (!gameActive || board[idx]) return;
    if (gameMode === 'ai' && currentPlayer !== playerToken) return;
    makeMove(idx, currentPlayer);
    if (gameActive && gameMode === 'ai' && currentPlayer === aiToken) {
        setTimeout(aiMove, 500);
    }
}

// Make a move
function makeMove(idx, player) {
    if (board[idx] || !gameActive) return;
    board[idx] = player;
    document.querySelectorAll('.cell')[idx].textContent = player;
    if (checkWin(player)) {
        highlightWin(winLine);
        endGame(player === playerToken ? 'win' : 'loss');
    } else if (board.every(cell => cell)) {
        endGame('draw');
    } else {
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
        updateCurrentPlayer();
    }
}

// Update current player display
function updateCurrentPlayer() {
    document.getElementById('current-player').textContent =
        (gameMode === 'ai')
            ? (currentPlayer === playerToken ? "Your Turn" : "AI's Turn")
            : `Player ${currentPlayer}'s Turn`;
    document.getElementById('ai-thinking').style.display =
        (gameMode === 'ai' && currentPlayer === aiToken && gameActive) ? 'block' : 'none';
}

// Check win
function checkWin(player) {
    const wins = [
        [0,1,2],[3,4,5],[6,7,8],
        [0,3,6],[1,4,7],[2,5,8],
        [0,4,8],[2,4,6]
    ];
    for (let line of wins) {
        if (line.every(i => board[i] === player)) {
            winLine = line;
            return true;
        }
    }
    winLine = [];
    return false;
}

// Highlight winning line
function highlightWin(line) {
    if (!line) return;
    line.forEach(i => {
        document.querySelectorAll('.cell')[i].classList.add('win');
    });
}

// End game
function endGame(result) {
    gameActive = false;
    let msg = '';
    if (result === 'win') {
        msg = (gameMode === 'ai') ? "You Win! 🎉" : `Player ${currentPlayer} Wins! 🎉`;
        scores.wins++;
    } else if (result === 'loss') {
        msg = "AI Wins! 🤖";
        scores.losses++;
    } else {
        msg = "It's a Draw! 🤝";
        scores.draws++;
    }
    scores.total++;
    matchHistory.unshift({
        mode: gameMode,
        result: result,
        player: playerToken,
        ai: aiToken,
        difficulty: aiDifficulty,
        date: new Date().toLocaleString()
    });
    if (matchHistory.length > 10) matchHistory.pop();
    saveStats();
    updateScoreboard();
    showModal(msg, result);
}

// AI Move
function aiMove() {
    if (!gameActive) return;
    document.getElementById('ai-thinking').style.display = 'block';
    setTimeout(() => {
        let idx;
        if (aiDifficulty === 'easy') {
            idx = randomMove();
        } else if (aiDifficulty === 'medium') {
            idx = mediumAIMove();
        } else {
            idx = minimaxMove();
        }
        makeMove(idx, aiToken);
        document.getElementById('ai-thinking').style.display = 'none';
    }, 600);
}

// Easy AI: random move
function randomMove() {
    const empty = board.map((v, i) => v ? null : i).filter(i => i !== null);
    return empty[Math.floor(Math.random() * empty.length)];
}

// Medium AI: win/block/random
function mediumAIMove() {
    // Try to win
    for (let i = 0; i < 9; i++) {
        if (!board[i]) {
            board[i] = aiToken;
            if (checkWin(aiToken)) { board[i] = ''; return i; }
            board[i] = '';
        }
    }
    // Try to block player
    for (let i = 0; i < 9; i++) {
        if (!board[i]) {
            board[i] = playerToken;
            if (checkWin(playerToken)) { board[i] = ''; return i; }
            board[i] = '';
        }
    }
    // Else random
    return randomMove();
}

// Hard AI: minimax
function minimaxMove() {
    let bestScore = -Infinity, move;
    for (let i = 0; i < 9; i++) {
        if (!board[i]) {
            board[i] = aiToken;
            let score = minimax(board, 0, false);
            board[i] = '';
            if (score > bestScore) {
                bestScore = score;
                move = i;
            }
        }
    }
    return move;
}

function minimax(b, depth, isMax) {
    if (checkWin(aiToken)) return 10 - depth;
    if (checkWin(playerToken)) return depth - 10;
    if (b.every(cell => cell)) return 0;
    if (isMax) {
        let best = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (!b[i]) {
                b[i] = aiToken;
                best = Math.max(best, minimax(b, depth + 1, false));
                b[i] = '';
            }
        }
        return best;
    } else {
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
            if (!b[i]) {
                b[i] = playerToken;
                best = Math.min(best, minimax(b, depth + 1, true));
                b[i] = '';
            }
        }
        return best;
    }
}

// Modal logic
function showModal(msg, result) {
    document.getElementById('modal-title').textContent = "Game Over!";
    document.getElementById('modal-message').textContent = msg;
    document.getElementById('game-over-modal').style.display = 'flex';
    if (result === 'win') launchConfetti();
    else clearConfetti();
}
function closeModal() {
    document.getElementById('game-over-modal').style.display = 'none';
    clearConfetti();
}

// Reset game (same setup)
function resetGame() {
    closeModal();
    startGame();
}

// Scoreboard update
function updateScoreboard() {
    document.getElementById('total-games').textContent = scores.total;
    document.getElementById('wins').textContent = scores.wins;
    document.getElementById('losses').textContent = scores.losses;
    document.getElementById('draws').textContent = scores.draws;
    const list = document.getElementById('match-history-list');
    list.innerHTML = '';
    if (matchHistory.length === 0) {
        list.innerHTML = '<p style="opacity: 0.7; text-align: center; margin-top: 2rem;">No matches played yet</p>';
    } else {
        matchHistory.forEach(match => {
            const div = document.createElement('div');
            div.className = 'history-item';
            div.innerHTML = `
                <span>${match.date}</span>
                <span>${match.mode === 'ai' ? `AI (${match.difficulty})` : 'VS Player'}</span>
                <span>${match.result === 'win' ? 'Win' : match.result === 'loss' ? 'Loss' : 'Draw'}</span>
            `;
            list.appendChild(div);
        });
    }
}

// Clear history
function clearHistory() {
    if (confirm('Clear all stats and match history?')) {
        scores = { total: 0, wins: 0, losses: 0, draws: 0 };
        matchHistory = [];
        saveStats();
        updateScoreboard();
    }
}

// Confetti animation for win
let confettiTimer;
function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    let W = canvas.width = 320, H = canvas.height = 180;
    let confetti = [];
    for (let i = 0; i < 40; i++) {
        confetti.push({
            x: Math.random() * W,
            y: Math.random() * H,
            r: Math.random() * 8 + 4,
            d: Math.random() * 40,
            color: `hsl(${Math.random()*360},90%,60%)`,
            tilt: Math.random() * 10 - 10
        });
    }
    function draw() {
        ctx.clearRect(0,0,W,H);
        confetti.forEach(c => {
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.r, 0, 2 * Math.PI);
            ctx.fillStyle = c.color;
            ctx.fill();
        });
        update();
    }
    function update() {
        confetti.forEach(c => {
            c.y += Math.cos(c.d) + 2 + c.r/5;
            c.x += Math.sin(c.d);
            if (c.y > H) {
                c.x = Math.random() * W;
                c.y = -10;
            }
        });
    }
    clearConfetti();
    confettiTimer = setInterval(draw, 30);
}
function clearConfetti() {
    clearInterval(confettiTimer);
    const canvas = document.getElementById('confetti-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0,0,canvas.width,canvas.height);
    }
}

// Initial setup
window.onload = function() {
    loadStats();
    document.getElementById('difficulty-selection').style.display = 'none';
    document.getElementById('ai-thinking').style.display = 'none';
    // Setup page navigation for nav links
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
        });
    });
};