// Arcade flight model for Sunreef Run: throttle sets target speed, arrows
// pitch and bank, bank turns the heading, and a slow plane sinks. Landing
// is a real judgement call — gentle, slow and level on Runway 09 succeeds,
// anything else bounces hard or ends the sortie.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const GROUND_CLEARANCE = 1.7;

export class FlightModel {
  constructor() {
    this.position = new THREE.Vector3();
    this.heading = 0;
    this.pitch = 0;
    this.roll = 0;
    this.speed = 0;
    this.throttle = 0;
    this.fuel = CONFIG.fuelStart;
    this.integrity = CONFIG.integrityStart;
    this.verticalSpeed = 0;
    this.reset();
  }

  reset() {
    const s = CONFIG.start;
    this.position.set(s.x, s.y, s.z);
    this.heading = s.heading;
    this.pitch = 0;
    this.roll = 0;
    this.speed = s.speed;
    this.throttle = s.throttle;
    this.fuel = CONFIG.fuelStart;
    this.integrity = CONFIG.integrityStart;
    this.verticalSpeed = 0;
  }

  forwardVector() {
    const cp = Math.cos(this.pitch);
    return new THREE.Vector3(
      Math.sin(this.heading) * cp,
      Math.sin(this.pitch),
      -Math.cos(this.heading) * cp,
    );
  }

  // Advances one frame. Returns an event object; at most one of
  // landed / crashed / hardLanding / outOfFuel is set per call.
  step(dt, input, world) {
    const event = {
      landed: false, crashed: null, hardLanding: false,
      outOfFuel: false, stalling: false, leavingArea: false,
    };

    // Throttle.
    const throttleDelta = input.throttleIntent() * CONFIG.throttleRate * dt;
    this.throttle = Math.max(0, Math.min(1, this.throttle + throttleDelta));
    if (this.fuel <= 0 && this.throttle > 0) {
      this.throttle = 0;
      event.outOfFuel = true;
    }

    // Speed chases the throttle's target; a dry tank glides to a stop.
    const targetSpeed = this.fuel > 0
      ? CONFIG.minSpeed + this.throttle * (CONFIG.maxSpeed - CONFIG.minSpeed)
      : 0;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 0.8);
    if (this.speed < CONFIG.stallSpeed) event.stalling = true;

    // Pitch: arrows command climb/descent, the nose levels when released.
    // Descent is capped shallower than climb so a landing stays possible.
    const pitchIntent = input.pitchIntent();
    const pitchTarget = pitchIntent >= 0
      ? pitchIntent * CONFIG.maxPitchUp
      : pitchIntent * CONFIG.maxPitchDown;
    const pitchRate = pitchIntent !== 0 ? CONFIG.pitchRate : 1.2;
    this.pitch += (pitchTarget - this.pitch) * Math.min(1, dt * pitchRate);
    this.pitch = Math.max(-CONFIG.maxPitchDown, Math.min(CONFIG.maxPitchUp, this.pitch));

    // Roll: arrows bank, the wings level when released; bank turns us.
    const rollTarget = input.rollIntent() * CONFIG.maxRoll;
    const rollRate = input.rollIntent() !== 0 ? CONFIG.rollRate : 1.0;
    this.roll += (rollTarget - this.roll) * Math.min(1, dt * rollRate);
    this.roll = Math.max(-CONFIG.maxRoll, Math.min(CONFIG.maxRoll, this.roll));
    const speedFactor = Math.max(0.4, Math.min(1.4, this.speed / 40));
    this.heading += this.roll * CONFIG.turnRate * speedFactor * dt;

    // Move along the forward vector; a slow plane sinks.
    const forward = this.forwardVector();
    this.verticalSpeed = forward.y * this.speed;
    this.position.addScaledVector(forward, this.speed * dt);
    if (this.speed < CONFIG.stallSpeed) {
      this.position.y -= (CONFIG.stallSpeed - this.speed) * 0.25 * dt;
    }

    // Fuel drains faster the harder the throttle is worked.
    if (this.fuel > 0) {
      this.fuel = Math.max(
        0,
        this.fuel - (CONFIG.fuelDrainBase + this.throttle * CONFIG.fuelDrainThrottle) * dt,
      );
    }

    // Ceiling.
    if (this.position.y > CONFIG.ceiling) {
      this.position.y = CONFIG.ceiling;
      if (this.pitch > 0) this.pitch = 0;
    }

    // Soft boundary: steer back toward the islands.
    const distFromOrigin = Math.hypot(this.position.x, this.position.z);
    if (distFromOrigin > CONFIG.worldRadius) {
      event.leavingArea = true;
      const homeBearing = Math.atan2(-this.position.x, -this.position.z);
      let diff = homeBearing - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += Math.max(-1, Math.min(1, diff)) * dt * 0.8;
    }

    // Ground contact. The runway strip sits 1 m above the mesa top.
    let ground = world.heightAt(this.position.x, this.position.z);
    if (world.isOnRunway(this.position.x, this.position.z)) {
      ground = Math.max(ground, CONFIG.runway.topY + 1);
    }
    if (this.position.y <= ground + GROUND_CLEARANCE) {
      this.position.y = ground + GROUND_CLEARANCE;
      if (ground <= 0.01) {
        event.crashed = 'DITCHED IN THE SEA';
        return event;
      }
      if (world.isOnRunway(this.position.x, this.position.z)) {
        const gentle = this.verticalSpeed > -7;
        const level = Math.abs(this.roll) < 0.35 && Math.abs(this.pitch) < 0.25;
        const speedOk = this.speed >= 18 && this.speed <= 62;
        if (gentle && level && speedOk) {
          event.landed = true;
          return event;
        }
        if (this.verticalSpeed > -13) {
          // Hard landing: damage, bounce, keep flying.
          this.integrity -= CONFIG.hardLandingDamage;
          this.position.y = ground + GROUND_CLEARANCE + 6;
          this.verticalSpeed = 5;
          this.pitch = 0.12;
          this.speed *= 0.7;
          event.hardLanding = true;
          if (this.integrity <= 0) event.crashed = 'AIRFRAME BROKE APART';
          return event;
        }
        event.crashed = 'HARD IMPACT ON THE RUNWAY';
        return event;
      }
      event.crashed = 'CRASHED INTO TERRAIN';
      return event;
    }
    return event;
  }
}
