export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Removes a plain studio backdrop by flood filling from the top and sides.
function findBackground(d, w, h, tolerance) {
  const bg = new Uint8Array(w * h);
  const ref = [0, 1, 2].map((c) => (d[(2 * w + 2) * 4 + c] + d[(3 * w - 3) * 4 + c]) / 2);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const i = stack.pop();
    if (bg[i]) continue;
    const p = i * 4;
    if (Math.hypot(d[p] - ref[0], d[p + 1] - ref[1], d[p + 2] - ref[2]) > tolerance) continue;
    bg[i] = 1;
    const x = i % w;
    if (x > 0) stack.push(i - 1);
    if (x < w - 1) stack.push(i + 1);
    if (i >= w) stack.push(i - w);
    if (i < w * (h - 1)) stack.push(i + w);
  }
  return bg;
}

function boxBlur(src, w, h, r) {
  const sum = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      sum[(y + 1) * (w + 1) + x + 1] = src[y * w + x] + sum[y * (w + 1) + x + 1] +
        sum[(y + 1) * (w + 1) + x] - sum[y * (w + 1) + x];
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      out[y * w + x] = (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] -
        sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    }
  return out;
}

/** Returns a tone map: value 0..1 per pixel, -1 where there is backdrop. */
export function analyseImage(img, { removeBackground = true, tolerance = 55 } = {}) {
  const w = 420, h = Math.round((w * img.height) / img.width);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  // A cut-out photo (transparent backdrop) is used as is; otherwise flood fill.
  const cutout = d[3] < 20;
  const bg = !cutout && removeBackground ? findBackground(d, w, h, tolerance) : new Uint8Array(w * h);
  if (cutout) for (let i = 0; i < w * h; i++) bg[i] = d[i * 4 + 3] < 128 ? 1 : 0;

  const lum = new Float32Array(w * h);
  const fg = [];
  for (let i = 0; i < w * h; i++) {
    lum[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
    if (!bg[i]) fg.push(lum[i]);
  }
  fg.sort((a, b) => a - b);
  const lo = fg[Math.floor(fg.length * 0.02)], hi = fg[Math.floor(fg.length * 0.98)];
  const blur = boxBlur(lum, w, h, 5);
  const tone = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (bg[i]) { tone[i] = -1; continue; }
    const sharp = lum[i] + (lum[i] - blur[i]) * 0.9; // keeps eyes, lips and jaw crisp
    tone[i] = Math.pow(Math.min(1, Math.max(0, (sharp - lo) / (hi - lo))), 0.85);
    // Faint rim light so dark hair and a black jacket keep their outline on black.
    const x = i % w, y = (i / w) | 0;
    const edge = [[-4, 0], [4, 0], [0, -4]].some(([dx, dy]) =>
      x + dx >= 0 && x + dx < w && y + dy >= 0 && bg[(y + dy) * w + x + dx]);
    if (edge) tone[i] = Math.max(tone[i], 0.38);
  }
  return { w, h, tone };
}
