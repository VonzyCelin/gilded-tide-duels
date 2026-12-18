// art2.js — procedural artwork for the 56 v3 "Twelve Districts" cards.
// Loaded after art.js; wraps GT.paintCardMotif so expansion cards get
// their own hand-drawn vector motif (one archetype painter per card,
// seeded by card id so horns, wings, crowns, halos and sparkles differ
// card to card), while every v1/v2 card keeps its original artwork.
// No images, no network: pure canvas paths in the suit palette, matching
// the ink/rim/glow language of art.js.
'use strict';
var GT = window.GT;

(function () {
  const original = GT.paintCardMotif;

  function seedOf(id) {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  }

  // A small pen in the same visual language as art.js.
  function pen(ctx, cx, cy, s, suit) {
    return {
      ctx, cx, cy, s, suit,
      ink: suit.deep, rim: suit.pale, glow: suit.color,
      path(pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); },
      fill() { ctx.fillStyle = this.ink; ctx.fill(); ctx.lineWidth = Math.max(1.4, s * 0.045); ctx.strokeStyle = this.rim; ctx.stroke(); },
      accent() { ctx.fillStyle = this.glow; ctx.fill(); },
      pale() { ctx.fillStyle = this.rim; ctx.fill(); },
      line(w, color) { ctx.lineWidth = w; ctx.strokeStyle = color || this.rim; ctx.lineCap = 'round'; ctx.stroke(); },
      ell(x, y, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); },
      eye(x, y, r) { this.ell(x, y, r || s * 0.055, r || s * 0.055); this.accent(); },
      robe(x, y, w, h) {
        this.path([[x - w * 0.32, y - h / 2], [x + w * 0.32, y - h / 2],
                   [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]);
        this.fill();
      },
      head(x, y, r) { this.ell(x, y, r, r * 1.12); this.fill(); },
      crown(x, y, w) {
        this.path([[x - w / 2, y], [x - w / 2, y - w * 0.42], [x - w * 0.22, y - w * 0.14],
                   [x, y - w * 0.52], [x + w * 0.22, y - w * 0.14], [x + w / 2, y - w * 0.42], [x + w / 2, y]]);
        ctx.fillStyle = '#ffd94d'; ctx.fill();
        ctx.lineWidth = Math.max(1.2, s * 0.035); ctx.strokeStyle = '#8a5a00'; ctx.stroke();
      },
      wing(x, y, dir, big) {
        this.path([[x, y], [x + dir * s * 0.85 * big, y - s * 0.55 * big],
                   [x + dir * s * 0.62 * big, y - s * 0.05], [x + dir * s * 0.9 * big, y + s * 0.12],
                   [x + dir * s * 0.45 * big, y + s * 0.3 * big], [x, y + s * 0.28]]);
        this.fill();
      },
      flame(x, y, w, h) {
        ctx.beginPath();
        ctx.moveTo(x, y - h);
        ctx.quadraticCurveTo(x + w, y - h * 0.3, x + w * 0.55, y);
        ctx.quadraticCurveTo(x, y + h * 0.18, x - w * 0.55, y);
        ctx.quadraticCurveTo(x - w, y - h * 0.3, x, y - h);
        ctx.closePath();
      },
      sword(x, y, ang, len) {
        const dx = Math.sin(ang), dy = -Math.cos(ang);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * len, y + dy * len);
        this.line(Math.max(2, s * 0.07), this.rim);
        ctx.beginPath();
        ctx.moveTo(x - dy * s * 0.16, y + dx * s * 0.16);
        ctx.lineTo(x + dy * s * 0.16, y - dx * s * 0.16);
        this.line(Math.max(2, s * 0.06), '#ffd94d');
      },
      shieldShape(x, y, w, h) {
        ctx.beginPath();
        ctx.moveTo(x - w / 2, y - h / 2); ctx.lineTo(x + w / 2, y - h / 2);
        ctx.lineTo(x + w / 2, y + h * 0.1);
        ctx.quadraticCurveTo(x + w / 2, y + h / 2, x, y + h / 2);
        ctx.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h * 0.1);
        ctx.closePath(); this.fill();
      },
      sparkles(n, r) {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + r * 3;
          const x = cx + Math.cos(a) * s * (0.95 + (i % 2) * 0.25);
          const y = cy + Math.sin(a) * s * 0.8;
          GT.starPath(ctx, x, y, s * 0.09); this.accent();
        }
      },
    };
  }

  // Archetype painters. Each receives the pen plus a per-card seed r in
  // [0,1) that varies horns/wings/halos so no two cards share a silhouette.
  const ARCH = {
    beast(p, r) { // quadruped in profile with mane spikes + tail
      const { cx, cy, s } = p;
      p.ell(cx, cy + s * 0.18, s * 0.72, s * 0.42); p.fill();
      p.head(cx + s * 0.72, cy - s * 0.22, s * 0.3);
      p.path([[cx + s * 0.9, cy - s * 0.34], [cx + s * 1.18, cy - s * 0.1], [cx + s * 0.86, cy - s * 0.02]]); p.fill();
      p.eye(cx + s * 0.78, cy - s * 0.28);
      for (let i = 0; i < 5; i++) {
        const x = cx - s * 0.5 + i * s * 0.26;
        p.path([[x, cy - s * 0.16], [x + s * 0.12, cy - s * (0.48 + r * 0.2)], [x + s * 0.24, cy - s * 0.14]]);
        p.accent();
      }
      [[-0.5], [-0.18], [0.34], [0.6]].forEach(([o]) => {
        p.path([[cx + o * s, cy + s * 0.42], [cx + (o + 0.14) * s, cy + s * 0.42],
                [cx + (o + 0.1) * s, cy + s * 0.88], [cx + (o - 0.04) * s, cy + s * 0.88]]);
        p.fill();
      });
      p.ctx.beginPath(); p.ctx.moveTo(cx - s * 0.7, cy);
      p.ctx.quadraticCurveTo(cx - s * 1.15, cy - s * 0.5, cx - s * 0.95, cy - s * 0.85);
      p.line(Math.max(2, s * 0.09), p.glow);
      p.flame(cx - s * 0.95, cy - s * 0.8, s * 0.14, s * 0.34); p.accent();
    },
    imp(p, r) { // horned sprite with bat wings
      const { cx, cy, s } = p;
      [-1, 1].forEach(d => p.wing(cx + d * s * 0.18, cy - s * 0.1, d, 0.85 + r * 0.3));
      p.robe(cx, cy + s * 0.34, s * 0.72, s * 1.05);
      p.head(cx, cy - s * 0.42, s * 0.34);
      [-1, 1].forEach(d => {
        p.path([[cx + d * s * 0.2, cy - s * 0.68], [cx + d * s * 0.52, cy - s * 1.0], [cx + d * s * 0.34, cy - s * 0.6]]);
        p.accent();
      });
      p.eye(cx - s * 0.13, cy - s * 0.44); p.eye(cx + s * 0.13, cy - s * 0.44);
      p.flame(cx, cy + s * 0.28, s * 0.2, s * 0.5); p.accent();
    },
    sprite(p, r) { // winged wisp with orbiting motes
      const { cx, cy, s } = p;
      [-1, 1].forEach(d => p.wing(cx + d * s * 0.14, cy - s * 0.24, d, 0.7 + r * 0.35));
      p.ell(cx, cy + s * 0.12, s * 0.42, s * 0.58); p.fill();
      p.head(cx, cy - s * 0.52, s * 0.3);
      p.eye(cx - s * 0.11, cy - s * 0.54); p.eye(cx + s * 0.11, cy - s * 0.54);
      p.sparkles(5, r);
      p.flame(cx, cy + s * 0.72, s * 0.16, s * 0.4); p.accent();
    },
    knight(p, r) { // plumed helm, shield, lance/sword
      const { cx, cy, s } = p;
      p.robe(cx, cy + s * 0.36, s * 0.95, s * 1.15);
      p.head(cx, cy - s * 0.44, s * 0.34);
      p.path([[cx - s * 0.36, cy - s * 0.62], [cx, cy - s * (1.0 + r * 0.25)], [cx + s * 0.36, cy - s * 0.62],
              [cx + s * 0.2, cy - s * 0.5], [cx - s * 0.2, cy - s * 0.5]]);
      p.accent();
      p.ctx.beginPath(); p.ctx.moveTo(cx - s * 0.2, cy - s * 0.44); p.ctx.lineTo(cx + s * 0.2, cy - s * 0.44);
      p.line(Math.max(2, s * 0.07), p.glow);
      p.shieldShape(cx - s * 0.62, cy + s * 0.3, s * 0.62, s * 0.85);
      GT.starPath(p.ctx, cx - s * 0.62, cy + s * 0.24, s * 0.17); p.accent();
      p.sword(cx + s * 0.55, cy + s * 0.55, 0.5 + r * 0.3, s * 1.05);
    },
    bishop(p, r) { // mitred figure with staff + orb
      const { cx, cy, s } = p;
      p.robe(cx, cy + s * 0.38, s * 1.0, s * 1.2);
      p.head(cx, cy - s * 0.4, s * 0.3);
      p.path([[cx - s * 0.34, cy - s * 0.58], [cx, cy - s * 1.12], [cx + s * 0.34, cy - s * 0.58]]);
      p.fill();
      GT.starPath(p.ctx, cx, cy - s * 0.78, s * 0.14); p.accent();
      p.eye(cx - s * 0.11, cy - s * 0.42); p.eye(cx + s * 0.11, cy - s * 0.42);
      p.ctx.beginPath(); p.ctx.moveTo(cx + s * 0.58, cy + s * 0.85); p.ctx.lineTo(cx + s * 0.58, cy - s * 0.72);
      p.line(Math.max(2, s * 0.06), p.rim);
      p.ell(cx + s * 0.58, cy - s * 0.86, s * 0.16, s * 0.16); p.accent();
      p.sparkles(3, r);
    },
    duchess(p, r) { // crowned sovereign with wide gown + sceptre
      const { cx, cy, s } = p;
      p.path([[cx - s * 0.24, cy - s * 0.28], [cx + s * 0.24, cy - s * 0.28],
              [cx + s * 0.85, cy + s * 0.92], [cx - s * 0.85, cy + s * 0.92]]);
      p.fill();
      p.head(cx, cy - s * 0.52, s * 0.3);
      p.crown(cx, cy - s * 0.78, s * 0.62);
      p.eye(cx - s * 0.11, cy - s * 0.54); p.eye(cx + s * 0.11, cy - s * 0.54);
      p.ctx.beginPath(); p.ctx.moveTo(cx + s * 0.52, cy + s * 0.6); p.ctx.lineTo(cx + s * 0.72, cy - s * 0.55);
      p.line(Math.max(2, s * 0.06), '#ffd94d');
      p.ell(cx + s * 0.74, cy - s * 0.66, s * 0.14, s * 0.14); p.accent();
      for (let i = 0; i < 4; i++) { p.flame(cx - s * 0.45 + i * s * 0.3, cy + s * 0.86, s * 0.12, s * (0.3 + ((i + r) % 2) * 0.18)); p.accent(); }
    },
    matriarch(p, r) { // crowned elder with pearl/thorn regalia
      const { cx, cy, s } = p;
      p.robe(cx, cy + s * 0.4, s * 1.15, s * 1.25);
      p.head(cx, cy - s * 0.44, s * 0.33);
      p.crown(cx, cy - s * 0.7, s * 0.7);
      p.eye(cx - s * 0.12, cy - s * 0.46); p.eye(cx + s * 0.12, cy - s * 0.46);
      for (let i = 0; i < 5; i++) {
        const x = cx - s * 0.4 + i * s * 0.2;
        p.ell(x, cy + s * (0.05 + Math.abs(i - 2) * 0.09), s * 0.085, s * 0.085); p.pale();
      }
      p.ell(cx, cy + s * 0.55, s * (0.2 + r * 0.08), s * (0.2 + r * 0.08)); p.accent();
      p.sparkles(4, r);
    },
    judge(p, r) { // robed arbiter with scales + gavel
      const { cx, cy, s } = p;
      p.robe(cx, cy + s * 0.42, s * 1.05, s * 1.2);
      p.head(cx, cy - s * 0.42, s * 0.32);
      p.path([[cx - s * 0.4, cy - s * 0.6], [cx + s * 0.4, cy - s * 0.6], [cx + s * 0.3, cy - s * 0.82], [cx - s * 0.3, cy - s * 0.82]]);
      p.fill();
      p.eye(cx - s * 0.12, cy - s * 0.44); p.eye(cx + s * 0.12, cy - s * 0.44);
      const y = cy - s * 0.05;
      p.ctx.beginPath(); p.ctx.moveTo(cx - s * 0.85, y); p.ctx.lineTo(cx + s * 0.85, y);
      p.line(Math.max(2, s * 0.05), '#ffd94d');
      [-1, 1].forEach(d => {
        p.ctx.beginPath();
        p.ctx.moveTo(cx + d * s * 0.85, y); p.ctx.lineTo(cx + d * s * 0.68, y + s * 0.34);
        p.ctx.moveTo(cx + d * s * 0.85, y); p.ctx.lineTo(cx + d * s * 1.02, y + s * 0.34);
        p.line(Math.max(1.5, s * 0.035), p.rim);
        p.ctx.beginPath(); p.ctx.ellipse(cx + d * s * 0.85, y + s * 0.38, s * 0.2, s * 0.09, 0, 0, Math.PI);
        p.accent();
      });
      p.ell(cx, cy + s * 0.62, s * 0.15, s * 0.15); p.accent();
    },
    oracle(p, r) { // veiled seer cradling an orb
      const { cx, cy, s } = p;
      p.robe(cx, cy + s * 0.42, s * 1.0, s * 1.2);
      p.head(cx, cy - s * 0.44, s * 0.31);
      p.ctx.beginPath(); p.ctx.arc(cx, cy - s * 0.44, s * 0.46, Math.PI * 1.05, Math.PI * 1.95);
      p.line(Math.max(2.5, s * 0.09), p.glow);
      p.eye(cx - s * 0.11, cy - s * 0.46); p.eye(cx + s * 0.11, cy - s * 0.46);
      p.ell(cx, cy + s * 0.34, s * 0.3, s * 0.3); p.accent();
      p.ell(cx - s * 0.1, cy + s * 0.24, s * 0.1, s * 0.1); p.pale();
      p.sparkles(6, r);
    },
    golem(p, r) { // bulky construct, cracked chest core
      const { cx, cy, s } = p;
      p.path([[cx - s * 0.62, cy - s * 0.3], [cx + s * 0.62, cy - s * 0.3],
              [cx + s * 0.5, cy + s * 0.55], [cx - s * 0.5, cy + s * 0.55]]);
      p.fill();
      p.path([[cx - s * 0.3, cy - s * 0.78], [cx + s * 0.3, cy - s * 0.78], [cx + s * 0.26, cy - s * 0.34], [cx - s * 0.26, cy - s * 0.34]]);
      p.fill();
      p.eye(cx - s * 0.13, cy - s * 0.58); p.eye(cx + s * 0.13, cy - s * 0.58);
      [-1, 1].forEach(d => {
        p.ell(cx + d * s * 0.82, cy + s * 0.42, s * 0.26, s * 0.3); p.fill();
        p.path([[cx + d * s * 0.55, cy - s * 0.2], [cx + d * s * 0.95, cy - s * 0.28], [cx + d * s * 0.88, cy + s * 0.2], [cx + d * s * 0.52, cy + s * 0.25]]);
        p.fill();
      });
      [[-0.34], [0.3]].forEach(([o]) => {
        p.path([[cx + o * s, cy + s * 0.55], [cx + (o + 0.26) * s, cy + s * 0.55],
                [cx + (o + 0.22) * s, cy + s * 0.95], [cx + (o - 0.04) * s, cy + s * 0.95]]);
        p.fill();
      });
      p.flame(cx, cy + s * 0.28, s * 0.22, s * 0.55); p.accent();
      for (let i = 0; i < 3; i++) {
        p.ctx.beginPath();
        p.ctx.moveTo(cx - s * 0.4 + i * s * 0.38, cy - s * 0.24);
        p.ctx.lineTo(cx - s * 0.28 + i * s * 0.38, cy + s * (0.1 + r * 0.2));
        p.line(Math.max(1.5, s * 0.04), p.glow);
      }
    },
    hydra(p, r) { // three serpent heads on a coiled body
      const { cx, cy, s } = p;
      p.ell(cx, cy + s * 0.62, s * 0.78, s * 0.36); p.fill();
      [-0.55, 0, 0.55].forEach((o, i) => {
        const hx = cx + o * s, hy = cy - s * (0.62 + (i === 1 ? 0.28 : 0) + r * 0.1);
        p.ctx.beginPath(); p.ctx.moveTo(cx + o * s * 0.6, cy + s * 0.5);
        p.ctx.quadraticCurveTo(cx + o * s * 1.25, cy, hx, hy + s * 0.2);
        p.line(Math.max(3, s * 0.17), p.ink);
        p.head(hx, hy, s * 0.24);
        p.path([[hx + s * 0.16, hy - s * 0.08], [hx + s * 0.46, hy + s * 0.06], [hx + s * 0.14, hy + s * 0.14]]);
        p.fill();
        p.eye(hx + s * 0.08, hy - s * 0.05);
        p.flame(hx + s * 0.55, hy + s * 0.1, s * 0.1, s * 0.26); p.accent();
      });
    },
    eel(p, r) { // sinuous mirror eel
      const { cx, cy, s } = p;
      p.ctx.beginPath();
      p.ctx.moveTo(cx - s * 0.95, cy + s * 0.55);
      p.ctx.bezierCurveTo(cx - s * 0.3, cy - s * 0.75, cx + s * 0.35, cy + s * 0.75, cx + s * 0.72, cy - s * 0.42);
      p.line(Math.max(4, s * 0.24), p.ink);
      p.ctx.beginPath();
      p.ctx.moveTo(cx - s * 0.95, cy + s * 0.55);
      p.ctx.bezierCurveTo(cx - s * 0.3, cy - s * 0.75, cx + s * 0.35, cy + s * 0.75, cx + s * 0.72, cy - s * 0.42);
      p.line(Math.max(1.5, s * 0.05), p.rim);
      p.head(cx + s * 0.78, cy - s * 0.52, s * 0.26);
      p.eye(cx + s * 0.84, cy - s * 0.58);
      [-1, 1].forEach(d => p.wing(cx + s * 0.55, cy - s * 0.3, d, 0.45 + r * 0.2));
      p.sparkles(4, r);
    },
    crab(p, r) { // armoured harbour crab, huge claws
      const { cx, cy, s } = p;
      [-1, 1].forEach(d => {
        p.ell(cx + d * s * 0.88, cy - s * 0.42, s * 0.34, s * 0.42, d * 0.5); p.fill();
        p.path([[cx + d * s * 0.78, cy - s * 0.72], [cx + d * s * 1.12, cy - s * 0.95], [cx + d * s * 1.0, cy - s * 0.55]]);
        p.accent();
        for (let i = 0; i < 3; i++) {
          p.ctx.beginPath(); p.ctx.moveTo(cx + d * s * 0.6, cy + s * (0.25 + i * 0.18));
          p.ctx.lineTo(cx + d * s * 1.05, cy + s * (0.55 + i * 0.2));
          p.line(Math.max(2.5, s * 0.09), p.ink);
        }
      });
      p.ell(cx, cy + s * 0.18, s * 0.72, s * 0.52); p.fill();
      [-1, 1].forEach(d => {
        p.ctx.beginPath(); p.ctx.moveTo(cx + d * s * 0.2, cy - s * 0.28); p.ctx.lineTo(cx + d * s * 0.26, cy - s * 0.62);
        p.line(Math.max(2, s * 0.06), p.rim);
        p.eye(cx + d * s * 0.27, cy - s * 0.68, s * 0.09);
      });
      for (let i = 0; i < 4; i++) {
        p.path([[cx - s * 0.45 + i * s * 0.3, cy - s * 0.22], [cx - s * 0.33 + i * s * 0.3, cy - s * (0.48 + r * 0.14)], [cx - s * 0.2 + i * s * 0.3, cy - s * 0.2]]);
        p.accent();
      }
    },
    choir(p, r) { // three hooded singers with a shared halo
      const { cx, cy, s } = p;
      p.ctx.beginPath(); p.ctx.ellipse(cx, cy - s * 0.82, s * 0.62, s * 0.16, 0, 0, Math.PI * 2);
      p.line(Math.max(2.5, s * 0.07), '#ffd94d');
      [-0.52, 0, 0.52].forEach((o, i) => {
        const h = i === 1 ? 1.25 : 1.0;
        p.robe(cx + o * s, cy + s * (0.95 - h * 0.55), s * 0.62, s * h);
        p.head(cx + o * s, cy + s * (0.95 - h) - s * 0.12, s * 0.22);
        p.eye(cx + o * s - s * 0.08, cy + s * (0.95 - h) - s * 0.14, s * 0.04);
        p.eye(cx + o * s + s * 0.08, cy + s * (0.95 - h) - s * 0.14, s * 0.04);
      });
      p.sparkles(4, r);
    },
    swarm(p, r) { // cluster of sparks with tiny wings
      const { cx, cy, s } = p;
      const spots = [[0, -0.35, 0.34], [-0.55, 0.05, 0.26], [0.55, 0.02, 0.28], [-0.3, 0.52, 0.22], [0.34, 0.55, 0.24], [0.02, 0.18, 0.2]];
      spots.forEach(([ox, oy, rr], i) => {
        const x = cx + ox * s, y = cy + oy * s;
        [-1, 1].forEach(d => p.wing(x + d * s * rr * 0.5, y - s * rr * 0.4, d, rr * (1.1 + r * 0.4)));
        p.flame(x, y + s * rr * 0.7, s * rr * 0.85, s * rr * 1.9); p.accent();
        p.eye(x - s * rr * 0.3, y - s * rr * 0.25, s * 0.04);
        p.eye(x + s * rr * 0.3, y - s * rr * 0.25, s * 0.04);
      });
    },
    duelist(p, r) { // masked fencer, rapier raised
      const { cx, cy, s } = p;
      p.robe(cx, cy + s * 0.4, s * 0.85, s * 1.15);
      p.head(cx, cy - s * 0.44, s * 0.31);
      p.ell(cx, cy - s * 0.46, s * 0.3, s * 0.17); p.pale();
      p.eye(cx - s * 0.12, cy - s * 0.47, s * 0.045);
      p.eye(cx + s * 0.12, cy - s * 0.47, s * 0.045);
      p.path([[cx - s * 0.34, cy - s * 0.66], [cx + s * 0.1, cy - s * 1.05], [cx + s * 0.42, cy - s * 0.6]]);
      p.accent();
      p.sword(cx + s * 0.5, cy + s * 0.3, 0.85 + r * 0.25, s * 1.15);
      p.ell(cx, cy + s * 0.3, s * 0.13, s * 0.13); p.accent();
    },
    shaman(p, r) { // antlered spore shaman
      const { cx, cy, s } = p;
      p.robe(cx, cy + s * 0.42, s * 0.95, s * 1.15);
      p.head(cx, cy - s * 0.42, s * 0.3);
      [-1, 1].forEach(d => {
        p.ctx.beginPath(); p.ctx.moveTo(cx + d * s * 0.18, cy - s * 0.66);
        p.ctx.quadraticCurveTo(cx + d * s * 0.55, cy - s * 0.95, cx + d * s * 0.72, cy - s * 1.12);
        p.line(Math.max(2.5, s * 0.07), p.rim);
        p.ctx.beginPath(); p.ctx.moveTo(cx + d * s * 0.45, cy - s * 0.88); p.ctx.lineTo(cx + d * s * 0.62, cy - s * 0.72);
        p.line(Math.max(2, s * 0.05), p.rim);
      });
      p.eye(cx - s * 0.11, cy - s * 0.44); p.eye(cx + s * 0.11, cy - s * 0.44);
      for (let i = 0; i < 6; i++) {
        const a = r * 6 + i * 1.05;
        p.ell(cx + Math.cos(a) * s * 0.78, cy + Math.sin(a) * s * 0.62, s * 0.07, s * 0.07);
        p.accent();
      }
      p.ell(cx, cy + s * 0.4, s * 0.2, s * 0.14); p.accent();
    },
    stag(p, r) { // great stag, lantern heart, branch antlers
      const { cx, cy, s } = p;
      p.ell(cx - s * 0.12, cy + s * 0.3, s * 0.68, s * 0.4); p.fill();
      p.path([[cx + s * 0.42, cy + s * 0.18], [cx + s * 0.72, cy - s * 0.42], [cx + s * 0.94, cy - s * 0.34], [cx + s * 0.68, cy + s * 0.34]]);
      p.fill();
      p.head(cx + s * 0.86, cy - s * 0.46, s * 0.24);
      p.eye(cx + s * 0.92, cy - s * 0.5);
      [-0.1, 0.16].forEach(o => {
        p.ctx.beginPath(); p.ctx.moveTo(cx + (0.8 + o) * s, cy - s * 0.64);
        p.ctx.quadraticCurveTo(cx + (0.62 + o) * s, cy - s * 1.05, cx + (0.9 + o) * s, cy - s * 1.22);
        p.line(Math.max(2.5, s * 0.07), p.rim);
        p.ctx.beginPath(); p.ctx.moveTo(cx + (0.7 + o) * s, cy - s * 0.95); p.ctx.lineTo(cx + (0.45 + o) * s, cy - s * 1.02);
        p.line(Math.max(2, s * 0.05), p.rim);
      });
      [[-0.62], [-0.3], [0.28], [0.52]].forEach(([o]) => {
        p.path([[cx + o * s, cy + s * 0.55], [cx + (o + 0.13) * s, cy + s * 0.55],
                [cx + (o + 0.09) * s, cy + s * 0.98], [cx + (o - 0.04) * s, cy + s * 0.98]]);
        p.fill();
      });
      p.flame(cx - s * 0.05, cy + s * 0.42, s * 0.16, s * 0.42); p.accent();
      p.sparkles(3, r);
    },
    plant(p, r) { // venom bloom / thorn growth
      const { cx, cy, s } = p;
      p.ctx.beginPath(); p.ctx.moveTo(cx, cy + s * 0.95);
      p.ctx.quadraticCurveTo(cx - s * 0.15, cy + s * 0.3, cx, cy - s * 0.25);
      p.line(Math.max(3, s * 0.13), p.ink);
      [-1, 1].forEach(d => {
        p.ell(cx + d * s * 0.42, cy + s * 0.55, s * 0.34, s * 0.15, d * -0.6); p.fill();
        p.path([[cx + d * s * 0.08, cy + s * 0.35], [cx + d * s * 0.42, cy + s * 0.18], [cx + d * s * 0.1, cy + s * 0.55]]);
        p.accent();
      });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + r;
        p.ell(cx + Math.cos(a) * s * 0.34, cy - s * 0.48 + Math.sin(a) * s * 0.3, s * 0.24, s * 0.13, a);
        p.fill();
      }
      p.ell(cx, cy - s * 0.48, s * 0.24, s * 0.24); p.accent();
      p.eye(cx - s * 0.08, cy - s * 0.5, s * 0.04); p.eye(cx + s * 0.08, cy - s * 0.5, s * 0.04);
    },
    tree(p, r) { // heartwood tree with glowing hollow
      const { cx, cy, s } = p;
      p.path([[cx - s * 0.22, cy + s * 0.95], [cx - s * 0.12, cy - s * 0.1], [cx + s * 0.12, cy - s * 0.1], [cx + s * 0.22, cy + s * 0.95]]);
      p.fill();
      [-0.55, 0, 0.55].forEach((o, i) => {
        p.ell(cx + o * s, cy - s * (0.52 + (i === 1 ? 0.3 : 0)), s * 0.48, s * 0.42);
        p.fill();
      });
      p.ell(cx, cy + s * 0.42, s * 0.15, s * 0.22); p.accent();
      p.eye(cx - s * 0.07, cy + s * 0.36, s * 0.035); p.eye(cx + s * 0.07, cy + s * 0.36, s * 0.035);
      p.sparkles(5, r);
    },
    seraph(p, r) { // six-winged seraph
      const { cx, cy, s } = p;
      [-1, 1].forEach(d => { p.wing(cx + d * s * 0.2, cy - s * 0.42, d, 1.05); p.wing(cx + d * s * 0.2, cy - s * 0.02, d, 0.8); p.wing(cx + d * s * 0.18, cy + s * 0.38, d, 0.55 + r * 0.2); });
      p.robe(cx, cy + s * 0.42, s * 0.8, s * 1.2);
      p.head(cx, cy - s * 0.46, s * 0.3);
      p.ctx.beginPath(); p.ctx.ellipse(cx, cy - s * 0.88, s * 0.34, s * 0.1, 0, 0, Math.PI * 2);
      p.line(Math.max(2.5, s * 0.07), '#ffd94d');
      p.eye(cx - s * 0.11, cy - s * 0.48); p.eye(cx + s * 0.11, cy - s * 0.48);
      p.flame(cx, cy + s * 0.36, s * 0.18, s * 0.48); p.accent();
    },
    herald(p, r) { // banner herald with trumpet
      const { cx, cy, s } = p;
      p.robe(cx - s * 0.15, cy + s * 0.42, s * 0.85, s * 1.15);
      p.head(cx - s * 0.15, cy - s * 0.44, s * 0.3);
      p.path([[cx - s * 0.48, cy - s * 0.62], [cx + s * 0.18, cy - s * 0.62], [cx - s * 0.15, cy - s * 0.95]]);
      p.accent();
      p.eye(cx - s * 0.26, cy - s * 0.46); p.eye(cx - s * 0.04, cy - s * 0.46);
      p.ctx.beginPath(); p.ctx.moveTo(cx + s * 0.55, cy + s * 0.9); p.ctx.lineTo(cx + s * 0.55, cy - s * 0.95);
      p.line(Math.max(2.5, s * 0.06), p.rim);
      p.path([[cx + s * 0.55, cy - s * 0.95], [cx + s * 1.05, cy - s * 0.78], [cx + s * 0.55, cy - s * 0.5]]);
      p.accent();
      GT.starPath(p.ctx, cx + s * 0.72, cy - s * 0.74, s * 0.11); p.pale();
      p.sparkles(3, r);
    },
    keeper(p, r) { // lantern keeper on a pole
      const { cx, cy, s } = p;
      p.robe(cx - s * 0.28, cy + s * 0.42, s * 0.85, s * 1.15);
      p.head(cx - s * 0.28, cy - s * 0.44, s * 0.3);
      p.path([[cx - s * 0.62, cy - s * 0.58], [cx + s * 0.06, cy - s * 0.58], [cx - s * 0.28, cy - s * 0.92]]);
      p.fill();
      p.eye(cx - s * 0.39, cy - s * 0.46); p.eye(cx - s * 0.17, cy - s * 0.46);
      p.ctx.beginPath(); p.ctx.moveTo(cx + s * 0.42, cy + s * 0.9); p.ctx.lineTo(cx + s * 0.42, cy - s * 0.55);
      p.line(Math.max(2.5, s * 0.06), p.rim);
      p.path([[cx + s * 0.2, cy - s * 0.55], [cx + s * 0.64, cy - s * 0.55], [cx + s * 0.58, cy - s * 0.05], [cx + s * 0.26, cy - s * 0.05]]);
      p.fill();
      p.flame(cx + s * 0.42, cy - s * 0.12, s * 0.13, s * 0.36); p.accent();
      p.sparkles(4, r);
    },
    archer(p, r) { // gilded archer, bow drawn
      const { cx, cy, s } = p;
      p.robe(cx - s * 0.2, cy + s * 0.42, s * 0.8, s * 1.15);
      p.head(cx - s * 0.2, cy - s * 0.44, s * 0.3);
      p.path([[cx - s * 0.52, cy - s * 0.6], [cx + s * 0.12, cy - s * 0.6], [cx - s * 0.2, cy - s * 0.9]]);
      p.accent();
      p.eye(cx - s * 0.31, cy - s * 0.46); p.eye(cx - s * 0.09, cy - s * 0.46);
      p.ctx.beginPath(); p.ctx.arc(cx + s * 0.28, cy - s * 0.05, s * 0.72, -1.15, 1.15);
      p.line(Math.max(3, s * 0.08), '#ffd94d');
      p.ctx.beginPath();
      p.ctx.moveTo(cx + s * 0.28 + Math.cos(-1.15) * s * 0.72, cy - s * 0.05 + Math.sin(-1.15) * s * 0.72);
      p.ctx.lineTo(cx + s * 0.28 + Math.cos(1.15) * s * 0.72, cy - s * 0.05 + Math.sin(1.15) * s * 0.72);
      p.line(Math.max(1.5, s * 0.035), p.rim);
      p.ctx.beginPath(); p.ctx.moveTo(cx - s * 0.05, cy - s * 0.05); p.ctx.lineTo(cx + s * 0.95, cy - s * 0.05);
      p.line(Math.max(2, s * 0.05), p.rim);
      p.path([[cx + s * 0.95, cy - s * 0.13], [cx + s * 1.14, cy - s * 0.05], [cx + s * 0.95, cy + s * 0.03]]);
      p.accent();
    },
    broker(p, r) { // arcade broker with coin scales + ledger
      const { cx, cy, s } = p;
      p.robe(cx, cy + s * 0.42, s * 0.95, s * 1.15);
      p.head(cx, cy - s * 0.44, s * 0.3);
      p.path([[cx - s * 0.42, cy - s * 0.62], [cx + s * 0.42, cy - s * 0.62], [cx + s * 0.3, cy - s * 0.86], [cx - s * 0.3, cy - s * 0.86]]);
      p.fill();
      p.eye(cx - s * 0.11, cy - s * 0.46); p.eye(cx + s * 0.11, cy - s * 0.46);
      [-0.45, 0, 0.45].forEach((o, i) => {
        p.ell(cx + o * s, cy + s * (0.42 + (i === 1 ? -0.14 : 0)), s * 0.19, s * 0.19);
        p.ctx.fillStyle = '#ffd94d'; p.ctx.fill();
        p.ctx.lineWidth = Math.max(1.2, s * 0.035); p.ctx.strokeStyle = '#8a5a00'; p.ctx.stroke();
        GT.text(p.ctx, '¢', cx + o * s, cy + s * (0.43 + (i === 1 ? -0.14 : 0)), s * 0.24, '#8a5a00');
      });
      p.sparkles(3, r);
    },
    alchemist(p, r) { // alchemist with bubbling flask
      const { cx, cy, s } = p;
      p.robe(cx - s * 0.22, cy + s * 0.42, s * 0.9, s * 1.15);
      p.head(cx - s * 0.22, cy - s * 0.44, s * 0.3);
      p.path([[cx - s * 0.58, cy - s * 0.6], [cx + s * 0.14, cy - s * 0.6], [cx - s * 0.22, cy - s * 1.05]]);
      p.fill();
      p.eye(cx - s * 0.33, cy - s * 0.46); p.eye(cx - s * 0.11, cy - s * 0.46);
      p.path([[cx + s * 0.42, cy - s * 0.35], [cx + s * 0.62, cy - s * 0.35], [cx + s * 0.62, cy - s * 0.02],
              [cx + s * 0.88, cy + s * 0.55], [cx + s * 0.16, cy + s * 0.55], [cx + s * 0.42, cy - s * 0.02]]);
      p.fill();
      p.ell(cx + s * 0.52, cy + s * 0.34, s * 0.24, s * 0.18); p.accent();
      [0.42, 0.58, 0.5].forEach((o, i) => {
        p.ell(cx + o * s, cy - s * (0.5 + i * 0.22), s * (0.06 + i * 0.02), s * (0.06 + i * 0.02));
        p.accent();
      });
    },
    flame(p, r) { // spell: great flame over a brazier
      const { cx, cy, s } = p;
      p.flame(cx, cy + s * 0.35, s * 0.62, s * 1.55); p.accent();
      p.flame(cx, cy + s * 0.35, s * 0.36, s * 1.05); p.pale();
      p.path([[cx - s * 0.55, cy + s * 0.42], [cx + s * 0.55, cy + s * 0.42], [cx + s * 0.32, cy + s * 0.78], [cx - s * 0.32, cy + s * 0.78]]);
      p.fill();
      p.ctx.beginPath(); p.ctx.moveTo(cx, cy + s * 0.78); p.ctx.lineTo(cx, cy + s * 0.98);
      p.line(Math.max(3, s * 0.1), p.rim);
      p.sparkles(6, r);
    },
    wave(p, r) { // spell: curling wave with foam crown
      const { cx, cy, s } = p;
      p.ctx.beginPath();
      p.ctx.moveTo(cx - s * 0.95, cy + s * 0.8);
      p.ctx.bezierCurveTo(cx - s * 0.9, cy - s * 0.5, cx + s * 0.1, cy - s * 1.05, cx + s * 0.75, cy - s * 0.55);
      p.ctx.bezierCurveTo(cx + s * 0.3, cy - s * 0.55, cx + s * 0.25, cy - s * 0.1, cx + s * 0.6, cy + s * 0.25);
      p.ctx.lineTo(cx + s * 0.95, cy + s * 0.8);
      p.ctx.closePath(); p.fill();
      for (let i = 0; i < 5; i++) {
        p.ell(cx - s * 0.55 + i * s * 0.3, cy - s * (0.72 - Math.abs(i - 2) * 0.12), s * 0.13, s * 0.13);
        p.pale();
      }
      p.ctx.beginPath(); p.ctx.arc(cx + s * 0.32, cy - s * 0.28, s * 0.3, 0.4, 4.6);
      p.line(Math.max(2.5, s * 0.07), p.glow);
      p.sparkles(3, r);
    },
    star(p, r) { // spell: falling star with rays
      const { cx, cy, s } = p;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + r;
        p.ctx.beginPath();
        p.ctx.moveTo(cx + Math.cos(a) * s * 0.55, cy - s * 0.25 + Math.sin(a) * s * 0.55);
        p.ctx.lineTo(cx + Math.cos(a) * s * (0.85 + (i % 2) * 0.2), cy - s * 0.25 + Math.sin(a) * s * (0.85 + (i % 2) * 0.2));
        p.line(Math.max(2, s * 0.06), p.glow);
      }
      GT.starPath(p.ctx, cx, cy - s * 0.25, s * 0.55); p.accent();
      GT.starPath(p.ctx, cx, cy - s * 0.25, s * 0.3); p.pale();
      [-0.4, 0, 0.4].forEach(o => {
        p.ctx.beginPath(); p.ctx.moveTo(cx + o * s, cy + s * 0.42);
        p.ctx.quadraticCurveTo(cx + o * s * 1.4, cy + s * 0.75, cx + o * s * 1.7, cy + s * 0.95);
        p.line(Math.max(2, s * 0.055), p.glow);
      });
    },
    scroll(p, r) { // decree scroll with wax seal
      const { cx, cy, s } = p;
      p.path([[cx - s * 0.62, cy - s * 0.75], [cx + s * 0.62, cy - s * 0.75],
              [cx + s * 0.62, cy + s * 0.7], [cx - s * 0.62, cy + s * 0.7]]);
      p.pale();
      p.ctx.lineWidth = Math.max(1.5, s * 0.04); p.ctx.strokeStyle = p.rim; p.ctx.stroke();
      [-0.78, 0.78].forEach(o => { p.ell(cx + o * s * 0.8, cy, s * 0.13, s * 0.78); p.fill(); });
      for (let i = 0; i < 4; i++) {
        p.ctx.beginPath(); p.ctx.moveTo(cx - s * 0.42, cy - s * 0.48 + i * s * 0.26);
        p.ctx.lineTo(cx + s * (0.42 - (i % 2) * 0.18), cy - s * 0.48 + i * s * 0.26);
        p.line(Math.max(2, s * 0.055), p.ink);
      }
      p.ell(cx + s * 0.34, cy + s * 0.52, s * 0.17, s * 0.17);
      p.ctx.fillStyle = '#c0392b'; p.ctx.fill();
      GT.starPath(p.ctx, cx + s * 0.34, cy + s * 0.52, s * 0.09); p.pale();
      p.sparkles(3, r);
    },
    mask(p, r) { // masquerade mask
      const { cx, cy, s } = p;
      p.path([[cx - s * 0.92, cy - s * 0.3], [cx - s * 0.35, cy - s * 0.62], [cx, cy - s * 0.34],
              [cx + s * 0.35, cy - s * 0.62], [cx + s * 0.92, cy - s * 0.3],
              [cx + s * 0.62, cy + s * 0.42], [cx, cy + s * 0.18], [cx - s * 0.62, cy + s * 0.42]]);
      p.fill();
      [-1, 1].forEach(d => {
        p.ell(cx + d * s * 0.38, cy - s * 0.12, s * 0.17, s * 0.1, d * 0.25);
        p.ctx.fillStyle = '#04121f'; p.ctx.fill();
        p.eye(cx + d * s * 0.38, cy - s * 0.12, s * 0.045);
        p.flame(cx + d * s * 0.85, cy - s * 0.25, s * 0.12, s * 0.5); p.accent();
      });
      GT.starPath(p.ctx, cx, cy - s * 0.42, s * 0.14); p.accent();
      p.sparkles(4, r);
    },
    heart(p, r) { // forge heart relic
      const { cx, cy, s } = p;
      p.ctx.beginPath();
      p.ctx.moveTo(cx, cy + s * 0.85);
      p.ctx.bezierCurveTo(cx - s * 1.05, cy + s * 0.1, cx - s * 0.72, cy - s * 0.85, cx - s * 0.3, cy - s * 0.85);
      p.ctx.bezierCurveTo(cx - s * 0.08, cy - s * 0.85, cx, cy - s * 0.62, cx, cy - s * 0.5);
      p.ctx.bezierCurveTo(cx, cy - s * 0.62, cx + s * 0.08, cy - s * 0.85, cx + s * 0.3, cy - s * 0.85);
      p.ctx.bezierCurveTo(cx + s * 0.72, cy - s * 0.85, cx + s * 1.05, cy + s * 0.1, cx, cy + s * 0.85);
      p.fill();
      p.flame(cx, cy + s * 0.38, s * 0.3, s * 0.85); p.accent();
      p.sparkles(5, r);
    },
    compass(p, r) { // compass rose relic
      const { cx, cy, s } = p;
      p.ell(cx, cy, s * 0.88, s * 0.88); p.fill();
      p.ell(cx, cy, s * 0.72, s * 0.72); p.pale();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + r * 0.4;
        const len = i % 2 ? s * 0.42 : s * 0.66;
        p.path([[cx + Math.cos(a) * len, cy + Math.sin(a) * len],
                [cx + Math.cos(a + 0.32) * s * 0.16, cy + Math.sin(a + 0.32) * s * 0.16],
                [cx + Math.cos(a - 0.32) * s * 0.16, cy + Math.sin(a - 0.32) * s * 0.16]]);
        if (i % 2) p.accent(); else { p.ctx.fillStyle = p.ink; p.ctx.fill(); }
      }
      p.ell(cx, cy, s * 0.13, s * 0.13); p.accent();
    },
    crown(p, r) { // thornmail crown relic
      const { cx, cy, s } = p;
      p.crown(cx, cy + s * 0.35, s * 1.5);
      for (let i = 0; i < 5; i++) {
        const x = cx - s * 0.6 + i * s * 0.3;
        p.path([[x, cy + s * 0.3], [x + s * 0.09, cy - s * (0.28 + (i % 2) * 0.22)], [x + s * 0.18, cy + s * 0.3]]);
        p.accent();
        p.ell(x + s * 0.09, cy + s * 0.42, s * 0.07, s * 0.07); p.pale();
      }
      p.sparkles(4, r);
    },
    bell(p, r) { // dawn bell relic
      const { cx, cy, s } = p;
      p.ell(cx, cy - s * 0.72, s * 0.14, s * 0.14); p.accent();
      p.ctx.beginPath();
      p.ctx.moveTo(cx - s * 0.28, cy - s * 0.62);
      p.ctx.quadraticCurveTo(cx - s * 0.62, cy - s * 0.1, cx - s * 0.72, cy + s * 0.42);
      p.ctx.lineTo(cx + s * 0.72, cy + s * 0.42);
      p.ctx.quadraticCurveTo(cx + s * 0.62, cy - s * 0.1, cx + s * 0.28, cy - s * 0.62);
      p.ctx.closePath(); p.fill();
      p.path([[cx - s * 0.78, cy + s * 0.42], [cx + s * 0.78, cy + s * 0.42], [cx + s * 0.7, cy + s * 0.62], [cx - s * 0.7, cy + s * 0.62]]);
      p.accent();
      p.ell(cx, cy + s * 0.78, s * 0.15, s * 0.15); p.accent();
      GT.starPath(p.ctx, cx, cy - s * 0.05, s * 0.2); p.pale();
      p.sparkles(5, r);
    },
  };

  GT.paintCardMotif = function (ctx, x, y, w, h, def) {
    if (!def.expansion || !ARCH[def.art]) { original(ctx, x, y, w, h, def); return; }
    const suit = GT.SUITS[def.suit];
    const cx = x + w / 2, cy = y + h * 0.54;
    const s = Math.min(w, h) * 0.34;
    ctx.save();
    if (def.rarity === 'legendary' || def.rarity === 'epic') {
      const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 1.9);
      halo.addColorStop(0, def.rarity === 'legendary' ? 'rgba(255,217,77,0.55)' : 'rgba(192,123,255,0.4)');
      halo.addColorStop(1, 'rgba(255,176,46,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(cx, cy, s * 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = def.rarity === 'legendary' ? 'rgba(255,233,160,0.8)' : 'rgba(224,184,255,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * s * 1.28, cy + Math.sin(a) * s * 1.28);
        ctx.lineTo(cx + Math.cos(a) * s * (i % 2 ? 1.5 : 1.72), cy + Math.sin(a) * s * (i % 2 ? 1.5 : 1.72));
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(2,10,18,0.45)';
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 1.02, s * 1.05, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ARCH[def.art](pen(ctx, cx, cy, s, suit), seedOf(def.id));
    ctx.restore();
  };
})();
