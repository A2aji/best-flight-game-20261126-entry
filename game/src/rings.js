// The ring course for Sunreef Run: six glowing rings flown in order, each
// with a light pillar so the next target reads from anywhere in the sky.
// Passing a ring scores, chimes and lights the next one; the last ring sits
// on the runway approach so the course flows straight into the landing.
import * as THREE from 'three';
import { CONFIG } from './config.js';

export class RingCourse {
  constructor(scene) {
    this.scene = scene;
    this.rings = [];
    this.nextIndex = 0;
    this.buildRings();
  }

  buildRings() {
    const spots = CONFIG.rings;
    const ringGeo = new THREE.TorusGeometry(CONFIG.ringRadius, CONFIG.ringTube, 12, 40);
    for (let i = 0; i < spots.length; i++) {
      const spot = spots[i];
      const group = new THREE.Group();
      group.position.set(spot.x, spot.y, spot.z);
      // Face the ring toward where the plane comes from.
      const from = i === 0 ? CONFIG.start : spots[i - 1];
      group.lookAt(from.x, from.y, from.z);

      const mesh = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: 0xff8c2f, transparent: true, opacity: 0.55 }),
      );
      group.add(mesh);
      const core = new THREE.Mesh(
        new THREE.TorusGeometry(CONFIG.ringRadius, 0.45, 8, 40),
        new THREE.MeshBasicMaterial({ color: 0xffd23f }),
      );
      group.add(core);

      // Number plate above the ring so the order reads at a glance.
      const plate = this.makeNumberPlate(i + 1);
      plate.position.y = CONFIG.ringRadius + 7;
      group.add(plate);

      // Light pillar: the next ring is findable from anywhere.
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.6, 260, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xffd23f, transparent: true, opacity: 0.16,
          side: THREE.DoubleSide, depthWrite: false,
        }),
      );
      pillar.position.y = 60;
      group.add(pillar);

      this.scene.add(group);
      this.rings.push({ group, mesh, core, pillar, passed: false, spot });
    }
    this.highlightNext();
  }

  makeNumberPlate(number) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const g = canvas.getContext('2d');
    g.fillStyle = 'rgba(8, 24, 40, 0.85)';
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffd23f';
    g.lineWidth = 6;
    g.stroke();
    g.fillStyle = '#ffd23f';
    g.font = 'bold 64px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(number), 64, 68);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 11),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }),
    );
    return plate;
  }

  highlightNext() {
    this.rings.forEach((ring, i) => {
      if (ring.passed) {
        ring.mesh.material.color.set(0x2fbf71);
        ring.mesh.material.opacity = 0.35;
        ring.core.material.color.set(0x7dff8a);
        ring.pillar.visible = false;
      } else if (i === this.nextIndex) {
        ring.mesh.material.color.set(0xffb020);
        ring.mesh.material.opacity = 0.9;
        ring.core.material.color.set(0xffe9a8);
        ring.pillar.visible = true;
      } else {
        ring.mesh.material.color.set(0xff8c2f);
        ring.mesh.material.opacity = 0.5;
        ring.core.material.color.set(0xffd23f);
        ring.pillar.visible = false;
      }
    });
  }

  // Returns the ring index just passed, or -1.
  checkPass(position) {
    if (this.nextIndex >= this.rings.length) return -1;
    const ring = this.rings[this.nextIndex];
    const dx = position.x - ring.spot.x;
    const dy = position.y - ring.spot.y;
    const dz = position.z - ring.spot.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist < CONFIG.ringRadius - 1) {
      ring.passed = true;
      const passed = this.nextIndex;
      this.nextIndex += 1;
      this.highlightNext();
      return passed;
    }
    return -1;
  }

  get nextRing() {
    return this.nextIndex < this.rings.length ? this.rings[this.nextIndex] : null;
  }

  get ringsLeft() {
    return this.rings.length - this.nextIndex;
  }

  get allPassed() {
    return this.nextIndex >= this.rings.length;
  }

  reset() {
    this.nextIndex = 0;
    this.rings.forEach((ring) => { ring.passed = false; });
    this.highlightNext();
  }

  // Mark the first n rings as already flown (used by screenshot presets).
  setProgress(passedCount) {
    this.rings.forEach((ring, i) => { ring.passed = i < passedCount; });
    this.nextIndex = Math.min(passedCount, this.rings.length);
    this.highlightNext();
  }

  // Pulse the next ring so it draws the eye.
  update(time) {
    const ring = this.nextRing;
    if (!ring) return;
    const pulse = 1 + Math.sin(time * 4) * 0.12;
    ring.mesh.scale.setScalar(pulse);
    ring.core.scale.setScalar(pulse);
  }
}
