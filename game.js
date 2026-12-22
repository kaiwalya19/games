(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const shell = document.getElementById("board-shell");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayCopy = document.getElementById("overlay-copy");
  const overlayButton = document.getElementById("overlay-button");
  const overlayIcon = document.getElementById("overlay-icon");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const lengthEl = document.getElementById("length");
  const statusEl = document.getElementById("status");
  const startButton = document.getElementById("start-button");
  const pauseButton = document.getElementById("pause-button");
  const restartButton = document.getElementById("restart-button");

  const GRID = 21;
  const SIZE = canvas.width;
  const CELL = SIZE / GRID;
  const SPEEDS = { easy: 170, normal: 120, fast: 78 };
  let difficulty = "normal";
  let snake = [];
  let food = { x: 14, y: 10 };
  let direction = { x: 1, y: 0 };
  let nextDirection = { x: 1, y: 0 };
  let directionQueue = [];
  let particles = [];
  let score = 0;
  let best = readBest();
  let newBestThisGame = false;
  let timer = null;
  let state = "ready";
  let touchStart = null;
  let pulseEffect = 0;

  function readBest() {
    try { return Number(localStorage.getItem("kaiwalya-snake-best") || 0); }
    catch (_) { return 0; }
  }

  function saveBest() {
    try { localStorage.setItem("kaiwalya-snake-best", String(best)); }
    catch (_) { }
  }

  function setStatus(value) {
    statusEl.dataset.state = value;
    statusEl.innerHTML = '<span class="state-dot"></span> ' + value.toUpperCase();
  }

  function updateStats() {
    scoreEl.textContent = String(score);
    bestEl.textContent = String(best);
    lengthEl.textContent = String(snake.length);
  }

  function placeFood() {
    const empty = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (!snake.some(part => part.x === x && part.y === y)) empty.push({ x, y });
      }
    }
    if (!empty.length) {
      endGame(true);
      return;
    }
    food = empty[Math.floor(Math.random() * empty.length)];
  }

  function spawnParticles(fx, fy) {
    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3.5;
      particles.push({
        x: (fx + 0.5) * CELL,
        y: (fy + 0.5) * CELL,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        color: Math.random() > 0.5 ? "#ffbd69" : "#55e4bb",
        size: 2 + Math.random() * 3
      });
    }
  }

  function resetGame() {
    snake = [
      { x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    directionQueue = [];
    particles = [];
    score = 0;
    newBestThisGame = false;
    placeFood();
    updateStats();
    draw();
  }

  function showOverlay(title, copy, buttonText, icon) {
    overlayTitle.textContent = title;
    overlayCopy.textContent = copy;
    overlayButton.textContent = buttonText;
    overlayIcon.textContent = icon;
    overlay.hidden = false;
  }

  function hideOverlay() { overlay.hidden = true; }

  function startGame() {
    if (state === "running") return;
    if (state === "over" || state === "ready") resetGame();
    state = "running";
    setStatus("playing");
    hideOverlay();
    pauseButton.disabled = false;
    pauseButton.textContent = "Pause";
    startButton.textContent = "Resume";
    clearInterval(timer);
    timer = setInterval(tick, SPEEDS[difficulty]);
  }

  function pauseGame() {
    if (state !== "running") return;
    clearInterval(timer);
    timer = null;
    state = "paused";
    setStatus("paused");
    pauseButton.textContent = "Resume";
    showOverlay("Game paused", "Take a breath. Your score is " + score + ".", "Resume game", "Ⅱ");
  }

  function endGame(won = false) {
    clearInterval(timer);
    timer = null;
    state = "over";
    pauseButton.disabled = true;
    pauseButton.textContent = "Pause";
    startButton.textContent = "Play again";
    setStatus("over");
    const isBest = newBestThisGame;
    if (isBest) saveBest();
    updateStats();
    showOverlay(
      won ? "Board cleared!" : "Game over",
      won ? "Incredible! You filled the entire board." : (isBest && score > 0 ? "New best score! " : "") + "You scored " + score + ". Ready for another round?",
      "Play again",
      won ? "★" : "✳"
    );
  }

  function tick() {
    if (directionQueue.length > 0) {
      direction = directionQueue.shift();
    }
    nextDirection = direction;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    if (head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID) {
      endGame(false);
      return;
    }
    const eating = head.x === food.x && head.y === food.y;
    const bodyToCheck = eating ? snake : snake.slice(0, -1);
    if (bodyToCheck.some(part => part.x === head.x && part.y === head.y)) {
      endGame(false);
      return;
    }
    snake.unshift(head);
    if (eating) {
      score += 10;
      spawnParticles(food.x, food.y);
      pulseEffect = 1;
      if (score > best) {
        best = score;
        newBestThisGame = true;
        saveBest();
      }
      placeFood();
      if (state === "over") return;
      if (score > 0 && score % 50 === 0) {
        clearInterval(timer);
        const nextSpeed = Math.max(50, SPEEDS[difficulty] - Math.floor(score / 50) * 4);
        timer = setInterval(tick, nextSpeed);
      }
    } else {
      snake.pop();
    }
    updateStats();
    draw();
  }

  function setDirection(name) {
    const vectors = {
      up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
      left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
    };
    const candidate = vectors[name];
    if (!candidate) return;

    const lastDir = directionQueue.length > 0 ? directionQueue[directionQueue.length - 1] : direction;
    if (candidate.x === -lastDir.x && candidate.y === -lastDir.y) return;
    if (candidate.x === lastDir.x && candidate.y === lastDir.y) return;

    if (directionQueue.length < 2) {
      directionQueue.push(candidate);
    }

    if (state === "ready") {
      direction = candidate;
      nextDirection = candidate;
      directionQueue = [];
      draw();
    }
  }

  function roundedRect(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  function draw() {
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = "#070e1b";
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Subtle grid pattern
    ctx.strokeStyle = "rgba(120,160,205,.06)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID; i++) {
      const pos = i * CELL + 0.5;
      ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, SIZE); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(SIZE, pos); ctx.stroke();
    }

    if (pulseEffect > 0) {
      pulseEffect -= 0.08;
      ctx.save();
      ctx.strokeStyle = `rgba(37,224,238,${pulseEffect * 0.4})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, SIZE - 8, SIZE - 8);
      ctx.restore();
    }

    // Food glow & render
    const fx = (food.x + 0.5) * CELL;
    const fy = (food.y + 0.5) * CELL;
    ctx.save();
    ctx.shadowColor = "#ffbd69";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#ffbd69";
    ctx.beginPath(); ctx.arc(fx, fy, CELL * 0.31, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#55e4bb";
    ctx.beginPath();
    ctx.ellipse(fx + CELL * .12, fy - CELL * .32, CELL * .15, CELL * .08, -.45, 0, Math.PI * 2);
    ctx.fill();

    // Snake body render with modern gradient & glow
    snake.forEach((part, index) => {
      const inset = index === 0 ? 2 : 3;
      const alpha = Math.max(.5, 1 - index * .015);
      const color = index === 0 ? "#79f2ed" : `rgba(54,206,194,${alpha})`;
      ctx.save();
      if (index === 0) {
        ctx.shadowColor = "#25e0ee";
        ctx.shadowBlur = 18;
      }
      roundedRect(part.x * CELL + inset, part.y * CELL + inset, CELL - inset * 2, CELL - inset * 2, index === 0 ? 9 : 7, color);
      ctx.restore();
    });

    // Snake eyes
    const head = snake[0];
    if (head) {
      const cx = (head.x + .5) * CELL;
      const cy = (head.y + .5) * CELL;
      const perp = { x: -direction.y, y: direction.x };
      ctx.fillStyle = "#06121e";
      for (const side of [-1, 1]) {
        const ex = cx + direction.x * 4.5 + perp.x * 5.5 * side;
        const ey = cy + direction.y * 4.5 + perp.y * 5.5 * side;
        ctx.beginPath(); ctx.arc(ex, ey, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Particles render & update
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= 0.04;
      if (p.alpha < 0) p.alpha = 0;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    particles = particles.filter(p => p.alpha > 0);
  }

  function changeDifficulty(value) {
    if (!SPEEDS[value]) return;
    difficulty = value;
    document.querySelectorAll(".difficulty-button").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.speed === value));
    });
    if (state === "running") {
      clearInterval(timer);
      timer = setInterval(tick, SPEEDS[difficulty]);
    }
  }

  function restartGame() {
    clearInterval(timer);
    timer = null;
    state = "ready";
    resetGame();
    setStatus("ready");
    pauseButton.disabled = true;
    pauseButton.textContent = "Pause";
    startButton.textContent = "Start game";
    showOverlay("Ready to play?", "Collect the glowing food, grow your snake, and avoid the walls and your tail.", "Start game", "✳");
  }

  document.addEventListener("keydown", event => {
    const keys = {
      ArrowUp: "up", w: "up", W: "up",
      ArrowDown: "down", s: "down", S: "down",
      ArrowLeft: "left", a: "left", A: "left",
      ArrowRight: "right", d: "right", D: "right"
    };
    const directionKey = keys[event.key];
    if (directionKey) {
      event.preventDefault();
      setDirection(directionKey);
    } else if (event.code === "Space") {
      event.preventDefault();
      if (state === "running") pauseGame();
      else if (state === "paused" || state === "ready") startGame();
    }
  }, { passive: false });

  document.querySelectorAll("[data-direction]").forEach(button => {
    button.addEventListener("click", () => setDirection(button.dataset.direction));
  });
  document.querySelectorAll(".difficulty-button").forEach(button => {
    button.addEventListener("click", () => changeDifficulty(button.dataset.speed));
  });
  startButton.addEventListener("click", () => {
    if (state === "paused") startGame();
    else if (state === "over") { restartGame(); startGame(); }
    else startGame();
  });
  pauseButton.addEventListener("click", () => {
    if (state === "running") pauseGame();
    else if (state === "paused") startGame();
  });
  restartButton.addEventListener("click", restartGame);
  overlayButton.addEventListener("click", () => {
    if (state === "paused") startGame();
    else { restartGame(); startGame(); }
  });

  shell.addEventListener("touchstart", event => {
    if (!event.changedTouches.length) return;
    const t = event.changedTouches[0];
    touchStart = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  shell.addEventListener("touchend", event => {
    if (!touchStart || !event.changedTouches.length) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
    if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? "right" : "left");
    else setDirection(dy > 0 ? "down" : "up");
  }, { passive: true });

  document.getElementById("year").textContent = String(new Date().getFullYear());
  bestEl.textContent = String(best);
  restartGame();
})();
