// Falling snow made of real flakes. Each one turns, sways, and can be blown about or caught.
export const swing = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export class Snow {
  constructor(seed = 7, { much = 1, big = 1 } = {}) { this.much = much; this.big = big; this.luck = swing(seed); this.arts = []; this.bits = []; this.time = 0; this.wind = 0; this.lift = 0; }
  // How many fall at once depends on the room, so a phone isn't crowded.
  many(W, H) { return Math.round(this.much * Math.max(32, Math.min(42, (W * H) / 17000))); }
  // A new kind joins at once: everything in the air is shared out again. The biggest one is always the first kind, your own.
  add(art) { this.arts.push(art); this.bits.forEach((b, i) => { b.art = (this.bits.length - 1 - i) % this.arts.length; }); }
  clear() { this.arts = []; this.bits = []; }
  fresh(W, H, anywhere) {
    const r = this.luck, near = r() ** 1.6, art = this.next = ((this.next ?? -1) + 1) % this.arts.length;
    const size = Math.max(430, Math.min(W, H)) * (0.045 + near * 0.12) * this.big;
    // Of a few places it takes the one with the most room around it, so that they don't tangle.
    let x = 0, y = 0, most = -1; for (let i = 0; i < 8; i++) { const a = r() * W, b = anywhere ? r() * H : -size - r() * H * 0.25, room = Math.min(1e6, ...this.bits.map((q) => Math.hypot(q.x - a, q.y - b) - q.size)); if (room > most || !i) { most = room; x = a; y = b; } }
    return { art, near, size, x, y, fall: 26 + near * 62, turn: r() * 7, spin: (r() - 0.5) * 0.9, sway: r() * 7, tip: 0.6 + r() * 0.9, push: 0, rise: 0 };
  }
  step(dt, W, H, { calm = false } = {}) {
    if (!this.arts.length) return; this.time += dt; const want = this.many(W, H);
    while (this.bits.length < want) this.bits.push(this.fresh(W, H, true)); this.bits.sort((a, b) => a.near - b.near);
    const slow = calm ? 0.35 : 1; for (let i = 0; i < this.bits.length; i++) {
      const b = this.bits[i]; b.push *= Math.exp(-dt * 1.4); b.rise *= Math.exp(-dt * 1.8);
      b.x += (Math.sin(this.time * 0.7 + b.sway) * 14 * (0.4 + b.near) * slow + b.push) * dt; b.y += (b.fall * slow + b.rise) * dt; b.turn += (b.spin * slow + b.push * 0.006) * dt;
      if (b.x < -b.size) b.x = W + b.size; else if (b.x > W + b.size) b.x = -b.size; if (b.y > H + b.size) this.bits[i] = this.fresh(W, H, false);
    }
  }
  // A finger or a mouse that moves past blows them along.
  blow(x, y, dx, dy) { for (const b of this.bits) { const d = Math.hypot(b.x - x, b.y - y), f = Math.exp(-((d / 130) ** 2)) * (0.5 + b.near); b.push = Math.max(-700, Math.min(700, b.push + dx * 9 * f)); b.rise = Math.max(-600, Math.min(500, b.rise + dy * 9 * f)); } }
  // The nearest one under a finger. The front ones come first, and small ones are a little easier to catch than they look.
  at(x, y) { for (let i = this.bits.length - 1; i >= 0; i--) { const b = this.bits[i]; if (Math.hypot(b.x - x, b.y - y) < Math.max(24, b.size * 0.95)) return b; } return null; }
  // Above "top" they fade, so that they never cover the words.
  // Near the big flake, a circle [x, y, r], a whole one fades away and is never cut.
  draw(x, alpha = 1, top = -1e4, big = null) {
    x.imageSmoothingQuality = "high";
    for (const b of this.bits) {
      const art = this.arts[b.art]; if (!art) continue; const lean = Math.cos(this.time * b.tip * 0.8 + b.sway), flat = 0.45 + 0.55 * Math.abs(lean);
      x.save(); x.globalAlpha = alpha * (0.55 + 0.45 * b.near) * (big ? Math.max(0, Math.min(1, (Math.hypot(b.x - big[0], b.y - big[1]) - big[2] - b.size * 0.85) / 24)) : 1) * Math.max(0, Math.min(1, (b.y - b.size - top) / 50)); x.translate(b.x, b.y); x.rotate(b.turn * 0.4); x.scale(1, flat); x.rotate(b.turn); x.drawImage(art.picture, -b.size, -b.size, b.size * 2, b.size * 2); x.restore();
    }
  }
}
