// Helpers shared by the demos.

export function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

// A message over the game with one button. Calls onStart once it is pressed.
export function showPanel(stage, title, text, buttonText, onStart) {
  const button = element('button', { type: 'button', className: 'primary', textContent: buttonText });
  const panel = element('div', { className: 'stage-panel' },
    element('h2', { textContent: title }), element('p', { textContent: text }), button);
  button.addEventListener('click', () => {
    panel.remove();
    onStart();
  });
  stage.append(panel);
  button.focus();
}

// Calls frame(seconds since the last frame) until the returned function is called.
export function runLoop(frame) {
  let last = performance.now();
  let id = requestAnimationFrame(function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    id = requestAnimationFrame(tick);
    frame(dt);
  });
  return () => cancelAnimationFrame(id);
}

// Sizes a 2D canvas to its box, then scales and centres the arena inside it.
export function fitArena(context, arena, background) {
  const { canvas } = context;
  const ratio = Math.min(devicePixelRatio, 2);
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  const scale = Math.min(width / arena.width, height / arena.height);
  context.setTransform(scale, 0, 0, scale, (width - arena.width * scale) / 2, (height - arena.height * scale) / 2);
}
