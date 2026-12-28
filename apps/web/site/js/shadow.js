// Shadow-first: the card's colour crosses the photograph, but reaches its dark
// parts before its light ones, so each woman's clothes and hair draw the edge.
// Adapted from Lookbook Hover Effects by Codrops (MIT). Changed here: cards can
// wrap their text, and a look can be opened by keyboard, tap or script as well
// as by a pointer.

import { inward, locate, motion } from './motion.js';

const SPEED = { duration: 0.95, ease: 'power1.out' };
const PULL = 0.75; // how far ahead the shadows fill, 0 for a straight wipe

// The way across from each side: d = x*u + y*v + z is 0 on that side, 1 on the far one.
const sweeps = { left: [1, 0, 0], right: [-1, 0, 1], top: [0, -1, 1], bottom: [0, 1, 0] };

const vertex = `#version 300 es
const vec2 corners[3] = vec2[](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() { gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0); }`;

const fragment = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform sampler2D uCard;
uniform vec2 uSize;
uniform vec3 uSweep;
uniform vec2 uTones;
uniform float uPull;
uniform float uLead;
uniform float uTrail;
out vec4 color;

float tone(vec2 uv, float level) {
  float l = dot(textureLod(uPhoto, uv, level).rgb, vec3(0.2126, 0.7152, 0.0722));
  return clamp((l - uTones.x) / (uTones.y - uTones.x), 0.0, 1.0);
}
float rim(float t, float edge, float w, float side) {
  float px = side * (t - edge) / w;
  float band = smoothstep(-1.0, 0.0, px) * (1.0 - smoothstep(1.0, 2.5, px));
  return band * (1.0 - smoothstep(0.0, 0.02, abs(t - edge)));
}
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float d = dot(uv, uSweep.xy) + uSweep.z;
  float t = mix(d, mix(tone(uv, 2.0), tone(uv, 4.5), 0.5), uPull);
  // The soft edge narrows as the card lands, so no specks of photograph stay on it.
  float w = clamp(fwidth(t), 1e-5, 0.006 + 0.3 * (1.0 - uLead));
  float lead = mix(-0.01, 1.01, uLead);
  float trail = mix(-0.01, 1.01, uTrail);
  float covered = (1.0 - smoothstep(lead - 1.5 * w, lead, t)) * smoothstep(trail - 1.5 * w, trail, t);
  float light = max(rim(t, lead, w, 1.0), rim(t, trail, w, -1.0)) * 0.2 * (1.0 - covered);
  color = vec4(texture(uCard, uv).rgb * covered + vec3(1.0, 0.97, 0.92) * light, covered + light);
}`;

function build(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('The shader did not build');
  gl.useProgram(program);
  return (name) => gl.getUniformLocation(program, name);
}

function texture(gl, unit, tex, source, mipmaps) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

// The photograph's darkest and lightest tones, so every picture fills evenly.
function tones(img) {
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 50;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, 40, 50);
  const { data } = ctx.getImageData(0, 0, 40, 50);
  const l = [];
  for (let i = 0; i < data.length; i += 4) l.push((0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255);
  l.sort((a, b) => a - b);
  return [l[Math.floor(l.length * 0.02)], l[Math.floor(l.length * 0.98)]];
}

// Paints the card as the page lays it out, line by line, so its type stays crisp.
function paint(paper, card, look, scale) {
  const box = look.getBoundingClientRect();
  paper.width = Math.round(box.width * scale);
  paper.height = Math.round(box.height * scale);
  const ctx = paper.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = getComputedStyle(card).backgroundColor;
  ctx.fillRect(0, 0, box.width, box.height);
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const style = getComputedStyle(node.parentElement);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
    ctx.fillStyle = style.color;
    const lines = [];
    for (const word of node.textContent.matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const r = range.getBoundingClientRect();
      const last = lines.at(-1);
      if (last && Math.abs(last.top - r.top) < 2) last.text += ` ${word[0]}`;
      else lines.push({ text: word[0], left: r.left, top: r.top });
    }
    for (const { text, left, top } of lines) {
      ctx.fillText(text, left - box.left, top - box.top + ctx.measureText(text).fontBoundingBoxAscent);
    }
  }
}

// Sets up one look. Returns enter(side) and leave(side) for opening it by script.
export function shadowFirst(look) {
  const img = look.querySelector('.look__img');
  const card = look.querySelector('.look__card');
  const canvas = document.createElement('canvas');
  canvas.className = 'look__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { antialias: false });
  if (!gl) throw new Error('No WebGL 2');
  const u = build(gl);
  const [low, high] = tones(img);
  img.after(canvas);
  // If the browser takes WebGL away, the stylesheet's own hover takes over.
  canvas.addEventListener('webglcontextlost', () => {
    canvas.remove();
    look.classList.remove('look--drawn');
  });
  look.classList.add('look--drawn');

  texture(gl, 0, gl.createTexture(), img, true);
  const cardTexture = gl.createTexture();
  const paper = document.createElement('canvas');
  gl.uniform1i(u('uPhoto'), 0);
  gl.uniform1i(u('uCard'), 1);
  gl.uniform2f(u('uTones'), low, high);
  gl.uniform1f(u('uPull'), PULL);
  const at = { size: u('uSize'), sweep: u('uSweep'), lead: u('uLead'), trail: u('uTrail') };

  const edges = { lead: 0, trail: 0 };
  let from = null; // the side the card came in by, while any of it shows
  const draw = () => {
    gl.uniform1f(at.lead, edges.lead);
    gl.uniform1f(at.trail, edges.trail);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const rest = () => {
    if (edges.lead > 0 && edges.trail < 1) return;
    gsap.killTweensOf(edges);
    edges.lead = edges.trail = 0;
    from = null;
    draw();
  };
  const move = (edge, to) =>
    gsap.to(edges, { [edge]: to, duration: SPEED.duration * motion, ease: SPEED.ease, overwrite: 'auto', onUpdate: draw, onComplete: rest });

  const enter = (side) => {
    if (from) move('trail', 0);
    else {
      from = side;
      gl.uniform3f(at.sweep, ...sweeps[side]);
    }
    move('lead', 1);
  };
  // `onward` sends the card off the far side; otherwise it goes back the way it came.
  const leave = (onward) => {
    if (from) move(...(onward ? ['trail', 1] : ['lead', 0]));
  };

  new ResizeObserver(() => {
    const { width, height } = look.getBoundingClientRect();
    if (!width) return;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.size, canvas.width, canvas.height);
    paint(paper, card, look, scale);
    texture(gl, 1, cardTexture, paper, false);
    draw();
  }).observe(look);

  return {
    enter,
    leave,
    enterAt: (e) => enter(locate(look, e).side),
    leaveAt: (e) => leave(from && inward(locate(look, e), from) > 0.5),
  };
}

// Without WebGL the same card slides in with CSS.
export function plain(look) {
  const card = look.querySelector('.look__card');
  const enter = () => (card.style.clipPath = 'inset(0)');
  const leave = () => (card.style.clipPath = 'inset(0 100% 0 0)');
  return { enter, leave, enterAt: enter, leaveAt: leave };
}
