// art.js — distinct procedural artwork for every one of the 56 cards.
//
// v1 painted one shared "beast" silhouette on every creature, so a phoenix
// and a wolf looked like the same black cat. This module replaces that with
// a hand-drawn vector motif per card id: phoenix, leviathan, wolf, golem,
// dancer, treant, sentinel, acolyte, stag, drake, matriarch and so on, plus
// a unique scene glyph for every spell and relic. Everything is canvas
// paths — no images, no network — drawn as a dark silhouette with a pale
// suit-coloured rim and glowing accents so each card reads at board size.
// Rarity also shows in the art: legendaries get a radiant gold halo and
// crown sparkles, epics a violet aura ring.
'use strict';
var GT = window.GT;

// ---- tiny vector helpers (all coordinates relative to cx, cy, unit s) ----
function P(ctx, pts) { // polygon from [x,y] pairs
  ctx.beginPath();
  pts.forEach(function (p, i) { i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); });
  ctx.closePath();
}
function E(ctx, x, y, rx, ry, rot) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
}
function Q(ctx, x0, y0, cx, cy, x1, y1) { // quadratic curve as its own path
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1);
}

// A motif painter receives a pen: {ctx, cx, cy, s, suit, ink, rim, glow}
//   ink  = silhouette fill, rim = stroke, glow = suit accent colour.
// fill() fills+strokes the current path in ink/rim; accent() in glow.
function makePen(ctx, cx, cy, s, suit) {
  return {
    ctx: ctx, cx: cx, cy: cy, s: s, suit: suit,
    ink: 'rgba(5,17,27,0.92)', rim: suit.pale, glow: suit.color,
    fill: function () { ctx.fillStyle = this.ink; ctx.fill(); ctx.lineWidth = Math.max(1.4, s * 0.045); ctx.strokeStyle = this.rim; ctx.stroke(); },
    accent: function () { ctx.fillStyle = this.glow; ctx.fill(); },
    pale: function () { ctx.fillStyle = this.rim; ctx.fill(); },
    line: function (w, color) { ctx.lineWidth = w; ctx.strokeStyle = color || this.rim; ctx.lineCap = 'round'; ctx.stroke(); },
    eye: function (x, y, r) { E(ctx, x, y, r || s * 0.055, r || s * 0.055); this.accent(); },
    // mirrored wing sweeping up from (x,y); dir = -1 left, +1 right
    wing: function (x, y, dir, big, color) {
      var b = big || 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + dir * s * 0.85 * b, y - s * 0.95 * b, x + dir * s * 1.05 * b, y - s * 0.55 * b);
      ctx.quadraticCurveTo(x + dir * s * 0.72 * b, y - s * 0.42 * b, x + dir * s * 0.88 * b, y - s * 0.12 * b);
      ctx.quadraticCurveTo(x + dir * s * 0.55 * b, y - s * 0.05 * b, x + dir * s * 0.62 * b, y + s * 0.28 * b);
      ctx.quadraticCurveTo(x + dir * s * 0.3 * b, y + s * 0.22 * b, x, y + s * 0.3 * b);
      ctx.closePath();
      if (color) {
        ctx.fillStyle = color; ctx.fill();
        ctx.lineWidth = Math.max(1.4, s * 0.045); ctx.strokeStyle = this.rim; ctx.stroke();
      } else this.fill();
    },
    crown: function (x, y, w) {
      P(ctx, [[x - w, y], [x - w, y - s * 0.34], [x - w * 0.45, y - s * 0.1], [x, y - s * 0.46],
              [x + w * 0.45, y - s * 0.1], [x + w, y - s * 0.34], [x + w, y]]);
      ctx.fillStyle = '#f2c230'; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = '#8a6a10'; ctx.stroke();
      E(ctx, x, y - s * 0.13, s * 0.07, s * 0.07); this.accent();
    },
    robe: function (x, y, w, h) { // hooded/robed figure body
      ctx.beginPath();
      ctx.moveTo(x - w, y + h);
      ctx.quadraticCurveTo(x - w * 0.92, y - h * 0.35, x - w * 0.42, y - h * 0.72);
      ctx.quadraticCurveTo(x, y - h * 1.02, x + w * 0.42, y - h * 0.72);
      ctx.quadraticCurveTo(x + w * 0.92, y - h * 0.35, x + w, y + h);
      ctx.closePath(); this.fill();
    },
    head: function (x, y, r) { E(ctx, x, y, r, r * 1.12); this.fill(); },
    staff: function (x, yTop, yBot, orb) {
      Q(ctx, x, yBot, x + s * 0.06, (yTop + yBot) / 2, x, yTop); this.line(s * 0.07, this.rim);
      if (orb) { E(ctx, x, yTop - s * 0.1, s * 0.14, s * 0.14); this.accent(); E(ctx, x, yTop - s * 0.1, s * 0.06, s * 0.06); this.pale(); }
    },
    sword: function (x, y, ang, len) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      P(ctx, [[-s * 0.05, 0], [0, -len], [s * 0.05, 0]]); this.pale();
      ctx.fillStyle = '#d4af37'; ctx.fillRect(-s * 0.17, 0, s * 0.34, s * 0.07);
      ctx.fillRect(-s * 0.035, s * 0.07, s * 0.07, s * 0.24);
      ctx.restore();
    },
    shieldShape: function (x, y, w, h) {
      ctx.beginPath();
      ctx.moveTo(x - w, y - h); ctx.lineTo(x + w, y - h);
      ctx.quadraticCurveTo(x + w, y + h * 0.45, x, y + h);
      ctx.quadraticCurveTo(x - w, y + h * 0.45, x - w, y - h);
      ctx.closePath(); this.fill();
    },
    flame: function (x, y, w, h) {
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.quadraticCurveTo(x - w * 1.05, y - h * 0.55, x - w * 0.25, y - h * 0.72);
      ctx.quadraticCurveTo(x - w * 0.1, y - h * 0.95, x + w * 0.28, y - h);
      ctx.quadraticCurveTo(x + w * 0.85, y - h * 0.6, x + w, y);
      ctx.quadraticCurveTo(x, y + h * 0.16, x - w, y);
      ctx.closePath();
    },
    quadruped: function (dir) { // beast in profile; caller adds head/tail detail
      var cx = this.cx, cy = this.cy, s = this.s;
      E(ctx, cx, cy + s * 0.12, s * 0.78, s * 0.42); this.fill();              // body
      [[-0.52, 0.62], [-0.3, 0.68], [0.34, 0.68], [0.56, 0.6]].forEach(function (leg) {
        P(ctx, [[cx + leg[0] * s - s * 0.09, cy + s * 0.3], [cx + leg[0] * s + s * 0.09, cy + s * 0.3],
                [cx + leg[0] * s + s * 0.07, cy + leg[1] * s + s * 0.28], [cx + leg[0] * s - s * 0.07, cy + leg[1] * s + s * 0.28]]);
        this.fill();
      }.bind(this));
      void dir;
    },
  };
}

// ---- creature motifs, one per card ---------------------------------------
var CREATURES = {
  'ember-sprite': function (p) { // giggling flame imp
    p.flame(p.cx, p.cy + p.s * 0.72, p.s * 0.52, p.s * 1.55);
    p.ctx.fillStyle = '#ff7a3c'; p.ctx.fill(); p.ctx.lineWidth = 2; p.ctx.strokeStyle = '#ffd9b0'; p.ctx.stroke();
    p.flame(p.cx, p.cy + p.s * 0.66, p.s * 0.3, p.s * 1.0);
    p.ctx.fillStyle = '#ffb02e'; p.ctx.fill();
    p.eye(p.cx - p.s * 0.16, p.cy - p.s * 0.08); p.eye(p.cx + p.s * 0.16, p.cy - p.s * 0.08);
    p.ctx.fillStyle = '#7a2410';
    Q(p.ctx, p.cx - p.s * 0.16, p.cy + p.s * 0.14, p.cx, p.cy + p.s * 0.3, p.cx + p.s * 0.16, p.cy + p.s * 0.14);
    p.line(p.s * 0.06, '#7a2410');
  },
  'cinder-imp': function (p) { // horned imp with pitchfork + bat wings
    p.wing(p.cx - p.s * 0.2, p.cy - p.s * 0.1, -1, 0.72);
    p.wing(p.cx + p.s * 0.2, p.cy - p.s * 0.1, 1, 0.72);
    p.robe(p.cx, p.cy + p.s * 0.05, p.s * 0.42, p.s * 0.78);
    p.head(p.cx, p.cy - p.s * 0.52, p.s * 0.3);
    [-1, 1].forEach(function (d) {
      P(p.ctx, [[p.cx + d * p.s * 0.2, p.cy - p.s * 0.74], [p.cx + d * p.s * 0.52, p.cy - p.s * 1.02], [p.cx + d * p.s * 0.34, p.cy - p.s * 0.6]]);
      p.accent();
    });
    p.eye(p.cx - p.s * 0.12, p.cy - p.s * 0.52); p.eye(p.cx + p.s * 0.12, p.cy - p.s * 0.52);
    p.staff(p.cx + p.s * 0.58, p.cy - p.s * 0.62, p.cy + p.s * 0.8, false);
    [-0.14, 0, 0.14].forEach(function (o) {
      Q(p.ctx, p.cx + p.s * 0.58, p.cy - p.s * 0.6, p.cx + p.s * (0.58 + o), p.cy - p.s * 0.82, p.cx + p.s * (0.58 + o * 1.5), p.cy - p.s * 0.98);
      p.line(p.s * 0.05, p.rim);
    });
  },
  'ash-hound': function (p) { // hound in profile, ember mane + tail flame
    p.quadruped(1);
    E(p.ctx, p.cx + p.s * 0.82, p.cy - p.s * 0.28, p.s * 0.34, p.s * 0.27, -0.25); p.fill(); // head
    P(p.ctx, [[p.cx + p.s * 1.02, p.cy - p.s * 0.34], [p.cx + p.s * 1.32, p.cy - p.s * 0.16], [p.cx + p.s * 1.0, p.cy - p.s * 0.08]]); p.fill(); // snout
    P(p.ctx, [[p.cx + p.s * 0.62, p.cy - p.s * 0.48], [p.cx + p.s * 0.56, p.cy - p.s * 0.86], [p.cx + p.s * 0.84, p.cy - p.s * 0.52]]); p.fill(); // ear
    p.flame(p.cx + p.s * 0.42, p.cy - p.s * 0.28, p.s * 0.3, p.s * 0.72); p.accent(); // mane
    p.flame(p.cx - p.s * 0.92, p.cy + p.s * 0.3, p.s * 0.2, p.s * 0.85); p.accent();  // tail
    p.eye(p.cx + p.s * 0.88, p.cy - p.s * 0.34);
  },
  'magma-brute': function (p) { // cracked lava golem, huge fists
    P(p.ctx, [[p.cx - p.s * 0.62, p.cy + p.s * 0.85], [p.cx - p.s * 0.78, p.cy - p.s * 0.3], [p.cx - p.s * 0.3, p.cy - p.s * 0.62],
              [p.cx + p.s * 0.3, p.cy - p.s * 0.62], [p.cx + p.s * 0.78, p.cy - p.s * 0.3], [p.cx + p.s * 0.62, p.cy + p.s * 0.85]]); p.fill();
    E(p.ctx, p.cx - p.s * 0.88, p.cy + p.s * 0.55, p.s * 0.3, p.s * 0.34); p.fill();
    E(p.ctx, p.cx + p.s * 0.88, p.cy + p.s * 0.55, p.s * 0.3, p.s * 0.34); p.fill();
    p.head(p.cx, p.cy - p.s * 0.72, p.s * 0.26);
    p.eye(p.cx - p.s * 0.11, p.cy - p.s * 0.72, p.s * 0.07); p.eye(p.cx + p.s * 0.11, p.cy - p.s * 0.72, p.s * 0.07);
    // glowing cracks
    [[-0.3, -0.3, -0.05, 0.15, -0.25, 0.6], [0.35, -0.35, 0.12, 0.1, 0.3, 0.55], [0, -0.45, 0.05, 0, -0.05, 0.4]].forEach(function (c) {
      p.ctx.beginPath(); p.ctx.moveTo(p.cx + c[0] * p.s, p.cy + c[1] * p.s);
      p.ctx.lineTo(p.cx + c[2] * p.s, p.cy + c[3] * p.s); p.ctx.lineTo(p.cx + c[4] * p.s, p.cy + c[5] * p.s);
      p.line(p.s * 0.07, '#ffb02e');
    });
  },
  'kiln-golem': function (p) { // furnace golem: chimney head, firebox belly
    P(p.ctx, [[p.cx - p.s * 0.55, p.cy + p.s * 0.85], [p.cx - p.s * 0.62, p.cy - p.s * 0.42], [p.cx + p.s * 0.62, p.cy - p.s * 0.42], [p.cx + p.s * 0.55, p.cy + p.s * 0.85]]); p.fill();
    p.ctx.fillStyle = p.ink; p.ctx.fillRect(p.cx - p.s * 0.16, p.cy - p.s * 0.95, p.s * 0.32, p.s * 0.55);
    p.ctx.strokeStyle = p.rim; p.ctx.lineWidth = 2; p.ctx.strokeRect(p.cx - p.s * 0.16, p.cy - p.s * 0.95, p.s * 0.32, p.s * 0.55);
    p.flame(p.cx, p.cy - p.s * 0.92, p.s * 0.2, p.s * 0.5); p.accent();
    E(p.ctx, p.cx, p.cy + p.s * 0.28, p.s * 0.34, p.s * 0.36); p.accent(); // firebox
    p.flame(p.cx, p.cy + p.s * 0.55, p.s * 0.22, p.s * 0.55); p.pale();
    p.eye(p.cx - p.s * 0.28, p.cy - p.s * 0.18); p.eye(p.cx + p.s * 0.28, p.cy - p.s * 0.18);
    E(p.ctx, p.cx - p.s * 0.78, p.cy + p.s * 0.4, p.s * 0.22, p.s * 0.3); p.fill();
    E(p.ctx, p.cx + p.s * 0.78, p.cy + p.s * 0.4, p.s * 0.22, p.s * 0.3); p.fill();
  },
  'pyre-knight': function (p) { // plumed helm, shield, sword
    p.flame(p.cx, p.cy - p.s * 0.62, p.s * 0.3, p.s * 0.62); p.accent(); // plume
    p.robe(p.cx, p.cy + p.s * 0.12, p.s * 0.5, p.s * 0.8);
    p.head(p.cx, p.cy - p.s * 0.55, p.s * 0.3);
    p.ctx.fillStyle = p.rim; p.ctx.fillRect(p.cx - p.s * 0.2, p.cy - p.s * 0.58, p.s * 0.4, p.s * 0.07); // visor slit
    p.shieldShape(p.cx - p.s * 0.55, p.cy + p.s * 0.28, p.s * 0.36, p.s * 0.48);
    p.flame(p.cx - p.s * 0.55, p.cy + p.s * 0.5, p.s * 0.17, p.s * 0.48); p.accent();
    p.sword(p.cx + p.s * 0.62, p.cy - p.s * 0.05, 0.5, p.s * 0.95);
  },
  'phoenix-warden': function (p) { // phoenix: spread wings, crest, tail ribbons
    p.wing(p.cx - p.s * 0.12, p.cy - p.s * 0.05, -1, 1.12, '#c33d12');
    p.wing(p.cx + p.s * 0.12, p.cy - p.s * 0.05, 1, 1.12, '#c33d12');
    [-0.42, -0.14, 0.14, 0.42].forEach(function (o) { // tail ribbons
      Q(p.ctx, p.cx + o * p.s * 0.5, p.cy + p.s * 0.45, p.cx + o * p.s * 1.5, p.cy + p.s * 0.85, p.cx + o * p.s * 1.15, p.cy + p.s * 1.02);
      p.line(p.s * 0.1, o % 0.28 === 0 ? '#ffb02e' : '#ff7a3c');
    });
    E(p.ctx, p.cx, p.cy + p.s * 0.08, p.s * 0.34, p.s * 0.52); p.fill();
    p.head(p.cx, p.cy - p.s * 0.52, p.s * 0.24);
    P(p.ctx, [[p.cx + p.s * 0.16, p.cy - p.s * 0.56], [p.cx + p.s * 0.48, p.cy - p.s * 0.44], [p.cx + p.s * 0.16, p.cy - p.s * 0.36]]); p.accent(); // beak
    [-0.2, 0, 0.2].forEach(function (o) { p.flame(p.cx + o * p.s, p.cy - p.s * 0.68, p.s * 0.11, p.s * 0.42); p.accent(); }); // crest
    p.eye(p.cx + p.s * 0.08, p.cy - p.s * 0.56);
    E(p.ctx, p.cx, p.cy + p.s * 0.12, p.s * 0.13, p.s * 0.2); p.accent();
  },
  'solar-drake': function (p) { // dragon in profile: wing, horns, spiked tail
    p.wing(p.cx - p.s * 0.05, p.cy - p.s * 0.18, -1, 1.05, '#c33d12');
    E(p.ctx, p.cx + p.s * 0.1, p.cy + p.s * 0.25, p.s * 0.72, p.s * 0.4, -0.12); p.fill(); // body
    Q(p.ctx, p.cx + p.s * 0.6, p.cy + p.s * 0.05, p.cx + p.s * 0.95, p.cy - p.s * 0.45, p.cx + p.s * 1.05, p.cy - p.s * 0.62);
    p.line(p.s * 0.3, p.ink); // neck
    E(p.ctx, p.cx + p.s * 1.08, p.cy - p.s * 0.66, p.s * 0.3, p.s * 0.2, -0.3); p.fill(); // head
    P(p.ctx, [[p.cx + p.s * 1.28, p.cy - p.s * 0.72], [p.cx + p.s * 1.52, p.cy - p.s * 0.55], [p.cx + p.s * 1.24, p.cy - p.s * 0.5]]); p.fill(); // jaw
    [-0.12, 0.1].forEach(function (o) {
      P(p.ctx, [[p.cx + p.s * (0.92 + o), p.cy - p.s * 0.8], [p.cx + p.s * (0.72 + o), p.cy - p.s * 1.12], [p.cx + p.s * (1.06 + o), p.cy - p.s * 0.72]]);
      p.accent();
    });
    Q(p.ctx, p.cx - p.s * 0.55, p.cy + p.s * 0.35, p.cx - p.s * 1.15, p.cy + p.s * 0.55, p.cx - p.s * 1.3, p.cy + p.s * 0.15);
    p.line(p.s * 0.16, p.ink); // tail
    p.flame(p.cx - p.s * 1.3, p.cy + p.s * 0.2, p.s * 0.17, p.s * 0.5); p.accent();
    [[-0.25, 0.72], [0.42, 0.72]].forEach(function (leg) {
      P(p.ctx, [[p.cx + leg[0] * p.s, p.cy + p.s * 0.45], [p.cx + leg[0] * p.s + p.s * 0.16, p.cy + p.s * 0.45],
                [p.cx + leg[0] * p.s + p.s * 0.2, p.cy + leg[1] * p.s + p.s * 0.2], [p.cx + leg[0] * p.s, p.cy + leg[1] * p.s + p.s * 0.2]]);
      p.fill();
    });
    p.eye(p.cx + p.s * 1.14, p.cy - p.s * 0.7);
    E(p.ctx, p.cx + p.s * 0.15, p.cy + p.s * 0.32, p.s * 0.3, p.s * 0.24); p.accent(); // sun belly
  },
  'reef-scout': function (p) { // hooded scout with spear + shell
    p.robe(p.cx, p.cy + p.s * 0.1, p.s * 0.46, p.s * 0.82);
    p.head(p.cx, p.cy - p.s * 0.55, p.s * 0.28);
    p.ctx.beginPath(); p.ctx.arc(p.cx, p.cy - p.s * 0.58, p.s * 0.36, Math.PI * 0.95, Math.PI * 2.05); p.line(p.s * 0.14, p.glow); // hood
    p.eye(p.cx - p.s * 0.11, p.cy - p.s * 0.55); p.eye(p.cx + p.s * 0.11, p.cy - p.s * 0.55);
    p.staff(p.cx + p.s * 0.58, p.cy - p.s * 0.72, p.cy + p.s * 0.85, false);
    P(p.ctx, [[p.cx + p.s * 0.47, p.cy - p.s * 0.72], [p.cx + p.s * 0.58, p.cy - p.s * 1.05], [p.cx + p.s * 0.69, p.cy - p.s * 0.72]]); p.pale(); // spearhead
    E(p.ctx, p.cx - p.s * 0.5, p.cy + p.s * 0.42, p.s * 0.24, p.s * 0.2, 0.5); p.pale(); // shell
    p.ctx.beginPath(); p.ctx.arc(p.cx - p.s * 0.5, p.cy + p.s * 0.42, p.s * 0.12, 0, Math.PI * 1.6); p.line(p.s * 0.05, p.glow);
  },
  'tidecaller': function (p) { // robed adept, wave staff, circlet
    p.robe(p.cx, p.cy + p.s * 0.12, p.s * 0.52, p.s * 0.85);
    p.head(p.cx, p.cy - p.s * 0.58, p.s * 0.27);
    p.ctx.beginPath(); p.ctx.arc(p.cx, p.cy - p.s * 0.62, p.s * 0.3, Math.PI * 1.05, Math.PI * 1.95); p.line(p.s * 0.09, '#ffd94d');
    E(p.ctx, p.cx, p.cy - p.s * 0.9, p.s * 0.08, p.s * 0.08); p.accent();
    p.eye(p.cx - p.s * 0.1, p.cy - p.s * 0.58); p.eye(p.cx + p.s * 0.1, p.cy - p.s * 0.58);
    p.staff(p.cx + p.s * 0.62, p.cy - p.s * 0.55, p.cy + p.s * 0.88, true);
    Q(p.ctx, p.cx - p.s * 0.75, p.cy + p.s * 0.55, p.cx - p.s * 0.35, p.cy + p.s * 0.3, p.cx - p.s * 0.05, p.cy + p.s * 0.55);
    p.line(p.s * 0.09, p.glow);
    Q(p.ctx, p.cx - p.s * 0.05, p.cy + p.s * 0.72, p.cx + p.s * 0.3, p.cy + p.s * 0.48, p.cx + p.s * 0.62, p.cy + p.s * 0.72);
    p.line(p.s * 0.09, p.rim);
  },
  'coral-golem': function (p) { // bulky golem crowned with coral branches
    P(p.ctx, [[p.cx - p.s * 0.66, p.cy + p.s * 0.85], [p.cx - p.s * 0.8, p.cy - p.s * 0.25], [p.cx - p.s * 0.34, p.cy - p.s * 0.58],
              [p.cx + p.s * 0.34, p.cy - p.s * 0.58], [p.cx + p.s * 0.8, p.cy - p.s * 0.25], [p.cx + p.s * 0.66, p.cy + p.s * 0.85]]); p.fill();
    E(p.ctx, p.cx - p.s * 0.9, p.cy + p.s * 0.5, p.s * 0.28, p.s * 0.36); p.fill();
    E(p.ctx, p.cx + p.s * 0.9, p.cy + p.s * 0.5, p.s * 0.28, p.s * 0.36); p.fill();
    p.head(p.cx, p.cy - p.s * 0.66, p.s * 0.25);
    p.eye(p.cx - p.s * 0.1, p.cy - p.s * 0.66, p.s * 0.07); p.eye(p.cx + p.s * 0.1, p.cy - p.s * 0.66, p.s * 0.07);
    // coral branches on shoulders + head
    [[-0.62, -0.42], [0.62, -0.42], [0, -0.88]].forEach(function (b) {
      var bx = p.cx + b[0] * p.s, by = p.cy + b[1] * p.s;
      Q(p.ctx, bx, by + p.s * 0.25, bx, by - p.s * 0.1, bx - p.s * 0.16, by - p.s * 0.3); p.line(p.s * 0.09, '#ff8fb5');
      Q(p.ctx, bx, by + p.s * 0.25, bx + p.s * 0.05, by - p.s * 0.12, bx + p.s * 0.18, by - p.s * 0.28); p.line(p.s * 0.09, '#ff8fb5');
      Q(p.ctx, bx, by + p.s * 0.25, bx, by, bx, by - p.s * 0.38); p.line(p.s * 0.09, '#ffb3cd');
    });
    E(p.ctx, p.cx, p.cy + p.s * 0.2, p.s * 0.16, p.s * 0.16); p.pale(); // pearl heart
  },
  'abyss-serpent': function (p) { // coiled serpent, finned head, forked tongue
    Q(p.ctx, p.cx - p.s * 0.85, p.cy + p.s * 0.8, p.cx + p.s * 0.7, p.cy + p.s * 0.95, p.cx + p.s * 0.55, p.cy + p.s * 0.45);
    p.line(p.s * 0.34, p.ink);
    Q(p.ctx, p.cx + p.s * 0.55, p.cy + p.s * 0.45, p.cx - p.s * 0.55, p.cy + p.s * 0.3, p.cx - p.s * 0.3, p.cy - p.s * 0.25);
    p.line(p.s * 0.3, p.ink);
    Q(p.ctx, p.cx - p.s * 0.3, p.cy - p.s * 0.25, p.cx + p.s * 0.15, p.cy - p.s * 0.55, p.cx + p.s * 0.42, p.cy - p.s * 0.68);
    p.line(p.s * 0.26, p.ink);
    E(p.ctx, p.cx + p.s * 0.62, p.cy - p.s * 0.72, p.s * 0.36, p.s * 0.24, -0.2); p.fill(); // head
    P(p.ctx, [[p.cx + p.s * 0.88, p.cy - p.s * 0.8], [p.cx + p.s * 1.2, p.cy - p.s * 0.62], [p.cx + p.s * 0.86, p.cy - p.s * 0.52]]); p.fill();
    [-1, 1].forEach(function (d) { // fins
      P(p.ctx, [[p.cx + p.s * 0.42, p.cy - p.s * 0.78], [p.cx + p.s * (0.42 + d * 0.34), p.cy - p.s * 1.08], [p.cx + p.s * 0.62, p.cy - p.s * 0.62]]);
      p.accent();
    });
    p.eye(p.cx + p.s * 0.68, p.cy - p.s * 0.78, p.s * 0.07);
    Q(p.ctx, p.cx + p.s * 1.12, p.cy - p.s * 0.6, p.cx + p.s * 1.34, p.cy - p.s * 0.55, p.cx + p.s * 1.42, p.cy - p.s * 0.68);
    p.line(p.s * 0.045, '#ff6b9d');
    Q(p.ctx, p.cx + p.s * 1.12, p.cy - p.s * 0.6, p.cx + p.s * 1.32, p.cy - p.s * 0.48, p.cx + p.s * 1.44, p.cy - p.s * 0.48);
    p.line(p.s * 0.045, '#ff6b9d');
  },
  'pearl-oracle': function (p) { // veiled oracle cradling a glowing pearl
    p.robe(p.cx, p.cy + p.s * 0.14, p.s * 0.54, p.s * 0.86);
    p.head(p.cx, p.cy - p.s * 0.58, p.s * 0.27);
    p.ctx.beginPath(); p.ctx.arc(p.cx, p.cy - p.s * 0.5, p.s * 0.42, Math.PI * 0.9, Math.PI * 2.1); p.line(p.s * 0.16, p.rim); // veil
    p.eye(p.cx - p.s * 0.1, p.cy - p.s * 0.58); p.eye(p.cx + p.s * 0.1, p.cy - p.s * 0.58);
    E(p.ctx, p.cx, p.cy + p.s * 0.18, p.s * 0.3, p.s * 0.3); p.pale(); // pearl
    E(p.ctx, p.cx - p.s * 0.1, p.cy + p.s * 0.08, p.s * 0.1, p.s * 0.1); p.ctx.fillStyle = '#ffffff'; p.ctx.fill();
    Q(p.ctx, p.cx - p.s * 0.55, p.cy + p.s * 0.5, p.cx, p.cy + p.s * 0.68, p.cx + p.s * 0.55, p.cy + p.s * 0.5);
    p.line(p.s * 0.1, p.ink); // arms cradling
  },
  'leviathan': function (p) { // vast whale-serpent: jaw, fins, spout, tiny crown
    E(p.ctx, p.cx - p.s * 0.05, p.cy + p.s * 0.22, p.s * 1.02, p.s * 0.52, -0.08); p.fill(); // body
    P(p.ctx, [[p.cx - p.s * 1.0, p.cy + p.s * 0.1], [p.cx - p.s * 1.42, p.cy - p.s * 0.42], [p.cx - p.s * 1.28, p.cy + p.s * 0.28], [p.cx - p.s * 1.45, p.cy + p.s * 0.68]]); p.fill(); // tail fluke
    P(p.ctx, [[p.cx + p.s * 0.55, p.cy + p.s * 0.45], [p.cx + p.s * 0.95, p.cy + p.s * 0.95], [p.cx + p.s * 0.25, p.cy + p.s * 0.68]]); p.fill(); // fin
    Q(p.ctx, p.cx + p.s * 0.42, p.cy + p.s * 0.42, p.cx + p.s * 0.85, p.cy + p.s * 0.5, p.cx + p.s * 1.05, p.cy + p.s * 0.22);
    p.line(p.s * 0.07, p.rim); // jaw line
    [0.62, 0.78, 0.94].forEach(function (o) { // teeth
      P(p.ctx, [[p.cx + o * p.s, p.cy + p.s * 0.44], [p.cx + o * p.s + p.s * 0.07, p.cy + p.s * 0.44], [p.cx + o * p.s + p.s * 0.035, p.cy + p.s * 0.6]]);
      p.pale();
    });
    p.eye(p.cx + p.s * 0.62, p.cy - p.s * 0.05, p.s * 0.08);
    [-0.25, 0, 0.25].forEach(function (o) { // spout
      Q(p.ctx, p.cx + p.s * 0.3, p.cy - p.s * 0.32, p.cx + p.s * (0.3 + o * 1.4), p.cy - p.s * 0.85, p.cx + p.s * (0.3 + o * 2.1), p.cy - p.s * 0.55);
      p.line(p.s * 0.06, p.rim);
    });
    p.crown(p.cx + p.s * 0.55, p.cy - p.s * 0.34, p.s * 0.24);
  },
  'tidal-matriarch': function (p) { // crowned mermaid queen with trident
    Q(p.ctx, p.cx - p.s * 0.1, p.cy + p.s * 0.35, p.cx - p.s * 0.75, p.cy + p.s * 0.75, p.cx - p.s * 1.05, p.cy + p.s * 0.45);
    p.line(p.s * 0.34, p.ink); // tail
    P(p.ctx, [[p.cx - p.s * 1.02, p.cy + p.s * 0.45], [p.cx - p.s * 1.38, p.cy + p.s * 0.12], [p.cx - p.s * 1.3, p.cy + p.s * 0.62], [p.cx - p.s * 1.4, p.cy + p.s * 0.92]]); p.accent(); // tail fin
    p.robe(p.cx, p.cy + p.s * 0.02, p.s * 0.42, p.s * 0.66);
    E(p.ctx, p.cx - p.s * 0.44, p.cy - p.s * 0.28, p.s * 0.15, p.s * 0.5, 0.18); p.accent(); // hair
    E(p.ctx, p.cx + p.s * 0.44, p.cy - p.s * 0.28, p.s * 0.15, p.s * 0.5, -0.18); p.accent();
    p.head(p.cx, p.cy - p.s * 0.6, p.s * 0.27);
    p.crown(p.cx, p.cy - p.s * 0.82, p.s * 0.3);
    p.eye(p.cx - p.s * 0.1, p.cy - p.s * 0.6); p.eye(p.cx + p.s * 0.1, p.cy - p.s * 0.6);
    p.staff(p.cx + p.s * 0.66, p.cy - p.s * 0.6, p.cy + p.s * 0.9, false);
    [-0.16, 0, 0.16].forEach(function (o) {
      Q(p.ctx, p.cx + p.s * 0.66, p.cy - p.s * 0.58, p.cx + p.s * (0.66 + o), p.cy - p.s * 0.85, p.cx + p.s * (0.66 + o * 1.4), p.cy - p.s * 1.02);
      p.line(p.s * 0.055, '#ffd94d');
    });
    E(p.ctx, p.cx, p.cy - p.s * 0.05, p.s * 0.13, p.s * 0.13); p.pale(); // pearl brooch
  },
  'thorn-sprout': function (p) { // armed baby sprout
    E(p.ctx, p.cx, p.cy + p.s * 0.42, p.s * 0.44, p.s * 0.48); p.fill(); // bulb body
    Q(p.ctx, p.cx, p.cy - p.s * 0.02, p.cx + p.s * 0.05, p.cy - p.s * 0.35, p.cx, p.cy - p.s * 0.55);
    p.line(p.s * 0.1, p.glow); // stem
    E(p.ctx, p.cx - p.s * 0.34, p.cy - p.s * 0.62, p.s * 0.36, p.s * 0.16, -0.6); p.accent(); // leaves
    E(p.ctx, p.cx + p.s * 0.34, p.cy - p.s * 0.62, p.s * 0.36, p.s * 0.16, 0.6); p.accent();
    E(p.ctx, p.cx, p.cy - p.s * 0.78, p.s * 0.14, p.s * 0.2); p.ctx.fillStyle = '#ff8fb5'; p.ctx.fill(); // bud
    p.eye(p.cx - p.s * 0.16, p.cy + p.s * 0.34, p.s * 0.07); p.eye(p.cx + p.s * 0.16, p.cy + p.s * 0.34, p.s * 0.07);
    [-0.55, 0.55].forEach(function (o) { // thorn arms
      P(p.ctx, [[p.cx + o * p.s, p.cy + p.s * 0.45], [p.cx + o * p.s * 1.55, p.cy + p.s * 0.2], [p.cx + o * p.s, p.cy + p.s * 0.65]]);
      p.pale();
    });
  },
  'briar-wolf': function (p) { // wolf in profile, thorn mane, rose
    p.quadruped(1);
    E(p.ctx, p.cx + p.s * 0.8, p.cy - p.s * 0.3, p.s * 0.33, p.s * 0.26, -0.2); p.fill();
    P(p.ctx, [[p.cx + p.s * 1.0, p.cy - p.s * 0.38], [p.cx + p.s * 1.38, p.cy - p.s * 0.2], [p.cx + p.s * 1.02, p.cy - p.s * 0.1]]); p.fill();
    P(p.ctx, [[p.cx + p.s * 0.58, p.cy - p.s * 0.5], [p.cx + p.s * 0.5, p.cy - p.s * 0.9], [p.cx + p.s * 0.82, p.cy - p.s * 0.54]]); p.fill();
    P(p.ctx, [[p.cx + p.s * 0.86, p.cy - p.s * 0.52], [p.cx + p.s * 0.9, p.cy - p.s * 0.88], [p.cx + p.s * 1.06, p.cy - p.s * 0.5]]); p.fill();
    for (var i = 0; i < 5; i++) { // thorn spikes along the back
      var bx = p.cx + p.s * (0.45 - i * 0.26);
      P(p.ctx, [[bx, p.cy - p.s * 0.28], [bx - p.s * 0.16, p.cy - p.s * 0.68], [bx + p.s * 0.14, p.cy - p.s * 0.3]]);
      p.accent();
    }
    Q(p.ctx, p.cx - p.s * 0.75, p.cy - p.s * 0.05, p.cx - p.s * 1.15, p.cy - p.s * 0.35, p.cx - p.s * 1.25, p.cy - p.s * 0.7);
    p.line(p.s * 0.14, p.ink); // tail up
    E(p.ctx, p.cx + p.s * 0.42, p.cy - p.s * 0.42, p.s * 0.13, p.s * 0.13); p.ctx.fillStyle = '#ff6b9d'; p.ctx.fill(); // rose
    p.eye(p.cx + p.s * 0.86, p.cy - p.s * 0.36);
    P(p.ctx, [[p.cx + p.s * 1.18, p.cy - p.s * 0.24], [p.cx + p.s * 1.26, p.cy - p.s * 0.24], [p.cx + p.s * 1.22, p.cy - p.s * 0.08]]); p.pale(); // fang
  },
  'grove-keeper': function (p) { // antlered keeper with lantern staff
    p.robe(p.cx, p.cy + p.s * 0.14, p.s * 0.52, p.s * 0.86);
    p.head(p.cx, p.cy - p.s * 0.58, p.s * 0.27);
    E(p.ctx, p.cx, p.cy - p.s * 0.28, p.s * 0.26, p.s * 0.34); p.ctx.fillStyle = '#e8e4da'; p.ctx.fill(); // beard
    [-1, 1].forEach(function (d) { // antlers
      Q(p.ctx, p.cx + d * p.s * 0.18, p.cy - p.s * 0.8, p.cx + d * p.s * 0.55, p.cy - p.s * 0.95, p.cx + d * p.s * 0.72, p.cy - p.s * 1.18);
      p.line(p.s * 0.07, p.rim);
      Q(p.ctx, p.cx + d * p.s * 0.42, p.cy - p.s * 0.92, p.cx + d * p.s * 0.5, p.cy - p.s * 1.1, p.cx + d * p.s * 0.42, p.cy - p.s * 1.22);
      p.line(p.s * 0.055, p.rim);
    });
    p.eye(p.cx - p.s * 0.1, p.cy - p.s * 0.62); p.eye(p.cx + p.s * 0.1, p.cy - p.s * 0.62);
    p.staff(p.cx + p.s * 0.64, p.cy - p.s * 0.7, p.cy + p.s * 0.9, false);
    E(p.ctx, p.cx + p.s * 0.64, p.cy - p.s * 0.82, p.s * 0.17, p.s * 0.2); p.accent(); // lantern
    E(p.ctx, p.cx + p.s * 0.64, p.cy - p.s * 0.82, p.s * 0.08, p.s * 0.1); p.pale();
  },
  'venom-dancer': function (p) { // dancer mid-spin, dagger, petal skirt
    p.ctx.beginPath(); // swirling skirt
    p.ctx.moveTo(p.cx - p.s * 0.72, p.cy + p.s * 0.88);
    p.ctx.quadraticCurveTo(p.cx - p.s * 0.5, p.cy + p.s * 0.25, p.cx - p.s * 0.14, p.cy + p.s * 0.05);
    p.ctx.lineTo(p.cx + p.s * 0.14, p.cy + p.s * 0.05);
    p.ctx.quadraticCurveTo(p.cx + p.s * 0.62, p.cy + p.s * 0.35, p.cx + p.s * 0.78, p.cy + p.s * 0.72);
    p.ctx.quadraticCurveTo(p.cx + p.s * 0.3, p.cy + p.s * 0.95, p.cx - p.s * 0.72, p.cy + p.s * 0.88);
    p.ctx.closePath(); p.fill();
    [-0.5, -0.18, 0.18, 0.5].forEach(function (o) {
      E(p.ctx, p.cx + o * p.s, p.cy + p.s * 0.78, p.s * 0.16, p.s * 0.1, o); p.ctx.fillStyle = '#ff8fb5'; p.ctx.fill();
    });
    E(p.ctx, p.cx, p.cy - p.s * 0.22, p.s * 0.24, p.s * 0.34); p.fill(); // torso
    p.head(p.cx, p.cy - p.s * 0.68, p.s * 0.23);
    E(p.ctx, p.cx, p.cy - p.s * 0.92, p.s * 0.14, p.s * 0.14); p.accent(); // bun
    p.eye(p.cx - p.s * 0.09, p.cy - p.s * 0.68); p.eye(p.cx + p.s * 0.09, p.cy - p.s * 0.68);
    Q(p.ctx, p.cx + p.s * 0.18, p.cy - p.s * 0.38, p.cx + p.s * 0.62, p.cy - p.s * 0.62, p.cx + p.s * 0.82, p.cy - p.s * 0.95);
    p.line(p.s * 0.11, p.ink); // raised arm
    p.sword(p.cx + p.s * 0.84, p.cy - p.s * 0.92, 0.7, p.s * 0.55); // dagger
    Q(p.ctx, p.cx - p.s * 0.18, p.cy - p.s * 0.38, p.cx - p.s * 0.66, p.cy - p.s * 0.2, p.cx - p.s * 0.85, p.cy + p.s * 0.12);
    p.line(p.s * 0.11, p.ink);
    E(p.ctx, p.cx - p.s * 0.88, p.cy + p.s * 0.16, p.s * 0.09, p.s * 0.12); p.ctx.fillStyle = '#b6ff5e'; p.ctx.fill(); // venom drop
  },
  'elder-treant': function (p) { // ancient tree giant, branch arms, glowing hollow
    P(p.ctx, [[p.cx - p.s * 0.42, p.cy + p.s * 0.9], [p.cx - p.s * 0.3, p.cy - p.s * 0.35], [p.cx + p.s * 0.3, p.cy - p.s * 0.35], [p.cx + p.s * 0.42, p.cy + p.s * 0.9]]); p.fill(); // trunk
    [-1, 1].forEach(function (d) {
      Q(p.ctx, p.cx + d * p.s * 0.28, p.cy - p.s * 0.15, p.cx + d * p.s * 0.85, p.cy - p.s * 0.35, p.cx + d * p.s * 1.02, p.cy - p.s * 0.72);
      p.line(p.s * 0.2, p.ink); // branch arm
      Q(p.ctx, p.cx + d * p.s * 0.95, p.cy - p.s * 0.6, p.cx + d * p.s * 1.15, p.cy - p.s * 0.85, p.cx + d * p.s * 1.05, p.cy - p.s * 1.0);
      p.line(p.s * 0.09, p.ink);
      Q(p.ctx, p.cx + d * p.s * 0.38, p.cy + p.s * 0.88, p.cx + d * p.s * 0.72, p.cy + p.s * 0.95, p.cx + d * p.s * 0.92, p.cy + p.s * 0.88);
      p.line(p.s * 0.14, p.ink); // roots
    });
    [[-0.45, -0.72, 0.42], [0.45, -0.72, 0.42], [0, -0.95, 0.5]].forEach(function (b) {
      E(p.ctx, p.cx + b[0] * p.s, p.cy + b[1] * p.s, b[2] * p.s, b[2] * p.s * 0.8); p.accent(); // canopy
    });
    E(p.ctx, p.cx, p.cy + p.s * 0.25, p.s * 0.2, p.s * 0.3); p.ctx.fillStyle = '#ffe97a'; p.ctx.fill(); // hollow glow
    p.eye(p.cx - p.s * 0.14, p.cy - p.s * 0.28, p.s * 0.07); p.eye(p.cx + p.s * 0.14, p.cy - p.s * 0.28, p.s * 0.07);
  },
  'stag-of-the-hollow': function (p) { // great stag, branching antlers, lantern heart
    p.quadruped(1);
    Q(p.ctx, p.cx + p.s * 0.62, p.cy - p.s * 0.05, p.cx + p.s * 0.88, p.cy - p.s * 0.45, p.cx + p.s * 0.95, p.cy - p.s * 0.62);
    p.line(p.s * 0.26, p.ink); // neck
    E(p.ctx, p.cx + p.s * 1.02, p.cy - p.s * 0.68, p.s * 0.3, p.s * 0.2, -0.35); p.fill(); // head
    P(p.ctx, [[p.cx + p.s * 1.24, p.cy - p.s * 0.74], [p.cx + p.s * 1.48, p.cy - p.s * 0.58], [p.cx + p.s * 1.2, p.cy - p.s * 0.52]]); p.fill();
    [-0.06, 0.16].forEach(function (o) { // antlers
      var bx = p.cx + p.s * (0.88 + o), by = p.cy - p.s * 0.82;
      Q(p.ctx, bx, by, bx - p.s * 0.12, by - p.s * 0.42, bx - p.s * 0.3, by - p.s * 0.62); p.line(p.s * 0.07, p.rim);
      Q(p.ctx, bx - p.s * 0.08, by - p.s * 0.28, bx + p.s * 0.12, by - p.s * 0.45, bx + p.s * 0.1, by - p.s * 0.66); p.line(p.s * 0.055, p.rim);
      Q(p.ctx, bx - p.s * 0.2, by - p.s * 0.5, bx - p.s * 0.42, by - p.s * 0.6, bx - p.s * 0.5, by - p.s * 0.82); p.line(p.s * 0.05, p.rim);
    });
    E(p.ctx, p.cx + p.s * 0.1, p.cy + p.s * 0.14, p.s * 0.17, p.s * 0.17); p.ctx.fillStyle = '#ffe97a'; p.ctx.fill(); // lantern heart
    p.eye(p.cx + p.s * 1.06, p.cy - p.s * 0.72);
    Q(p.ctx, p.cx - p.s * 0.75, p.cy, p.cx - p.s * 1.05, p.cy + p.s * 0.2, p.cx - p.s * 1.0, p.cy + p.s * 0.5);
    p.line(p.s * 0.12, p.ink); // tail
  },
  'rose-queen': function (p) { // gowned queen, rose crown, thorn sceptre
    p.ctx.beginPath(); // gown
    p.ctx.moveTo(p.cx - p.s * 0.78, p.cy + p.s * 0.92);
    p.ctx.quadraticCurveTo(p.cx - p.s * 0.42, p.cy + p.s * 0.1, p.cx - p.s * 0.2, p.cy - p.s * 0.28);
    p.ctx.lineTo(p.cx + p.s * 0.2, p.cy - p.s * 0.28);
    p.ctx.quadraticCurveTo(p.cx + p.s * 0.42, p.cy + p.s * 0.1, p.cx + p.s * 0.78, p.cy + p.s * 0.92);
    p.ctx.closePath(); p.fill();
    [[-0.4, 0.62], [0, 0.78], [0.42, 0.6], [-0.18, 0.35], [0.22, 0.32]].forEach(function (r) {
      E(p.ctx, p.cx + r[0] * p.s, p.cy + r[1] * p.s, p.s * 0.13, p.s * 0.13); p.ctx.fillStyle = '#ff6b9d'; p.ctx.fill();
      E(p.ctx, p.cx + r[0] * p.s, p.cy + r[1] * p.s, p.s * 0.06, p.s * 0.06); p.ctx.fillStyle = '#c22a5c'; p.ctx.fill();
    });
    E(p.ctx, p.cx - p.s * 0.4, p.cy - p.s * 0.42, p.s * 0.16, p.s * 0.48, 0.15); p.ctx.fillStyle = '#7a1f3d'; p.ctx.fill(); // hair
    E(p.ctx, p.cx + p.s * 0.4, p.cy - p.s * 0.42, p.s * 0.16, p.s * 0.48, -0.15); p.ctx.fillStyle = '#7a1f3d'; p.ctx.fill();
    p.head(p.cx, p.cy - p.s * 0.58, p.s * 0.26);
    p.crown(p.cx, p.cy - p.s * 0.8, p.s * 0.32);
    p.eye(p.cx - p.s * 0.1, p.cy - p.s * 0.58); p.eye(p.cx + p.s * 0.1, p.cy - p.s * 0.58);
    p.staff(p.cx + p.s * 0.66, p.cy - p.s * 0.55, p.cy + p.s * 0.9, false);
    E(p.ctx, p.cx + p.s * 0.66, p.cy - p.s * 0.72, p.s * 0.19, p.s * 0.19); p.ctx.fillStyle = '#ff6b9d'; p.ctx.fill(); // rose sceptre
    E(p.ctx, p.cx + p.s * 0.66, p.cy - p.s * 0.72, p.s * 0.09, p.s * 0.09); p.ctx.fillStyle = '#ffe3ee'; p.ctx.fill();
  },
  'star-acolyte': function (p) { // hooded acolyte, star pendant, candle
    p.robe(p.cx, p.cy + p.s * 0.12, p.s * 0.48, p.s * 0.85);
    p.head(p.cx, p.cy - p.s * 0.56, p.s * 0.27);
    p.ctx.beginPath(); p.ctx.arc(p.cx, p.cy - p.s * 0.58, p.s * 0.38, Math.PI * 0.92, Math.PI * 2.08); p.line(p.s * 0.15, p.glow); // hood
    p.eye(p.cx - p.s * 0.1, p.cy - p.s * 0.56); p.eye(p.cx + p.s * 0.1, p.cy - p.s * 0.56);
    GT.starPath(p.ctx, p.cx, p.cy + p.s * 0.22, p.s * 0.24); p.accent(); // pendant
    p.ctx.fillStyle = p.rim; p.ctx.fillRect(p.cx + p.s * 0.52, p.cy + p.s * 0.28, p.s * 0.13, p.s * 0.42); // candle
    p.flame(p.cx + p.s * 0.585, p.cy + p.s * 0.3, p.s * 0.1, p.s * 0.34); p.accent();
  },
  'dawn-lancer': function (p) { // lancer with great pennant lance + shield
    p.robe(p.cx - p.s * 0.1, p.cy + p.s * 0.14, p.s * 0.46, p.s * 0.82);
    p.head(p.cx - p.s * 0.1, p.cy - p.s * 0.56, p.s * 0.27);
    P(p.ctx, [[p.cx - p.s * 0.38, p.cy - p.s * 0.72], [p.cx - p.s * 0.1, p.cy - p.s * 1.02], [p.cx + p.s * 0.18, p.cy - p.s * 0.72]]); p.accent(); // helm crest
    p.eye(p.cx - p.s * 0.2, p.cy - p.s * 0.56); p.eye(p.cx, p.cy - p.s * 0.56);
    p.shieldShape(p.cx - p.s * 0.58, p.cy + p.s * 0.3, p.s * 0.34, p.s * 0.46);
    GT.starPath(p.ctx, p.cx - p.s * 0.58, p.cy + p.s * 0.24, p.s * 0.17); p.accent();
    Q(p.ctx, p.cx + p.s * 0.28, p.cy + p.s * 0.85, p.cx + p.s * 0.62, p.cy - p.s * 0.2, p.cx + p.s * 0.88, p.cy - p.s * 0.95);
    p.line(p.s * 0.08, p.rim); // lance shaft
    P(p.ctx, [[p.cx + p.s * 0.8, p.cy - p.s * 0.88], [p.cx + p.s * 1.08, p.cy - p.s * 1.18], [p.cx + p.s * 0.98, p.cy - p.s * 0.8]]); p.pale(); // spearhead
    P(p.ctx, [[p.cx + p.s * 0.78, p.cy - p.s * 0.82], [p.cx + p.s * 0.34, p.cy - p.s * 0.66], [p.cx + p.s * 0.72, p.cy - p.s * 0.5]]); p.accent(); // pennant
  },
  'gilded-sentinel': function (p) { // towering armoured sentinel, halo, tower shield
    p.ctx.beginPath(); p.ctx.ellipse(p.cx, p.cy - p.s * 0.88, p.s * 0.4, p.s * 0.14, 0, 0, Math.PI * 2);
    p.line(p.s * 0.08, '#ffe97a'); // halo
    P(p.ctx, [[p.cx - p.s * 0.5, p.cy + p.s * 0.9], [p.cx - p.s * 0.58, p.cy - p.s * 0.4], [p.cx + p.s * 0.58, p.cy - p.s * 0.4], [p.cx + p.s * 0.5, p.cy + p.s * 0.9]]); p.fill(); // armour
    p.head(p.cx, p.cy - p.s * 0.58, p.s * 0.26);
    p.ctx.fillStyle = p.glow; p.ctx.fillRect(p.cx - p.s * 0.18, p.cy - p.s * 0.62, p.s * 0.36, p.s * 0.08); // visor glow
    p.shieldShape(p.cx, p.cy + p.s * 0.38, p.s * 0.46, p.s * 0.52); // tower shield front
    GT.starPath(p.ctx, p.cx, p.cy + p.s * 0.3, p.s * 0.26); p.accent();
    E(p.ctx, p.cx - p.s * 0.72, p.cy - p.s * 0.32, p.s * 0.24, p.s * 0.24); p.fill(); // pauldrons
    E(p.ctx, p.cx + p.s * 0.72, p.cy - p.s * 0.32, p.s * 0.24, p.s * 0.24); p.fill();
    p.sword(p.cx + p.s * 0.78, p.cy + p.s * 0.1, 0.25, p.s * 0.8);
  },
  'seraph': function (p) { // six-winged seraph, halo, radiant robe
    p.wing(p.cx - p.s * 0.14, p.cy - p.s * 0.28, -1, 1.05, '#f5eeda');
    p.wing(p.cx + p.s * 0.14, p.cy - p.s * 0.28, 1, 1.05, '#f5eeda');
    p.wing(p.cx - p.s * 0.12, p.cy + p.s * 0.22, -1, 0.78, '#e8d9a8');
    p.wing(p.cx + p.s * 0.12, p.cy + p.s * 0.22, 1, 0.78, '#e8d9a8');
    p.robe(p.cx, p.cy + p.s * 0.16, p.s * 0.42, p.s * 0.82);
    p.head(p.cx, p.cy - p.s * 0.56, p.s * 0.25);
    p.ctx.beginPath(); p.ctx.ellipse(p.cx, p.cy - p.s * 0.92, p.s * 0.36, p.s * 0.13, 0, 0, Math.PI * 2);
    p.line(p.s * 0.09, '#ffe97a');
    p.eye(p.cx - p.s * 0.09, p.cy - p.s * 0.56); p.eye(p.cx + p.s * 0.09, p.cy - p.s * 0.56);
    GT.starPath(p.ctx, p.cx, p.cy + p.s * 0.05, p.s * 0.2); p.accent();
    Q(p.ctx, p.cx - p.s * 0.3, p.cy + p.s * 0.55, p.cx, p.cy + p.s * 0.8, p.cx + p.s * 0.3, p.cy + p.s * 0.55);
    p.line(p.s * 0.08, p.glow);
  },
  'comet-rider': function (p) { // rider surfing a comet, trailing tail
    [-0.5, -0.15, 0.2].forEach(function (o) {
      Q(p.ctx, p.cx - p.s * 0.25, p.cy + p.s * 0.55, p.cx - p.s * 0.95, p.cy + p.s * (0.75 + o * 0.5), p.cx - p.s * 1.35, p.cy + p.s * (0.95 + o * 0.7));
      p.line(p.s * 0.09, o === -0.15 ? '#ffe97a' : p.glow);
    });
    E(p.ctx, p.cx + p.s * 0.05, p.cy + p.s * 0.52, p.s * 0.52, p.s * 0.34, -0.25); p.accent(); // comet head
    E(p.ctx, p.cx + p.s * 0.18, p.cy + p.s * 0.44, p.s * 0.3, p.s * 0.2, -0.25); p.pale();
    p.robe(p.cx + p.s * 0.05, p.cy - p.s * 0.18, p.s * 0.38, p.s * 0.62);
    p.head(p.cx + p.s * 0.05, p.cy - p.s * 0.72, p.s * 0.23);
    Q(p.ctx, p.cx - p.s * 0.12, p.cy - p.s * 0.85, p.cx - p.s * 0.75, p.cy - p.s * 0.95, p.cx - p.s * 1.05, p.cy - p.s * 0.62);
    p.line(p.s * 0.13, p.glow); // streaming scarf
    p.eye(p.cx - p.s * 0.03, p.cy - p.s * 0.72); p.eye(p.cx + p.s * 0.14, p.cy - p.s * 0.72);
    p.sword(p.cx + p.s * 0.52, p.cy - p.s * 0.35, 0.9, p.s * 0.7);
  },
  'oracle-of-eclipses': function (p) { // veiled oracle, eclipse disc behind head
    E(p.ctx, p.cx, p.cy - p.s * 0.55, p.s * 0.52, p.s * 0.52); p.accent(); // corona
    E(p.ctx, p.cx, p.cy - p.s * 0.55, p.s * 0.4, p.s * 0.4); p.fill();     // eclipsed disc
    p.robe(p.cx, p.cy + p.s * 0.2, p.s * 0.5, p.s * 0.8);
    p.head(p.cx, p.cy - p.s * 0.52, p.s * 0.24);
    p.eye(p.cx - p.s * 0.09, p.cy - p.s * 0.52); p.eye(p.cx + p.s * 0.09, p.cy - p.s * 0.52);
    E(p.ctx, p.cx - p.s * 0.55, p.cy + p.s * 0.35, p.s * 0.2, p.s * 0.2); p.pale(); // moon orb
    E(p.ctx, p.cx - p.s * 0.47, p.cy + p.s * 0.3, p.s * 0.17, p.s * 0.17); p.fill();
    GT.starPath(p.ctx, p.cx + p.s * 0.55, p.cy + p.s * 0.32, p.s * 0.22); p.accent();
    Q(p.ctx, p.cx - p.s * 0.4, p.cy + p.s * 0.62, p.cx, p.cy + p.s * 0.8, p.cx + p.s * 0.4, p.cy + p.s * 0.62);
    p.line(p.s * 0.08, p.glow);
  },
  'court-spy': function (p) { // cloaked spy, mask, dagger
    p.robe(p.cx, p.cy + p.s * 0.12, p.s * 0.5, p.s * 0.86);
    p.head(p.cx, p.cy - p.s * 0.56, p.s * 0.27);
    p.ctx.beginPath(); p.ctx.arc(p.cx, p.cy - p.s * 0.58, p.s * 0.4, Math.PI * 0.9, Math.PI * 2.1); p.line(p.s * 0.17, p.ink); // hood
    p.ctx.fillStyle = p.rim; p.ctx.fillRect(p.cx - p.s * 0.24, p.cy - p.s * 0.66, p.s * 0.48, p.s * 0.17); // mask
    p.ctx.fillStyle = p.ink;
    E(p.ctx, p.cx - p.s * 0.12, p.cy - p.s * 0.575, p.s * 0.05, p.s * 0.05); p.ctx.fill();
    E(p.ctx, p.cx + p.s * 0.12, p.cy - p.s * 0.575, p.s * 0.05, p.s * 0.05); p.ctx.fill();
    p.sword(p.cx + p.s * 0.58, p.cy + p.s * 0.25, 2.25, p.s * 0.62); // dagger down-back
    E(p.ctx, p.cx - p.s * 0.5, p.cy + p.s * 0.45, p.s * 0.16, p.s * 0.2); p.accent(); // coin purse
    GT.text(p.ctx, '♛', p.cx, p.cy + p.s * 0.28, p.s * 0.5, p.glow);
  },
  'gilded-duelist': function (p) { // fencer: plumed hat, rapier en garde
    p.robe(p.cx - p.s * 0.12, p.cy + p.s * 0.16, p.s * 0.44, p.s * 0.8);
    p.head(p.cx - p.s * 0.12, p.cy - p.s * 0.54, p.s * 0.26);
    E(p.ctx, p.cx - p.s * 0.12, p.cy - p.s * 0.78, p.s * 0.44, p.s * 0.11); p.fill(); // hat brim
    P(p.ctx, [[p.cx - p.s * 0.36, p.cy - p.s * 0.78], [p.cx - p.s * 0.3, p.cy - p.s * 1.02], [p.cx + p.s * 0.06, p.cy - p.s * 1.02], [p.cx + p.s * 0.12, p.cy - p.s * 0.78]]); p.fill();
    Q(p.ctx, p.cx + p.s * 0.02, p.cy - p.s * 1.0, p.cx + p.s * 0.42, p.cy - p.s * 1.18, p.cx + p.s * 0.62, p.cy - p.s * 0.92);
    p.line(p.s * 0.09, '#ff6b9d'); // plume
    p.eye(p.cx - p.s * 0.21, p.cy - p.s * 0.54); p.eye(p.cx - p.s * 0.03, p.cy - p.s * 0.54);
    Q(p.ctx, p.cx + p.s * 0.2, p.cy - p.s * 0.25, p.cx + p.s * 1.25, p.cy - p.s * 0.42, p.cx + p.s * 1.42, p.cy - p.s * 0.44);
    p.line(p.s * 0.055, p.rim); // rapier
    E(p.ctx, p.cx + p.s * 0.34, p.cy - p.s * 0.28, p.s * 0.13, p.s * 0.13); p.accent(); // guard cup
    Q(p.ctx, p.cx - p.s * 0.45, p.cy - p.s * 0.2, p.cx - p.s * 0.85, p.cy - p.s * 0.45, p.cx - p.s * 0.95, p.cy - p.s * 0.75);
    p.line(p.s * 0.1, p.ink); // back arm raised
  },
  'sunken-jester': function (p) { // jester: three-point hat, bells, marotte
    p.robe(p.cx, p.cy + p.s * 0.16, p.s * 0.5, p.s * 0.82);
    p.head(p.cx, p.cy - p.s * 0.52, p.s * 0.27);
    [-1, 0, 1].forEach(function (d) {
      Q(p.ctx, p.cx + d * p.s * 0.24, p.cy - p.s * 0.72, p.cx + d * p.s * 0.62, p.cy - p.s * 1.12, p.cx + d * p.s * 0.78, p.cy - p.s * 0.68);
      p.line(p.s * 0.17, d === 0 ? '#ff6b9d' : '#7b2d8b');
      E(p.ctx, p.cx + d * p.s * 0.78, p.cy - p.s * 0.64, p.s * 0.1, p.s * 0.1); p.ctx.fillStyle = '#ffd94d'; p.ctx.fill();
    });
    p.eye(p.cx - p.s * 0.1, p.cy - p.s * 0.54); p.eye(p.cx + p.s * 0.1, p.cy - p.s * 0.54);
    Q(p.ctx, p.cx - p.s * 0.15, p.cy - p.s * 0.36, p.cx, p.cy - p.s * 0.2, p.cx + p.s * 0.15, p.cy - p.s * 0.36);
    p.line(p.s * 0.06, p.rim); // grin
    p.staff(p.cx + p.s * 0.62, p.cy - p.s * 0.35, p.cy + p.s * 0.85, false);
    p.head(p.cx + p.s * 0.62, p.cy - p.s * 0.52, p.s * 0.17); // marotte head
    E(p.ctx, p.cx - p.s * 0.35, p.cy + p.s * 0.3, p.s * 0.11, p.s * 0.11); p.ctx.fillStyle = '#ffd94d'; p.ctx.fill();
    E(p.ctx, p.cx + p.s * 0.3, p.cy + p.s * 0.55, p.s * 0.11, p.s * 0.11); p.ctx.fillStyle = '#ff6b9d'; p.ctx.fill();
  },
  'throne-guard': function (p) { // halberd guard, tower shield, horned helm
    p.robe(p.cx - p.s * 0.08, p.cy + p.s * 0.16, p.s * 0.48, p.s * 0.82);
    p.head(p.cx - p.s * 0.08, p.cy - p.s * 0.56, p.s * 0.27);
    [-1, 1].forEach(function (d) {
      Q(p.ctx, p.cx - p.s * 0.08 + d * p.s * 0.24, p.cy - p.s * 0.72, p.cx - p.s * 0.08 + d * p.s * 0.58, p.cy - p.s * 0.85, p.cx - p.s * 0.08 + d * p.s * 0.66, p.cy - p.s * 1.08);
      p.line(p.s * 0.1, p.rim); // helm horns
    });
    p.ctx.fillStyle = p.glow; p.ctx.fillRect(p.cx - p.s * 0.26, p.cy - p.s * 0.6, p.s * 0.36, p.s * 0.08);
    p.shieldShape(p.cx - p.s * 0.62, p.cy + p.s * 0.32, p.s * 0.36, p.s * 0.52);
    GT.text(p.ctx, '♛', p.cx - p.s * 0.62, p.cy + p.s * 0.28, p.s * 0.55, p.glow);
    p.staff(p.cx + p.s * 0.58, p.cy - p.s * 0.62, p.cy + p.s * 0.9, false);
    P(p.ctx, [[p.cx + p.s * 0.58, p.cy - p.s * 0.62], [p.cx + p.s * 0.98, p.cy - p.s * 0.82], [p.cx + p.s * 0.92, p.cy - p.s * 0.32], [p.cx + p.s * 0.58, p.cy - p.s * 0.38]]); p.pale(); // halberd blade
    P(p.ctx, [[p.cx + p.s * 0.5, p.cy - p.s * 0.66], [p.cx + p.s * 0.58, p.cy - p.s * 1.02], [p.cx + p.s * 0.66, p.cy - p.s * 0.66]]); p.pale();
  },
  'usurper': function (p) { // crowned tyrant, cape, greatsword point-down
    p.ctx.beginPath(); // cape
    p.ctx.moveTo(p.cx - p.s * 0.85, p.cy + p.s * 0.92);
    p.ctx.quadraticCurveTo(p.cx - p.s * 0.7, p.cy - p.s * 0.3, p.cx - p.s * 0.3, p.cy - p.s * 0.45);
    p.ctx.lineTo(p.cx + p.s * 0.3, p.cy - p.s * 0.45);
    p.ctx.quadraticCurveTo(p.cx + p.s * 0.7, p.cy - p.s * 0.3, p.cx + p.s * 0.85, p.cy + p.s * 0.92);
    p.ctx.closePath();
    p.ctx.fillStyle = '#5c1717'; p.ctx.fill(); p.ctx.lineWidth = 2; p.ctx.strokeStyle = p.rim; p.ctx.stroke();
    p.robe(p.cx, p.cy + p.s * 0.14, p.s * 0.46, p.s * 0.84);
    p.head(p.cx, p.cy - p.s * 0.56, p.s * 0.27);
    p.crown(p.cx, p.cy - p.s * 0.78, p.s * 0.36);
    p.eye(p.cx - p.s * 0.1, p.cy - p.s * 0.56, p.s * 0.07); p.eye(p.cx + p.s * 0.1, p.cy - p.s * 0.56, p.s * 0.07);
    p.sword(p.cx, p.cy + p.s * 0.12, Math.PI, p.s * 0.85); // greatsword planted
    E(p.ctx, p.cx, p.cy - p.s * 0.08, p.s * 0.14, p.s * 0.14); p.ctx.fillStyle = '#d92b2b'; p.ctx.fill(); // ruby
  },
};

// ---- spell / relic motifs ---------------------------------------------------
var SCENES = {
  'spark-bolt': function (p) {
    P(p.ctx, [[p.cx + p.s * 0.18, p.cy - p.s * 1.0], [p.cx - p.s * 0.42, p.cy + p.s * 0.12], [p.cx - p.s * 0.02, p.cy + p.s * 0.12],
              [p.cx - p.s * 0.22, p.cy + p.s * 1.0], [p.cx + p.s * 0.48, p.cy - p.s * 0.18], [p.cx + p.s * 0.05, p.cy - p.s * 0.18]]);
    p.accent(); p.ctx.lineWidth = 2; p.ctx.strokeStyle = p.rim; p.ctx.stroke();
  },
  'firestorm': function (p) { // fire tornado over waves
    [-0.55, 0, 0.55].forEach(function (o, i) {
      p.flame(p.cx + o * p.s, p.cy + p.s * 0.75, p.s * (0.42 - i * 0.05), p.s * (1.5 - Math.abs(o)));
      p.ctx.fillStyle = i === 1 ? '#ffb02e' : '#ff7a3c'; p.ctx.fill();
    });
    Q(p.ctx, p.cx - p.s * 0.95, p.cy + p.s * 0.82, p.cx, p.cy + p.s * 0.58, p.cx + p.s * 0.95, p.cy + p.s * 0.82);
    p.line(p.s * 0.1, '#38b6e8');
  },
  'kindle': function (p) { // bellows fanning a heart-flame
    p.flame(p.cx - p.s * 0.25, p.cy + p.s * 0.72, p.s * 0.48, p.s * 1.35);
    p.ctx.fillStyle = '#ff7a3c'; p.ctx.fill(); p.ctx.lineWidth = 2; p.ctx.strokeStyle = p.rim; p.ctx.stroke();
    p.flame(p.cx - p.s * 0.25, p.cy + p.s * 0.66, p.s * 0.26, p.s * 0.85);
    p.ctx.fillStyle = '#ffd94d'; p.ctx.fill();
    P(p.ctx, [[p.cx + p.s * 0.35, p.cy + p.s * 0.55], [p.cx + p.s * 1.0, p.cy + p.s * 0.15], [p.cx + p.s * 1.05, p.cy + p.s * 0.75], [p.cx + p.s * 0.4, p.cy + p.s * 0.8]]);
    p.fill(); // bellows
    [-0.2, 0.05, 0.3].forEach(function (o) {
      Q(p.ctx, p.cx + p.s * 0.3, p.cy + p.s * (0.55 + o), p.cx + p.s * 0.05, p.cy + p.s * (0.45 + o), p.cx - p.s * 0.2, p.cy + p.s * (0.5 + o));
      p.line(p.s * 0.05, p.rim);
    });
  },
  'frost-lance': function (p) { // great ice spear, snowflakes
    p.ctx.save(); p.ctx.translate(p.cx, p.cy); p.ctx.rotate(0.65);
    P(p.ctx, [[-p.s * 0.16, p.s * 0.25], [0, -p.s * 1.05], [p.s * 0.16, p.s * 0.25], [p.s * 0.06, p.s * 0.45], [-p.s * 0.06, p.s * 0.45]]);
    p.ctx.fillStyle = '#bfe9ff'; p.ctx.fill(); p.ctx.lineWidth = 2; p.ctx.strokeStyle = '#ffffff'; p.ctx.stroke();
    p.ctx.fillStyle = '#38b6e8'; p.ctx.fillRect(-p.s * 0.05, p.s * 0.45, p.s * 0.1, p.s * 0.55);
    p.ctx.restore();
    [[-0.75, -0.6], [0.8, -0.35], [-0.7, 0.55], [0.72, 0.7]].forEach(function (f) {
      GT.text(p.ctx, '❄', p.cx + f[0] * p.s, p.cy + f[1] * p.s, p.s * 0.42, '#eaf9ff');
    });
  },
  'undertow': function (p) { // whirlpool spiral dragging a crown down
    for (var i = 0; i < 4; i++) {
      p.ctx.beginPath();
      p.ctx.arc(p.cx, p.cy + p.s * 0.15, p.s * (0.95 - i * 0.22), Math.PI * (0.15 + i * 0.45), Math.PI * (1.55 + i * 0.45));
      p.line(p.s * 0.11, i % 2 ? p.rim : p.glow);
    }
    p.ctx.save(); p.ctx.translate(p.cx + p.s * 0.1, p.cy - p.s * 0.62); p.ctx.rotate(0.5);
    p.crown(0, 0, p.s * 0.34); p.ctx.restore();
  },
  'deep-insight': function (p) { // great eye over an open tome
    E(p.ctx, p.cx, p.cy - p.s * 0.42, p.s * 0.78, p.s * 0.42); p.pale();
    E(p.ctx, p.cx, p.cy - p.s * 0.42, p.s * 0.34, p.s * 0.34); p.accent();
    E(p.ctx, p.cx, p.cy - p.s * 0.42, p.s * 0.16, p.s * 0.16); p.fill();
    P(p.ctx, [[p.cx - p.s * 0.85, p.cy + p.s * 0.85], [p.cx - p.s * 0.85, p.cy + p.s * 0.3], [p.cx, p.cy + p.s * 0.48],
              [p.cx + p.s * 0.85, p.cy + p.s * 0.3], [p.cx + p.s * 0.85, p.cy + p.s * 0.85], [p.cx, p.cy + p.s * 0.68]]);
    p.fill(); // tome
    Q(p.ctx, p.cx, p.cy + p.s * 0.48, p.cx, p.cy + p.s * 0.6, p.cx, p.cy + p.s * 0.68); p.line(p.s * 0.05, p.rim);
  },
  'moonpool-mirror': function (p) { // ornate mirror reflecting the moon
    E(p.ctx, p.cx, p.cy - p.s * 0.12, p.s * 0.62, p.s * 0.82); p.fill();
    E(p.ctx, p.cx, p.cy - p.s * 0.12, p.s * 0.5, p.s * 0.7);
    p.ctx.fillStyle = '#0d3d63'; p.ctx.fill(); p.ctx.lineWidth = 2.5; p.ctx.strokeStyle = '#ffd94d'; p.ctx.stroke();
    E(p.ctx, p.cx + p.s * 0.12, p.cy - p.s * 0.42, p.s * 0.24, p.s * 0.24); p.pale(); // moon
    E(p.ctx, p.cx + p.s * 0.24, p.cy - p.s * 0.5, p.s * 0.2, p.s * 0.2);
    p.ctx.fillStyle = '#0d3d63'; p.ctx.fill();
    Q(p.ctx, p.cx - p.s * 0.38, p.cy + p.s * 0.32, p.cx, p.cy + p.s * 0.14, p.cx + p.s * 0.38, p.cy + p.s * 0.32);
    p.line(p.s * 0.07, p.glow);
    p.ctx.fillStyle = '#d4af37'; p.ctx.fillRect(p.cx - p.s * 0.07, p.cy + p.s * 0.68, p.s * 0.14, p.s * 0.34); // handle
    GT.starPath(p.ctx, p.cx, p.cy - p.s * 1.02, p.s * 0.16); p.accent();
  },
  'thorn-volley': function (p) { // fan of thorn arrows
    [-0.65, -0.33, 0, 0.33, 0.65].forEach(function (a) {
      p.ctx.save(); p.ctx.translate(p.cx, p.cy + p.s * 0.85); p.ctx.rotate(a);
      Q(p.ctx, 0, 0, p.s * 0.04, -p.s * 0.8, 0, -p.s * 1.55); p.line(p.s * 0.07, p.rim);
      P(p.ctx, [[-p.s * 0.13, -p.s * 1.42], [0, -p.s * 1.78], [p.s * 0.13, -p.s * 1.42]]); p.accent();
      E(p.ctx, -p.s * 0.14, -p.s * 0.22, p.s * 0.16, p.s * 0.07, -0.7); p.accent(); // leaf fletching
      E(p.ctx, p.s * 0.14, -p.s * 0.22, p.s * 0.16, p.s * 0.07, 0.7); p.accent();
      p.ctx.restore();
    });
  },
  'wild-growth': function (p) { // sapling bursting from cracked stone
    P(p.ctx, [[p.cx - p.s * 0.85, p.cy + p.s * 0.9], [p.cx - p.s * 0.6, p.cy + p.s * 0.45], [p.cx + p.s * 0.55, p.cy + p.s * 0.45], [p.cx + p.s * 0.85, p.cy + p.s * 0.9]]);
    p.fill(); // stone
    Q(p.ctx, p.cx, p.cy + p.s * 0.5, p.cx - p.s * 0.06, p.cy - p.s * 0.1, p.cx, p.cy - p.s * 0.55);
    p.line(p.s * 0.16, '#7a4a21'); // trunk
    [[-0.42, -0.62, 0.4], [0.42, -0.62, 0.4], [0, -0.88, 0.46]].forEach(function (b) {
      E(p.ctx, p.cx + b[0] * p.s, p.cy + b[1] * p.s, b[2] * p.s, b[2] * p.s * 0.82); p.accent();
    });
    E(p.ctx, p.cx - p.s * 0.2, p.cy - p.s * 0.72, p.s * 0.1, p.s * 0.1); p.ctx.fillStyle = '#ff8fb5'; p.ctx.fill();
    E(p.ctx, p.cx + p.s * 0.3, p.cy - p.s * 0.5, p.s * 0.1, p.s * 0.1); p.ctx.fillStyle = '#ff8fb5'; p.ctx.fill();
  },
  'regrowth': function (p) { // heart-flower with healing cross of light
    [-0.45, 0.45].forEach(function (o) {
      E(p.ctx, p.cx + o * p.s, p.cy + p.s * 0.55, p.s * 0.42, p.s * 0.17, o); p.accent(); // leaves
    });
    Q(p.ctx, p.cx, p.cy + p.s * 0.85, p.cx, p.cy + p.s * 0.4, p.cx, p.cy + p.s * 0.05);
    p.line(p.s * 0.12, p.glow);
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3;
      E(p.ctx, p.cx + Math.cos(a) * p.s * 0.42, p.cy - p.s * 0.38 + Math.sin(a) * p.s * 0.42, p.s * 0.3, p.s * 0.19, a);
      p.ctx.fillStyle = '#ff8fb5'; p.ctx.fill();
    }
    E(p.ctx, p.cx, p.cy - p.s * 0.38, p.s * 0.3, p.s * 0.3); p.ctx.fillStyle = '#ffd94d'; p.ctx.fill();
    p.ctx.fillStyle = '#ffffff';
    p.ctx.fillRect(p.cx - p.s * 0.07, p.cy - p.s * 0.58, p.s * 0.14, p.s * 0.4);
    p.ctx.fillRect(p.cx - p.s * 0.2, p.cy - p.s * 0.45, p.s * 0.4, p.s * 0.14);
  },
  'starlight-mend': function (p) { // crescent moon pouring light into a chalice
    E(p.ctx, p.cx - p.s * 0.28, p.cy - p.s * 0.55, p.s * 0.42, p.s * 0.42); p.accent();
    E(p.ctx, p.cx - p.s * 0.05, p.cy - p.s * 0.68, p.s * 0.38, p.s * 0.38);
    p.ctx.fillStyle = 'rgba(10,30,50,0.92)'; p.ctx.fill();
    [-0.3, 0, 0.3].forEach(function (o) {
      Q(p.ctx, p.cx + o * p.s * 0.6, p.cy - p.s * 0.25, p.cx + o * p.s, p.cy + p.s * 0.05, p.cx + o * p.s * 0.8, p.cy + p.s * 0.3);
      p.line(p.s * 0.06, '#ffe97a');
    });
    P(p.ctx, [[p.cx - p.s * 0.5, p.cy + p.s * 0.32], [p.cx + p.s * 0.5, p.cy + p.s * 0.32], [p.cx + p.s * 0.32, p.cy + p.s * 0.72], [p.cx - p.s * 0.32, p.cy + p.s * 0.72]]);
    p.fill(); // chalice
    p.ctx.fillStyle = '#d4af37'; p.ctx.fillRect(p.cx - p.s * 0.06, p.cy + p.s * 0.72, p.s * 0.12, p.s * 0.2);
    p.ctx.fillRect(p.cx - p.s * 0.3, p.cy + p.s * 0.9, p.s * 0.6, p.s * 0.08);
    GT.starPath(p.ctx, p.cx + p.s * 0.62, p.cy - p.s * 0.72, p.s * 0.2); p.accent();
  },
  'nova': function (p) { // indoor starburst with orbit ring
    GT.starPath(p.ctx, p.cx, p.cy, p.s * 0.95); p.accent();
    GT.starPath(p.ctx, p.cx, p.cy, p.s * 0.62); p.ctx.fillStyle = '#ffe97a'; p.ctx.fill();
    E(p.ctx, p.cx, p.cy, p.s * 0.26, p.s * 0.26); p.pale();
    p.ctx.beginPath(); p.ctx.ellipse(p.cx, p.cy, p.s * 1.05, p.s * 0.34, -0.35, 0, Math.PI * 2);
    p.line(p.s * 0.06, p.rim);
  },
  'blessing': function (p) { // radiant crown descending on rays
    [-0.7, -0.35, 0, 0.35, 0.7].forEach(function (o) {
      Q(p.ctx, p.cx + o * p.s * 0.5, p.cy - p.s * 0.05, p.cx + o * p.s * 0.9, p.cy + p.s * 0.45, p.cx + o * p.s * 1.15, p.cy + p.s * 0.9);
      p.line(p.s * 0.07, '#ffe97a');
    });
    p.crown(p.cx, p.cy - p.s * 0.18, p.s * 0.62);
    GT.starPath(p.ctx, p.cx, p.cy - p.s * 0.85, p.s * 0.24); p.accent();
  },
  'fallen-star': function (p) { // falling star, crater, shockwave
    [-0.35, 0, 0.35].forEach(function (o) {
      Q(p.ctx, p.cx + p.s * 0.55 + o * p.s * 0.4, p.cy - p.s * 0.95, p.cx + p.s * 0.1 + o * p.s * 0.5, p.cy - p.s * 0.45, p.cx - p.s * 0.25 + o * p.s * 0.4, p.cy + p.s * 0.1);
      p.line(p.s * 0.08, o === 0 ? '#ffe97a' : p.glow);
    });
    GT.starPath(p.ctx, p.cx - p.s * 0.3, p.cy + p.s * 0.22, p.s * 0.5); p.accent();
    E(p.ctx, p.cx - p.s * 0.3, p.cy + p.s * 0.22, p.s * 0.18, p.s * 0.18); p.pale();
    p.ctx.beginPath(); p.ctx.ellipse(p.cx, p.cy + p.s * 0.72, p.s * 0.95, p.s * 0.26, 0, 0, Math.PI);
    p.line(p.s * 0.12, p.ink);
    [[-0.8, 0.55], [0.75, 0.5], [0.15, 0.42]].forEach(function (r) {
      P(p.ctx, [[p.cx + r[0] * p.s, p.cy + r[1] * p.s], [p.cx + r[0] * p.s + p.s * 0.16, p.cy + r[1] * p.s - p.s * 0.2], [p.cx + r[0] * p.s + p.s * 0.3, p.cy + r[1] * p.s]]);
      p.fill();
    });
  },
  'cometfall-salvo': function (p) { // three comets raining diagonally
    [[-0.55, 0.45, 0.42], [0.15, 0.05, 0.52], [0.75, -0.45, 0.36]].forEach(function (c) {
      var x = p.cx + c[0] * p.s, y = p.cy + c[1] * p.s;
      [-0.18, 0.12].forEach(function (o) {
        Q(p.ctx, x, y, x + p.s * 0.55, y - p.s * (0.55 + o), x + p.s * 0.95, y - p.s * (0.95 + o * 1.6));
        p.line(p.s * 0.07, p.glow);
      });
      E(p.ctx, x, y, c[2] * p.s, c[2] * p.s * 0.82, -0.6); p.accent();
      E(p.ctx, x + p.s * 0.08, y - p.s * 0.06, c[2] * p.s * 0.55, c[2] * p.s * 0.42, -0.6); p.pale();
    });
    Q(p.ctx, p.cx - p.s * 1.0, p.cy + p.s * 0.88, p.cx, p.cy + p.s * 0.68, p.cx + p.s * 1.0, p.cy + p.s * 0.88);
    p.line(p.s * 0.09, p.rim);
  },
  'royal-decree': function (p) { // sealed scroll with quill
    P(p.ctx, [[p.cx - p.s * 0.62, p.cy - p.s * 0.78], [p.cx + p.s * 0.62, p.cy - p.s * 0.78], [p.cx + p.s * 0.62, p.cy + p.s * 0.62], [p.cx - p.s * 0.62, p.cy + p.s * 0.62]]);
    p.ctx.fillStyle = '#f7ecd2'; p.ctx.fill(); p.ctx.lineWidth = 2; p.ctx.strokeStyle = '#b89a5a'; p.ctx.stroke();
    E(p.ctx, p.cx, p.cy - p.s * 0.78, p.s * 0.62, p.s * 0.13); p.ctx.fillStyle = '#e8d9b0'; p.ctx.fill();
    E(p.ctx, p.cx, p.cy + p.s * 0.62, p.s * 0.62, p.s * 0.13); p.ctx.fillStyle = '#e8d9b0'; p.ctx.fill();
    [-0.42, -0.18, 0.06].forEach(function (o) {
      Q(p.ctx, p.cx - p.s * 0.42, p.cy + o * p.s, p.cx, p.cy + o * p.s - p.s * 0.04, p.cx + p.s * 0.42, p.cy + o * p.s);
      p.line(p.s * 0.05, '#8a6a3a');
    });
    E(p.ctx, p.cx + p.s * 0.3, p.cy + p.s * 0.38, p.s * 0.2, p.s * 0.2); p.ctx.fillStyle = '#d92b2b'; p.ctx.fill(); // wax seal
    GT.text(p.ctx, '♛', p.cx + p.s * 0.3, p.cy + p.s * 0.39, p.s * 0.3, '#ffe9a0');
    Q(p.ctx, p.cx - p.s * 0.55, p.cy + p.s * 0.85, p.cx - p.s * 0.95, p.cy + p.s * 0.2, p.cx - p.s * 0.9, p.cy - p.s * 0.45);
    p.line(p.s * 0.13, '#ffffff'); // quill
  },
  'treasure-vault': function (p) { // overflowing chest
    P(p.ctx, [[p.cx - p.s * 0.78, p.cy + p.s * 0.88], [p.cx - p.s * 0.78, p.cy + p.s * 0.05], [p.cx + p.s * 0.78, p.cy + p.s * 0.05], [p.cx + p.s * 0.78, p.cy + p.s * 0.88]]);
    p.ctx.fillStyle = '#6b4218'; p.ctx.fill(); p.ctx.lineWidth = 2.5; p.ctx.strokeStyle = '#d4af37'; p.ctx.stroke();
    p.ctx.beginPath(); p.ctx.arc(p.cx, p.cy + p.s * 0.05, p.s * 0.78, Math.PI, 0);
    p.ctx.fillStyle = '#8a5a24'; p.ctx.fill(); p.ctx.stroke();
    [-0.45, 0, 0.45].forEach(function (o) {
      p.ctx.fillStyle = '#d4af37'; p.ctx.fillRect(p.cx + o * p.s - p.s * 0.06, p.cy - p.s * 0.68, p.s * 0.12, p.s * 1.56);
    });
    E(p.ctx, p.cx, p.cy + p.s * 0.28, p.s * 0.17, p.s * 0.2); p.ctx.fillStyle = '#ffd94d'; p.ctx.fill(); // lock
    E(p.ctx, p.cx, p.cy + p.s * 0.3, p.s * 0.06, p.s * 0.09); p.fill();
    [[-0.85, 0.95], [-0.55, 1.0], [0.6, 0.98], [0.9, 0.92]].forEach(function (c) {
      E(p.ctx, p.cx + c[0] * p.s, p.cy + c[1] * p.s, p.s * 0.14, p.s * 0.14); p.ctx.fillStyle = '#ffd94d'; p.ctx.fill();
    });
    GT.starPath(p.ctx, p.cx + p.s * 0.55, p.cy - p.s * 0.75, p.s * 0.18); p.accent();
  },
  'second-wind': function (p) { // sunrise over waves, rising feather
    p.ctx.beginPath(); p.ctx.arc(p.cx, p.cy + p.s * 0.45, p.s * 0.55, Math.PI, 0);
    p.ctx.fillStyle = '#ffb02e'; p.ctx.fill(); p.ctx.lineWidth = 2; p.ctx.strokeStyle = '#ffe97a'; p.ctx.stroke();
    [-0.9, -0.5, 0, 0.5, 0.9].forEach(function (o) {
      Q(p.ctx, p.cx + o * p.s * 0.62, p.cy - p.s * 0.18, p.cx + o * p.s * 0.85, p.cy - p.s * 0.5, p.cx + o * p.s * 1.0, p.cy - p.s * 0.78);
      p.line(p.s * 0.07, '#ffe97a');
    });
    Q(p.ctx, p.cx - p.s * 1.0, p.cy + p.s * 0.55, p.cx - p.s * 0.4, p.cy + p.s * 0.38, p.cx + p.s * 0.15, p.cy + p.s * 0.55);
    p.line(p.s * 0.09, '#38b6e8');
    Q(p.ctx, p.cx - p.s * 0.1, p.cy + p.s * 0.78, p.cx + p.s * 0.45, p.cy + p.s * 0.6, p.cx + p.s * 1.0, p.cy + p.s * 0.78);
    p.line(p.s * 0.09, '#bfe9ff');
    Q(p.ctx, p.cx + p.s * 0.42, p.cy - p.s * 0.15, p.cx + p.s * 0.75, p.cy - p.s * 0.6, p.cx + p.s * 0.62, p.cy - p.s * 1.0);
    p.line(p.s * 0.14, '#ffffff'); // feather
  },
  'masquerade': function (p) { // twin theatre masks
    [[-0.42, '#f7ecd2', 0.18], [0.42, '#3b1d63', -0.18]].forEach(function (m) {
      p.ctx.save(); p.ctx.translate(p.cx + m[0] * p.s, p.cy); p.ctx.rotate(m[2]);
      p.ctx.beginPath();
      p.ctx.moveTo(-p.s * 0.42, -p.s * 0.35);
      p.ctx.quadraticCurveTo(0, -p.s * 0.62, p.s * 0.42, -p.s * 0.35);
      p.ctx.quadraticCurveTo(p.s * 0.4, p.s * 0.35, 0, p.s * 0.62);
      p.ctx.quadraticCurveTo(-p.s * 0.4, p.s * 0.35, -p.s * 0.42, -p.s * 0.35);
      p.ctx.closePath();
      p.ctx.fillStyle = m[1]; p.ctx.fill(); p.ctx.lineWidth = 2; p.ctx.strokeStyle = '#d4af37'; p.ctx.stroke();
      E(p.ctx, -p.s * 0.17, -p.s * 0.08, p.s * 0.09, p.s * 0.06); p.ctx.fillStyle = '#22303a'; p.ctx.fill();
      E(p.ctx, p.s * 0.17, -p.s * 0.08, p.s * 0.09, p.s * 0.06); p.ctx.fillStyle = '#22303a'; p.ctx.fill();
      Q(p.ctx, -p.s * 0.16, p.s * 0.28, 0, p.s * 0.42, p.s * 0.16, p.s * 0.28);
      p.line(p.s * 0.05, m[1] === '#f7ecd2' ? '#8a6a3a' : '#d8b4fe');
      p.ctx.restore();
    });
    GT.starPath(p.ctx, p.cx, p.cy - p.s * 0.85, p.s * 0.2); p.accent();
  },
  // relics
  'ember-crown': function (p) {
    p.crown(p.cx, p.cy + p.s * 0.25, p.s * 0.85);
    [-0.5, 0, 0.5].forEach(function (o) { p.flame(p.cx + o * p.s, p.cy - p.s * 0.28, p.s * 0.18, p.s * 0.55); p.accent(); });
  },
  'tide-pearl': function (p) {
    E(p.ctx, p.cx, p.cy, p.s * 0.62, p.s * 0.62); p.pale();
    E(p.ctx, p.cx - p.s * 0.2, p.cy - p.s * 0.22, p.s * 0.2, p.s * 0.2); p.ctx.fillStyle = '#ffffff'; p.ctx.fill();
    p.ctx.beginPath(); p.ctx.arc(p.cx, p.cy, p.s * 0.85, Math.PI * 0.15, Math.PI * 1.25); p.line(p.s * 0.07, p.glow);
    p.ctx.beginPath(); p.ctx.arc(p.cx, p.cy, p.s * 0.85, Math.PI * 1.15, Math.PI * 2.25); p.line(p.s * 0.07, p.rim);
  },
  'briar-circlet': function (p) {
    p.ctx.beginPath(); p.ctx.ellipse(p.cx, p.cy, p.s * 0.8, p.s * 0.52, 0, 0, Math.PI * 2);
    p.line(p.s * 0.13, p.glow);
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      E(p.ctx, p.cx + Math.cos(a) * p.s * 0.8, p.cy + Math.sin(a) * p.s * 0.52, p.s * 0.17, p.s * 0.09, a + 0.6);
      p.accent();
    }
    E(p.ctx, p.cx, p.cy - p.s * 0.55, p.s * 0.18, p.s * 0.18); p.ctx.fillStyle = '#ff6b9d'; p.ctx.fill();
  },
  'aegis': function (p) {
    p.shieldShape(p.cx, p.cy, p.s * 0.72, p.s * 0.88);
    p.shieldShape(p.cx, p.cy, p.s * 0.54, p.s * 0.7);
    GT.starPath(p.ctx, p.cx, p.cy - p.s * 0.12, p.s * 0.36); p.accent();
    Q(p.ctx, p.cx - p.s * 0.45, p.cy + p.s * 0.5, p.cx, p.cy + p.s * 0.72, p.cx + p.s * 0.45, p.cy + p.s * 0.5);
    p.line(p.s * 0.07, '#ffe97a');
  },
};

// Five-point star path centred at (x, y) with outer radius r.
GT.starPath = function (ctx, x, y, r) {
  ctx.beginPath();
  for (var i = 0; i < 10; i++) {
    var a = -Math.PI / 2 + i * Math.PI / 5;
    var rad = i % 2 ? r * 0.45 : r;
    var px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
};

// Paint the central motif for a card inside its art window (x, y, w, h).
// Called by render.js after the suit scene (halo + flames/waves/vines/rays).
GT.paintCardMotif = function (ctx, x, y, w, h, def) {
  var suit = GT.SUITS[def.suit];
  var cx = x + w / 2, cy = y + h * 0.54;
  var s = Math.min(w, h) * 0.34;
  ctx.save();
  // rarity aura behind the motif
  if (def.rarity === 'legendary') {
    var halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 1.9);
    halo.addColorStop(0, 'rgba(255,217,77,0.55)');
    halo.addColorStop(0.6, 'rgba(255,176,46,0.22)');
    halo.addColorStop(1, 'rgba(255,176,46,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, s * 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,160,0.8)'; ctx.lineWidth = 2;
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI / 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * s * 1.28, cy + Math.sin(a) * s * 1.28);
      ctx.lineTo(cx + Math.cos(a) * s * (i % 2 ? 1.5 : 1.72), cy + Math.sin(a) * s * (i % 2 ? 1.5 : 1.72));
      ctx.stroke();
    }
  } else if (def.rarity === 'epic') {
    ctx.strokeStyle = 'rgba(192,123,255,0.75)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, s * 1.42, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(224,184,255,0.45)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, s * 1.58, 0, Math.PI * 2); ctx.stroke();
  }
  // soft ground shadow so the figure sits in the scene
  ctx.fillStyle = 'rgba(2,10,18,0.45)';
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 1.02, s * 1.05, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();

  var pen = makePen(ctx, cx, cy, s, suit);
  var motif = CREATURES[def.id] || SCENES[def.id];
  if (motif) motif(pen);
  else if (def.type === 'creature') { // fallback: suit beast, still distinct per suit
    pen.robe(cx, cy + s * 0.1, s * 0.55, s * 0.85);
    pen.head(cx, cy - s * 0.58, s * 0.3);
    pen.eye(cx - s * 0.12, cy - s * 0.58); pen.eye(cx + s * 0.12, cy - s * 0.58);
    GT.text(ctx, suit.glyph, cx, cy + s * 0.3, s * 0.7, suit.pale);
  } else {
    GT.text(ctx, suit.icon, cx, cy, s * 1.5, '#ffffff');
  }
  ctx.restore();
};
