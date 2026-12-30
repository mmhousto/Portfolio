import { ILLUSIONS, FRAGMENT_COMMON } from '../illusions.js';
import { element, showPanel, runLoop } from './stage.js';

function createProgram(gl, source) {
  const program = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, 'attribute vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }'],
    [gl.FRAGMENT_SHADER, `precision highp float; uniform vec2 size; uniform float t; ${FRAGMENT_COMMON} ${source}
      void main() {
        vec2 p = (gl_FragCoord.xy * 2.0 - size) / min(size.x, size.y);
        gl_FragColor = vec4(clamp(illusion(p, t), 0.0, 1.0), 1.0);
      }`],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'at');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('An illusion failed to compile');
  return { program, size: gl.getUniformLocation(program, 'size'), t: gl.getUniformLocation(program, 't') };
}

export function start(stage) {
  const canvas = element('canvas');
  const gl = canvas.getContext('webgl');
  if (!gl) throw new Error('WebGL is not available');
  const programs = ILLUSIONS.map((illusion) => createProgram(gl, illusion.source));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const gentle = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let time = 0;
  let stopLoop = () => {};

  const name = element('strong');
  const hint = element('small');
  const previous = element('button', { type: 'button', textContent: 'Previous' });
  const next = element('button', { type: 'button', textContent: 'Next' });
  const show = (step) => {
    index = (index + step + ILLUSIONS.length) % ILLUSIONS.length;
    name.textContent = ILLUSIONS[index].name;
    hint.textContent = ILLUSIONS[index].hint;
  };
  previous.addEventListener('click', () => show(-1));
  next.addEventListener('click', () => show(1));

  const onKey = (event) => {
    if (event.key === 'ArrowLeft') show(-1);
    if (event.key === 'ArrowRight') show(1);
  };

  function frame(dt) {
    time += dt * (gentle ? 0.3 : 1);
    const scale = Math.min(devicePixelRatio, 2);
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    gl.viewport(0, 0, width, height);
    const { program, size, t } = programs[index];
    gl.useProgram(program);
    gl.uniform2f(size, width, height);
    gl.uniform1f(t, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  showPanel(stage, 'Before you look',
    'These moving patterns and changing colors may trigger seizures in people with photosensitive epilepsy, and may cause dizziness. Stop right away if you feel unwell.',
    'Show me', () => {
      stage.replaceChildren(canvas, element('div', { className: 'stage-controls' },
        previous, element('div', {}, name, element('br'), hint), next));
      show(0);
      next.focus();
      addEventListener('keydown', onKey);
      stopLoop = runLoop(frame);
    });

  return () => {
    stopLoop();
    removeEventListener('keydown', onKey);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
