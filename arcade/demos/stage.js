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
