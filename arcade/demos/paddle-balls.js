// A small taste of Paddle Balls: Pong with gravity. Keep every ball in the air.
import { element, fitArena, showPanel, runLoop } from './stage.js';

const LIVES = 5;
const GRAVITY = 520;
const BALL = 11;
const PADDLE = { width: 120, height: 16 };
const PADDLE_SPEED = 720;
const POINTS_PER_BALL = 8; // another ball joins every time you score this many
const MAX_BALLS = 4;
const { PI, abs, max, min, random, sqrt } = Math;
const wrap = (value, size) => ((value % size) + size) % size;

export function start(stage) {
  const canvas = element('canvas', { tabIndex: 0, ariaLabel: 'Paddle Balls demo' });
  const context = canvas.getContext('2d');
  stage.replaceChildren(canvas);

  const arena = { width: 960, height: 600 };
  const keys = new Set();
  let paddleX, balls, coin, score, coins, lives, playing;

  const paddleY = () => arena.height - 70;

  function addBall() {
    balls.push({ x: arena.width * (0.2 + random() * 0.6), y: 90, vx: (random() < 0.5 ? -1 : 1) * (60 + random() * 80), vy: 0 });
  }

  function reset() {
    const portrait = canvas.clientHeight > canvas.clientWidth;
    Object.assign(arena, portrait ? { width: 540, height: 860 } : { width: 960, height: 600 });
    paddleX = arena.width / 2;
    balls = [];
    coin = null;
    score = coins = 0;
    lives = LIVES;
    addBall();
  }

  function play() {
    reset();
    playing = true;
    canvas.focus();
  }

  function update(dt) {
    const held = (...codes) => (codes.some((code) => keys.has(code)) ? 1 : 0);
    const move = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
    paddleX = wrap(paddleX + move * PADDLE_SPEED * dt, arena.width); // out one side, in the other

    if (!coin && random() < dt * 0.25) coin = { x: 60 + random() * (arena.width - 120), y: arena.height * (0.3 + random() * 0.35), life: 8 };
    if (coin) {
      coin.life -= dt;
      if (coin.life <= 0) coin = null;
    }

    for (const ball of balls) {
      const before = ball.y;
      ball.vy += GRAVITY * dt;
      ball.x = wrap(ball.x + ball.vx * dt, arena.width);
      ball.y += ball.vy * dt;

      // Distance to the paddle, counting the part of it that has wrapped round.
      const offset = wrap(ball.x - paddleX + arena.width / 2, arena.width) - arena.width / 2;
      const top = paddleY() - BALL;
      if (ball.vy > 0 && before <= top && ball.y >= top && abs(offset) < PADDLE.width / 2 + BALL) {
        ball.y = top;
        ball.vy = -sqrt(2 * GRAVITY * (paddleY() - 130) * (0.75 + random() * 0.25));
        ball.vx = max(-330, min(330, ball.vx * 0.5 + offset * 4));
        score += 1;
        if (score % POINTS_PER_BALL === 0 && balls.length < MAX_BALLS) addBall();
      }
      if (coin && Math.hypot(ball.x - coin.x, ball.y - coin.y) < BALL + 18) {
        coins += 1;
        coin = null;
      }
    }

    const lost = balls.filter((ball) => ball.y > arena.height + BALL).length;
    if (!lost) return;
    balls = balls.filter((ball) => ball.y <= arena.height + BALL);
    lives = max(0, lives - lost);
    if (lives === 0) {
      playing = false;
      showPanel(stage, `You scored ${score}`, `You picked up ${coins} ${coins === 1 ? 'coin' : 'coins'}. The full game adds power-ups, new paddles, a one-life Skill Check and Versus.`, 'Play again', play);
    } else if (!balls.length) addBall();
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, PI * 2);
    context.fill();
  }

  function draw() {
    fitArena(context, arena, '#120a3a');
    const { width, height } = arena;
    context.save();
    context.beginPath();
    context.rect(0, 0, width, height);
    context.clip();
    const sky = context.createLinearGradient(0, height, width, 0);
    sky.addColorStop(0, '#9a08ff');
    sky.addColorStop(0.5, '#4a2dff');
    sky.addColorStop(1, '#0a55ff');
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    context.textAlign = 'center';
    context.fillStyle = '#ffe14a';
    context.font = '500 34px Rubik, sans-serif';
    context.fillText('Score', width / 2, 48);
    context.font = '700 44px Rubik, sans-serif';
    context.fillText(score, width / 2, 94);
    context.textAlign = 'left';
    context.font = '600 24px Rubik, sans-serif';
    circle(32, 32, 13, '#ffb21f');
    context.fillStyle = '#fff';
    context.fillText(coins, 54, 41);
    for (let i = 0; i < lives; i += 1) circle(width - 28 - i * 30, 32, 11, '#fff');

    if (coin) {
      circle(coin.x, coin.y, 18, '#ffb21f');
      circle(coin.x, coin.y, 12, '#ffd75e');
    }
    // Draw things near an edge twice, so both halves show while they wrap round.
    for (const shift of [-width, 0, width]) {
      for (const ball of balls) circle(ball.x + shift, ball.y, BALL, '#ff8a75');
      context.fillStyle = '#12ff12';
      context.beginPath();
      context.roundRect(paddleX + shift - PADDLE.width / 2, paddleY(), PADDLE.width, PADDLE.height, 5);
      context.fill();
    }
    context.restore();
  }

  const follow = (event) => {
    if (!playing) return;
    const box = canvas.getBoundingClientRect();
    const scale = min(box.width / arena.width, box.height / arena.height);
    const x = (event.clientX - box.left - (box.width - arena.width * scale) / 2) / scale;
    paddleX = max(0, min(arena.width - 0.01, x));
  };
  canvas.addEventListener('pointermove', follow);
  canvas.addEventListener('pointerdown', follow);
  canvas.addEventListener('keydown', (event) => {
    if (!/^(Key[AD]|Arrow(Left|Right))$/.test(event.code)) return;
    keys.add(event.code);
    event.preventDefault();
  });
  canvas.addEventListener('keyup', (event) => keys.delete(event.code));
  canvas.addEventListener('blur', () => keys.clear());

  reset();
  showPanel(stage, 'Keep every ball bouncing', 'Balls fall with gravity. Go off one side of the screen and you come back on the other. You have five lives.', 'Play', play);
  return runLoop((dt) => {
    if (playing) update(dt);
    draw();
  });
}
