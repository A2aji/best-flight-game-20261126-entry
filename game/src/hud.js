// Sunreef Run HUD: big readable instruments (altitude, speed, heading,
// throttle, fuel, hull, score, timer, rings), a scrolling compass strip
// with a target marker, a live attitude gauge, and centre toast messages.
// All panels are DOM so they stay crisp at any window size.
export class Hud {
  constructor() {
    this.el = {};
    const ids = [
      'altValue', 'spdValue', 'hdgValue', 'scoreValue', 'timeValue', 'ringsValue',
      'thrFill', 'thrText', 'fuelFill', 'fuelText', 'hullFill', 'hullText',
      'objective', 'toast', 'compassTicks', 'compassTarget', 'attitude',
    ];
    for (const id of ids) this.el[id] = document.getElementById(id);
    this.attCtx = this.el.attitude.getContext('2d');
    this.toastTimer = 0;
    this.buildCompassTicks();
  }

  buildCompassTicks() {
    this.ticks = [];
    const labels = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
    for (let i = 0; i < 24; i++) {
      const deg = i * 15;
      const tick = document.createElement('div');
      tick.className = 'compass-tick';
      tick.textContent = labels[deg] ?? (deg % 30 === 0 ? String(deg).padStart(3, '0') : '·');
      this.el.compassTicks.appendChild(tick);
      this.ticks.push({ deg, node: tick });
    }
  }

  formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  update(state) {
    const e = this.el;
    e.altValue.textContent = `${Math.round(state.altFt).toLocaleString('en-US')} FT`;
    e.spdValue.textContent = `${Math.round(state.speedKt)} KT`;
    e.hdgValue.textContent = `${String(Math.round(state.headingDeg)).padStart(3, '0')}°`;
    e.scoreValue.textContent = state.score.toLocaleString('en-US');
    e.timeValue.textContent = this.formatTime(state.timeSec);
    e.ringsValue.textContent = state.phase === 'land'
      ? 'LAND!'
      : `${state.ringsPassed}/${state.ringsTotal}`;
    e.thrFill.style.width = `${Math.round(state.throttle * 100)}%`;
    e.thrText.textContent = `THR ${Math.round(state.throttle * 100)}%`;
    e.fuelFill.style.width = `${Math.round(state.fuel)}%`;
    e.fuelText.textContent = `FUEL ${Math.round(state.fuel)}%`;
    e.fuelFill.classList.toggle('low', state.fuel < 20);
    e.hullFill.style.width = `${Math.round(state.integrity)}%`;
    e.hullText.textContent = `HULL ${Math.round(state.integrity)}%`;
    e.hullFill.classList.toggle('low', state.integrity < 40);
    e.objective.textContent = state.objective;
    this.updateCompass(state.headingDeg, state.targetBearingDeg);
    this.drawAttitude(state.roll, state.pitch);
  }

  updateCompass(headingDeg, targetBearingDeg) {
    const pxPerDeg = 2.5;
    const halfWidth = 90;
    for (const tick of this.ticks) {
      let rel = (tick.deg - headingDeg + 540) % 360 - 180;
      if (Math.abs(rel) > halfWidth) {
        tick.node.style.display = 'none';
        continue;
      }
      tick.node.style.display = 'block';
      tick.node.style.left = `calc(50% + ${rel * pxPerDeg}px)`;
    }
    if (targetBearingDeg === null || targetBearingDeg === undefined) {
      this.el.compassTarget.style.display = 'none';
      return;
    }
    const rel = (targetBearingDeg - headingDeg + 540) % 360 - 180;
    if (Math.abs(rel) > halfWidth) {
      this.el.compassTarget.style.display = 'none';
      return;
    }
    this.el.compassTarget.style.display = 'block';
    this.el.compassTarget.style.left = `calc(50% + ${rel * pxPerDeg}px)`;
  }

  // Classic attitude indicator: horizon tilts with roll and slides with pitch.
  drawAttitude(roll, pitch) {
    const ctx = this.attCtx;
    const w = 140;
    const h = 140;
    const cx = w / 2;
    const cy = h / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(-roll);
    const pitchPx = pitch * 90;
    ctx.fillStyle = '#3f9be0';
    ctx.fillRect(-70, -70, 140, pitchPx + 70);
    ctx.fillStyle = '#8a6b42';
    ctx.fillRect(-70, pitchPx, 140, 70 - pitchPx);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-70, pitchPx);
    ctx.lineTo(70, pitchPx);
    ctx.stroke();
    // Pitch ladder lines.
    ctx.lineWidth = 1;
    for (const p of [-0.3, 0.3]) {
      const y = pitchPx - p * 90;
      ctx.beginPath();
      ctx.moveTo(-24, y);
      ctx.lineTo(24, y);
      ctx.stroke();
    }
    ctx.restore();
    // Fixed aircraft symbol on top.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy);
    ctx.lineTo(cx - 8, cy);
    ctx.moveTo(cx + 8, cy);
    ctx.lineTo(cx + 34, cy);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy + 6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.stroke();
  }

  toast(message, ms = 2200) {
    const e = this.el.toast;
    e.textContent = message;
    e.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => e.classList.remove('show'), ms);
  }
}
