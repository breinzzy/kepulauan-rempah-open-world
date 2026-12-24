// Faces for the six merchants and the captain, drawn procedurally from a few
// numbers each — skin, hair, cloth, accent — so a name in the contract banner
// always has the same face in the dock dialog and the same stamp in the ledger.
// No borrowed art: every portrait is circles, arcs and cloth shapes.

export function drawMerchantPortrait(ctx, x, y, size, merchant) {
  const s = size / 100;
  ctx.save();
  ctx.translate(x, y);
  // Cloth backdrop disc in the merchant's colours.
  ctx.fillStyle = merchant.cloth;
  ctx.beginPath(); ctx.arc(0, 0, 50 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = merchant.accent; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.arc(0, 0, 46 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.clip();
  // Shoulders and collar.
  ctx.fillStyle = merchant.cloth;
  ctx.beginPath();
  ctx.moveTo(-42 * s, 52 * s); ctx.quadraticCurveTo(0, 8 * s, 42 * s, 52 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = merchant.accent;
  ctx.beginPath();
  ctx.moveTo(-14 * s, 30 * s); ctx.lineTo(0, 48 * s); ctx.lineTo(14 * s, 30 * s);
  ctx.lineTo(8 * s, 26 * s); ctx.lineTo(0, 38 * s); ctx.lineTo(-8 * s, 26 * s);
  ctx.closePath(); ctx.fill();
  // Neck and head.
  ctx.fillStyle = merchant.skin;
  ctx.fillRect(-7 * s, 12 * s, 14 * s, 18 * s);
  ctx.beginPath(); ctx.ellipse(0, -6 * s, 21 * s, 25 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Ears.
  ctx.beginPath(); ctx.arc(-21 * s, -4 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(21 * s, -4 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
  drawHair(ctx, s, merchant);
  // Face: eyes, brows, nose, mouth shaped by temperament.
  ctx.fillStyle = '#241611';
  ctx.beginPath(); ctx.ellipse(-8 * s, -6 * s, 2.6 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(8 * s, -6 * s, 2.6 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-7 * s, -7.5 * s, 1 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(9 * s, -7.5 * s, 1 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = merchant.hair; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
  const browLift = merchant.temperament === 'exact' ? 0 : 2;
  ctx.beginPath(); ctx.moveTo(-13 * s, (-13 - browLift) * s); ctx.lineTo(-3 * s, -14 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(3 * s, -14 * s); ctx.lineTo(13 * s, (-13 - browLift) * s); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,50,25,.65)'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(0, -4 * s); ctx.lineTo(-2 * s, 4 * s); ctx.lineTo(2 * s, 5 * s); ctx.stroke();
  ctx.strokeStyle = '#7a3b2e'; ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  if (merchant.temperament === 'jolly' || merchant.temperament === 'warm') {
    ctx.arc(0, 8 * s, 8 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  } else if (merchant.temperament === 'blunt' || merchant.temperament === 'exact') {
    ctx.moveTo(-6 * s, 13 * s); ctx.lineTo(6 * s, 13 * s);
  } else {
    ctx.arc(0, 6 * s, 7 * s, 0.25 * Math.PI, 0.75 * Math.PI);
  }
  ctx.stroke();
  // Cheek warmth.
  ctx.fillStyle = 'rgba(220,120,90,.35)';
  ctx.beginPath(); ctx.ellipse(-14 * s, 5 * s, 5 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(14 * s, 5 * s, 5 * s, 3.4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHair(ctx, s, merchant) {
  ctx.fillStyle = merchant.hair;
  if (merchant.hairStyle === 'bun') {
    ctx.beginPath(); ctx.arc(0, -34 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -22 * s, 22 * s, 13 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = merchant.accent;
    ctx.beginPath(); ctx.arc(0, -34 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
  } else if (merchant.hairStyle === 'long') {
    ctx.beginPath();
    ctx.moveTo(-23 * s, 30 * s); ctx.quadraticCurveTo(-26 * s, -30 * s, 0, -32 * s);
    ctx.quadraticCurveTo(26 * s, -30 * s, 23 * s, 30 * s);
    ctx.lineTo(15 * s, 30 * s); ctx.quadraticCurveTo(18 * s, -18 * s, 0, -20 * s);
    ctx.quadraticCurveTo(-18 * s, -18 * s, -15 * s, 30 * s);
    ctx.closePath(); ctx.fill();
  } else if (merchant.hairStyle === 'cap') {
    ctx.beginPath(); ctx.ellipse(0, -24 * s, 23 * s, 11 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = merchant.cloth;
    ctx.beginPath(); ctx.ellipse(0, -25 * s, 24 * s, 10 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = merchant.accent;
    ctx.fillRect(-24 * s, -27 * s, 48 * s, 4 * s);
  } else { // band
    ctx.beginPath(); ctx.ellipse(0, -22 * s, 22 * s, 12 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = merchant.accent;
    ctx.fillRect(-22 * s, -26 * s, 44 * s, 7 * s);
    ctx.fillStyle = merchant.hair;
    ctx.beginPath(); ctx.ellipse(0, -27 * s, 20 * s, 8 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
}

// The captain on deck or on the dock: a small full-body figure with a swinging
// walk cycle, drawn at any scale. `step` advances with distance walked.
export function drawCaptainFigure(ctx, x, y, height, facing, step, coat) {
  const s = height / 100;
  const swing = Math.sin(step) * 14 * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.lineCap = 'round';
  // Legs.
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 9 * s;
  ctx.beginPath(); ctx.moveTo(0, -46 * s); ctx.lineTo(swing, -2 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -46 * s); ctx.lineTo(-swing, -2 * s); ctx.stroke();
  // Boots.
  ctx.fillStyle = '#241611';
  ctx.fillRect(swing - 4 * s, -6 * s, 13 * s, 6 * s);
  ctx.fillRect(-swing - 4 * s, -6 * s, 13 * s, 6 * s);
  // Coat body with a sash.
  ctx.fillStyle = coat || '#1a6b7a';
  ctx.beginPath();
  ctx.moveTo(-13 * s, -88 * s); ctx.lineTo(13 * s, -88 * s);
  ctx.lineTo(16 * s, -42 * s); ctx.lineTo(-16 * s, -42 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.moveTo(-14 * s, -62 * s); ctx.lineTo(14 * s, -74 * s);
  ctx.lineTo(14 * s, -64 * s); ctx.lineTo(-14 * s, -52 * s);
  ctx.closePath(); ctx.fill();
  // Arms swinging opposite the legs.
  ctx.strokeStyle = coat || '#1a6b7a'; ctx.lineWidth = 8 * s;
  ctx.beginPath(); ctx.moveTo(-11 * s, -84 * s); ctx.lineTo(-11 * s - swing * 0.7, -52 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11 * s, -84 * s); ctx.lineTo(11 * s + swing * 0.7, -52 * s); ctx.stroke();
  ctx.fillStyle = '#c98a5e';
  ctx.beginPath(); ctx.arc(-11 * s - swing * 0.7, -50 * s, 4.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(11 * s + swing * 0.7, -50 * s, 4.5 * s, 0, Math.PI * 2); ctx.fill();
  // Head, hair, headscarf knot.
  ctx.fillStyle = '#c98a5e';
  ctx.beginPath(); ctx.arc(0, -97 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b1a12';
  ctx.beginPath(); ctx.ellipse(0, -103 * s, 11.5 * s, 7 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-11.5 * s, -106 * s, 23 * s, 5 * s);
  ctx.beginPath();
  ctx.moveTo(10 * s, -104 * s); ctx.lineTo(20 * s, -96 * s); ctx.lineTo(11 * s, -94 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#241611';
  ctx.beginPath(); ctx.arc(4 * s, -97 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// A dockside bystander in island colours, for markets that feel lived in.
export function drawDockFigure(ctx, x, y, height, facing, step, cloth, skin) {
  const s = height / 100;
  const swing = Math.sin(step) * 10 * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = 8 * s;
  ctx.beginPath(); ctx.moveTo(0, -44 * s); ctx.lineTo(swing, -2 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -44 * s); ctx.lineTo(-swing, -2 * s); ctx.stroke();
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(-12 * s, -86 * s); ctx.lineTo(12 * s, -86 * s);
  ctx.lineTo(15 * s, -40 * s); ctx.lineTo(-15 * s, -40 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = cloth; ctx.lineWidth = 7 * s;
  ctx.beginPath(); ctx.moveTo(-10 * s, -82 * s); ctx.lineTo(-16 * s, -54 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10 * s, -82 * s); ctx.lineTo(16 * s, -54 * s); ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, -95 * s, 10.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b1a12';
  ctx.beginPath(); ctx.ellipse(0, -101 * s, 11 * s, 6.5 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
  // Woven hat brim.
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(0, -102 * s, 17 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
