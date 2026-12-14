// Portrait framing shared by the game and the Portrait Studio.
// Every portrait is the full, uncropped sprite fitted inside its frame; framing zooms (z) around a focus point:
// (x, y) shifts the sprite, as % of the frame at 1× zoom, and the shift scales with the zoom so the same point stays put. Saved framing comes from the Studio; anything not framed yet gets a default
// worked out from where the face sits on the sprite (art.json box = [centre x, centre y, size] in sprite widths).
(function (root) {
  const FRAMES = { battle: [184, 260], face: [92, 92], card: [76, 76], confirm: [200, 280] };
  const r2 = n => Math.round(n * 100) / 100, r1 = n => Math.round(n * 2) / 2;
  function natural(a, v) {
    return v === 'tf' && a.tf ? { src: a.tf, w: a.tfW, h: a.tfH, box: a.tfBox } : { src: a.front, w: a.w, h: a.h, box: a.box };
  }
  // face icon: the face box fills the circle; the card-shaped battle panel shows the whole art until framed in the Studio
  function defaults(a, v, ctx) {
    const n = a && natural(a, v);
    if (!n || !n.box || !n.w || ctx !== 'face') return { z: 1, x: 0, y: 0 };   // card-shaped frames show the whole art
    const [Fw, Fh] = FRAMES[ctx], s0 = Math.min(Fw / n.w, Fh / n.h), dw = n.w * s0, dh = n.h * s0;
    const [cx, cy, s] = n.box, u = cx, vv = cy * n.w / n.h;
    const size = ctx === 'battle' ? 0.45 * Fw : 1.0 * Fw, at = ctx === 'battle' ? 0.33 * Fh : 0.5 * Fh;
    const z = Math.max(0.2, Math.min(8, size / (s * dw)));
    // screen offset of the box centre = z * (sprite offset + shift)  ->  shift = target / z - sprite offset
    return { z: r2(z), x: r1(-(u - 0.5) * dw / Fw * 100), y: r1(((at - 0.5 * Fh) / z - (vv - 0.5) * dh) / Fh * 100) };
  }
  function get(saved, a, v, ctx) { const f = ((saved || {})[v] || {})[ctx]; return f ? { ...f } : defaults(a, v, ctx); }
  const style = f => `--z:${f.z};--x:${f.x}%;--y:${f.y}%`;
  root.PF = { FRAMES, natural, defaults, get, style };
})(typeof window !== 'undefined' ? window : globalThis);
