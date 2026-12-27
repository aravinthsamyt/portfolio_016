/** Places dots on a jittered hex grid; the face gets a finer grid for likeness. */
export function buildTargets(map, box, budget, focus) {
  const { w, h, tone } = map;
  const scale = box.width / w;
  let area = 0;
  for (let i = 0; i < tone.length; i++) if (tone[i] >= 0) area++;
  area *= scale * scale;
  const inFace = (u, v) => ((u - focus.x) / focus.rx) ** 2 + ((v - focus.y) / focus.ry) ** 2 < 1;
  const faceShare = Math.min(0.6, (Math.PI * focus.rx * focus.ry * w * h * scale * scale) / area);
  // the face uses spacing s * 0.72
  const s = Math.max(2.4, Math.sqrt((area * (1 + faceShare * 0.93)) / (budget * 0.866)));
  const out = [];
  const pass = (step, face) => {
    let row = 0;
    for (let y = step / 2; y < box.height; y += step * 0.866, row++) {
      for (let x = (row % 2 ? step : step / 2); x < box.width; x += step) {
        const u = x / box.width, v = y / box.height;
        if (inFace(u, v) !== face) continue;
        const t = tone[Math.floor(v * h) * w + Math.floor(u * w)];
        if (t === undefined || t < 0) continue;
        const fade = Math.min(1, (1 - v) / 0.14); // dissolve the bottom edge
        out.push({
          x: box.x + x + (Math.random() - 0.5) * step * 0.18,
          y: box.y + y + (Math.random() - 0.5) * step * 0.18,
          r: Math.max(0.65, step * (0.1 + 0.14 * t) * (0.5 + 0.5 * fade)),
          shade: Math.round((0.1 + 0.9 * t) * fade * 23),
        });
      }
    }
  };
  pass(s, false);
  pass(s * 0.72, true);
  return out.sort((a, b) => a.shade - b.shade); // one fill call per shade
}
