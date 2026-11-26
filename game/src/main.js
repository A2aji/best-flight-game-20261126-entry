// Sunreef Run — game entry point: states, chase camera, scoring, screens
// and the deterministic screenshot presets (?shot=cover|rings|landing|score).
// Menu -> flying (rings, then landing) -> complete / crashed, with pause.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { InputHandler } from './input.js';
import { SoundEngine } from './audio.js';
import { IslandWorld } from './world.js';
import { Aircraft } from './aircraft.js';
import { FlightModel } from './physics.js';
import { RingCourse } from './rings.js';
import { Hud } from './hud.js';

const $ = (id) => document.getElementById(id);

class SunreefRun {
  constructor() {
    this.state = 'menu';
    this.score = 0;
    this.elapsed = 0;
    this.time = 0;
    this.lastWarnAt = -99;
    this.lastToastAt = -99;
    this.menuAngle = 0;

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    $('scene').appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      62, window.innerWidth / window.innerHeight, 0.5, 6000,
    );
    this.camera.position.set(0, 160, 420);

    this.world = new IslandWorld(this.scene);
    this.aircraft = new Aircraft(this.scene);
    this.physics = new FlightModel();
    this.rings = new RingCourse(this.scene);
    this.hud = new Hud();
    this.input = new InputHandler();
    this.sound = new SoundEngine();

    // Parked on the runway for the menu backdrop.
    this.parkPose = {
      position: new THREE.Vector3(0, CONFIG.runway.topY + 2.7, -260),
      heading: 0, pitch: 0, roll: 0, throttle: 0.05,
    };
    this.aircraft.update(this.parkPose, 0);

    this.bindButtons();
    this.bindKeys();
    window.addEventListener('resize', () => this.onResize());
    this.setState('menu');
    this.applyShotPreset(new URLSearchParams(window.location.search).get('shot'));

    this.clock = new THREE.Clock();
    this.renderer.setAnimationLoop(() => this.frame());
    window.__ready = true;
  }

  bindButtons() {
    $('flyButton').addEventListener('click', () => this.startFromMenu());
    $('resumeButton').addEventListener('click', () => this.resume());
    $('retryButton').addEventListener('click', () => this.startFlight());
    $('againButton').addEventListener('click', () => this.startFlight());
    $('menuButton').addEventListener('click', () => this.showMenu());
    $('completeMenuButton').addEventListener('click', () => this.showMenu());
    $('muteButton').addEventListener('click', () => this.toggleMute());
  }

  bindKeys() {
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Enter') {
        if (this.state === 'menu') this.startFromMenu();
        else if (this.state === 'crashed' || this.state === 'complete') this.startFlight();
      }
      if (event.code === 'KeyM') this.toggleMute();
      if (event.code === 'KeyR' && this.state !== 'menu') this.startFlight();
      if ((event.code === 'KeyP' || event.code === 'Escape') && this.state === 'flying') this.pause();
      else if ((event.code === 'KeyP' || event.code === 'Escape') && this.state === 'paused') this.resume();
    });
  }

  toggleMute() {
    this.sound.ensure();
    this.sound.setMuted(!this.sound.muted);
    $('muteButton').textContent = this.sound.muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
  }

  startFromMenu() {
    this.sound.ensure();
    this.sound.playClick();
    this.startFlight();
  }

  startFlight() {
    this.physics.reset();
    this.rings.reset();
    this.score = 0;
    this.elapsed = 0;
    this.lastWarnAt = -99;
    this.setState('flying');
    this.hud.toast('RING 1 — FLY THROUGH THE GLOWING RINGS', 2600);
  }

  setState(next) {
    this.state = next;
    for (const id of ['menuScreen', 'pauseScreen', 'crashScreen', 'completeScreen']) {
      $(id).classList.toggle('hidden', id !== `${next}Screen`);
    }
    // Instruments only make sense while flying (or paused mid-flight).
    $('hud').classList.toggle('hidden', next !== 'flying' && next !== 'paused');
    $('muteButton').classList.toggle('hidden', next === 'menu');
  }

  showMenu() {
    this.aircraft.update(this.parkPose, 0);
    this.setState('menu');
    this.sound.stopEngine();
  }

  pause() {
    this.setState('paused');
    this.sound.stopEngine();
  }

  resume() {
    this.sound.ensure();
    this.setState('flying');
  }

  crash(reason) {
    this.setState('crashed');
    $('crashReason').textContent = reason;
    $('crashScore').textContent = `SCORE ${this.score.toLocaleString('en-US')} · RINGS ${this.rings.nextIndex}/6`;
    this.sound.playCrashThud();
    this.sound.stopEngine();
  }

  completeLanding() {
    const fuelBonus = Math.round(this.physics.fuel) * CONFIG.fuelPointRate;
    const timeBonus = Math.max(0, Math.round(CONFIG.parSeconds - this.elapsed)) * 5;
    const ringPoints = this.rings.rings.length * CONFIG.ringPoints;
    this.score += CONFIG.landingPoints + fuelBonus + timeBonus;
    $('finalScore').textContent = this.score.toLocaleString('en-US');
    $('finalBreakdown').innerHTML =
      `Rings 6 × ${CONFIG.ringPoints} = ${ringPoints.toLocaleString('en-US')}<br>` +
      `Clean landing = ${CONFIG.landingPoints.toLocaleString('en-US')}<br>` +
      `Fuel bonus (${Math.round(this.physics.fuel)}% × ${CONFIG.fuelPointRate}) = ${fuelBonus.toLocaleString('en-US')}<br>` +
      `Time bonus (${this.hud.formatTime(this.elapsed)} vs par ${this.hud.formatTime(CONFIG.parSeconds)}) = ${timeBonus.toLocaleString('en-US')}`;
    this.setState('complete');
    this.sound.playLandingJingle();
    this.sound.stopEngine();
  }

  // Deterministic staged states for real-render screenshots.
  applyShotPreset(shot) {
    if (!shot) return;
    const p = this.physics;
    if (shot === 'cover') {
      // Ring 6 ahead, runway and tower beyond it, islands all around.
      p.position.set(0, 130, -40);
      p.heading = 0;
      p.pitch = -0.02;
      p.roll = 0;
      p.speed = 52;
      p.throttle = 0.7;
      p.fuel = 72;
      p.integrity = 100;
      this.rings.setProgress(5);
      this.score = 2500;
      this.elapsed = 96;
      this.setState('flying');
    } else if (shot === 'rings') {
      // Banking toward ring 2, ring filling the frame.
      p.position.set(-180, 158, 60);
      p.heading = Math.atan2(-140, 120);
      p.pitch = 0;
      p.roll = 0.35;
      p.speed = 55;
      p.throttle = 0.75;
      p.fuel = 84;
      p.integrity = 100;
      this.rings.setProgress(1);
      this.score = 500;
      this.elapsed = 41;
      this.setState('flying');
    } else if (shot === 'landing') {
      // On final: runway dead ahead, low and slow.
      p.position.set(0, 82, -40);
      p.heading = 0;
      p.pitch = -0.06;
      p.roll = 0;
      p.speed = 34;
      p.throttle = 0.35;
      p.fuel = 38;
      p.integrity = 100;
      this.rings.setProgress(6);
      this.score = 3000;
      this.elapsed = 128;
      this.setState('flying');
    } else if (shot === 'score') {
      // Mission complete over the parked plane on the runway.
      this.score = 3850;
      this.elapsed = 142;
      p.position.set(0, CONFIG.runway.topY + 2.7, -300);
      p.heading = 0;
      p.speed = 0;
      p.throttle = 0;
      p.fuel = 38;
      p.integrity = 100;
      this.rings.setProgress(6);
      $('finalScore').textContent = this.score.toLocaleString('en-US');
      $('finalBreakdown').innerHTML =
        'Rings 6 × 500 = 3,000<br>Clean landing = 1,000<br>' +
        'Fuel bonus (38% × 10) = 380<br>Time bonus (2:22 vs par 3:00) = 190';
      this.setState('complete');
    }
    // Screenshots are clean renders: no sound toggle in the frame.
    $('muteButton').classList.add('hidden');
    this.aircraft.update(p, 0);
    this.updateCamera(0.5);
  }

  frame() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;
    this.world.update(dt, this.time);
    this.rings.update(this.time);

    if (this.state === 'flying') {
      this.elapsed += dt;
      const event = this.physics.step(dt, this.input, this.world);
      const passed = this.rings.checkPass(this.physics.position);
      if (passed >= 0) {
        this.score += CONFIG.ringPoints;
        this.physics.fuel = Math.min(100, this.physics.fuel + CONFIG.ringFuelBonus);
        this.sound.playRingChime();
        if (this.rings.allPassed) {
          this.hud.toast('ALL RINGS CLEAR — LAND ON RUNWAY 09', 3000);
        } else {
          this.hud.toast(`RING ${passed + 1} CLEAR! +${CONFIG.ringPoints}  ·  RING ${passed + 2} NEXT`, 2000);
        }
      }
      if (event.hardLanding) {
        this.sound.playCrashThud();
        this.hud.toast(`HARD LANDING! HULL ${Math.round(this.physics.integrity)}%`, 2400);
      }
      if (event.landed) {
        this.completeLanding();
      } else if (event.crashed) {
        this.crash(event.crashed);
      }
      if (event.outOfFuel && this.time - this.lastWarnAt > 8) {
        this.lastWarnAt = this.time;
        this.hud.toast('OUT OF FUEL — GLIDE TO THE RUNWAY', 3000);
        this.sound.playWarning();
      } else if (this.physics.fuel < 20 && this.physics.fuel > 0 && this.time - this.lastWarnAt > 10) {
        this.lastWarnAt = this.time;
        this.hud.toast('LOW FUEL — HEAD FOR RUNWAY 09', 2600);
        this.sound.playWarning();
      }
      if (event.stalling && this.time - this.lastToastAt > 6) {
        this.lastToastAt = this.time;
        this.hud.toast('STALL — ADD THROTTLE', 2000);
      }
      if (event.leavingArea && this.time - this.lastToastAt > 6) {
        this.lastToastAt = this.time;
        this.hud.toast('TURN BACK — LEAVING THE ISLANDS', 2400);
      }
      this.sound.updateEngine(this.physics.throttle, this.physics.speed / CONFIG.maxSpeed);
      this.aircraft.update(this.physics, dt);
      this.updateCamera(dt);
      this.updateHud();
    } else if (this.state === 'menu') {
      this.menuAngle += dt * 0.12;
      const c = this.parkPose.position;
      this.camera.position.set(
        c.x + Math.sin(this.menuAngle) * 17,
        c.y + 5 + Math.sin(this.menuAngle * 0.7) * 1.5,
        c.z + Math.cos(this.menuAngle) * 17,
      );
      this.camera.lookAt(c.x, c.y + 1, c.z);
      this.aircraft.update(this.parkPose, dt);
    } else if (this.state === 'complete') {
      // Slow orbit around the parked plane on the runway.
      this.menuAngle += dt * 0.1;
      const c = this.physics.position;
      this.camera.position.set(
        c.x + Math.sin(this.menuAngle) * 15,
        c.y + 4.5,
        c.z + Math.cos(this.menuAngle) * 15,
      );
      this.camera.lookAt(c.x, c.y + 1, c.z);
      this.aircraft.update(this.physics, dt);
    } else {
      // Paused / crashed: hold the last view, keep the sea alive.
      this.aircraft.update(this.physics, dt);
    }
    this.input.endFrame();
    this.renderer.render(this.scene, this.camera);
  }

  updateCamera(dt) {
    const p = this.physics;
    const forward = p.forwardVector();
    const desired = new THREE.Vector3()
      .copy(p.position)
      .addScaledVector(forward, -11.5)
      .add(new THREE.Vector3(0, 3.4, 0));
    const k = 1 - Math.exp(-dt * 5);
    this.camera.position.lerp(desired, k);
    const look = new THREE.Vector3()
      .copy(p.position)
      .addScaledVector(forward, 36)
      .add(new THREE.Vector3(0, 1.2, 0));
    this.camera.lookAt(look);
    this.camera.rotateZ(-p.roll * 0.22);
  }

  updateHud() {
    const p = this.physics;
    const headingDeg = ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
    let target = null;
    let targetBearing = null;
    if (this.rings.nextRing) {
      target = this.rings.nextRing.spot;
    } else {
      target = { x: CONFIG.runway.centerX, y: CONFIG.runway.topY, z: CONFIG.runway.centerZ };
    }
    if (target) {
      const dx = target.x - p.position.x;
      const dz = target.z - p.position.z;
      targetBearing = ((Math.atan2(dx, -dz) * 180 / Math.PI) % 360 + 360) % 360;
      const dist = Math.round(Math.hypot(dx, dz));
      this._targetDist = dist;
    }
    const phase = this.rings.allPassed ? 'land' : 'rings';
    const objective = phase === 'land'
      ? `LAND ON RUNWAY 09 — ${this._targetDist} m`
      : `FLY THROUGH RING ${this.rings.nextIndex + 1} — ${this._targetDist} m`;
    this.hud.update({
      altFt: p.position.y * 3.28,
      speedKt: p.speed * 1.94,
      headingDeg,
      throttle: p.throttle,
      fuel: p.fuel,
      integrity: p.integrity,
      score: this.score,
      timeSec: this.elapsed,
      ringsPassed: this.rings.nextIndex,
      ringsTotal: this.rings.rings.length,
      phase,
      objective,
      targetBearingDeg: targetBearing,
      roll: p.roll,
      pitch: p.pitch,
    });
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}

const game = new SunreefRun();

// Test hooks for automated play-testing (no effect on normal play).
window.__game = {
  get state() { return game.state; },
  get score() { return game.score; },
  get ringsPassed() { return game.rings.nextIndex; },
  get fuel() { return game.physics.fuel; },
  get speed() { return game.physics.speed; },
  get altitude() { return game.physics.position.y; },
  get position() { return game.physics.position.toArray(); },
  startFlight: () => game.startFlight(),
  debugTeleport(x, y, z, heading) {
    game.physics.position.set(x, y, z);
    game.physics.heading = heading;
    game.physics.pitch = 0;
    game.physics.roll = 0;
  },
  debugSet(patch) {
    if (patch.speed !== undefined) game.physics.speed = patch.speed;
    if (patch.pitch !== undefined) game.physics.pitch = patch.pitch;
    if (patch.throttle !== undefined) game.physics.throttle = patch.throttle;
    if (patch.fuel !== undefined) game.physics.fuel = patch.fuel;
  },
};
