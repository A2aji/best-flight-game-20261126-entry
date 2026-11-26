// The Sunreef Run aircraft: a cheerful low-poly island hopper built from
// primitives — white fuselage, coral wings, teal tail, glass canopy, a
// spinning propeller with a blur disc, wingtip lights and fixed gear.
// Nothing here is a box pretending to be a plane: every part is shaped.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const C = CONFIG.colors;

export class Aircraft {
  constructor(scene) {
    this.group = new THREE.Group();
    this.propeller = null;
    this.buildFuselage();
    this.buildWings();
    this.buildTail();
    this.buildPropeller();
    this.buildGear();
    this.buildLights();
    this.group.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = false;
      }
    });
    // Slightly larger than life so the plane reads clearly in the chase view.
    this.group.scale.setScalar(1.25);
    scene.add(this.group);
  }

  buildFuselage() {
    const bodyMat = new THREE.MeshPhongMaterial({ color: C.fuselage, flatShading: true, shininess: 60 });
    const stripeMat = new THREE.MeshPhongMaterial({ color: C.accentTeal, flatShading: true });
    const noseMat = new THREE.MeshPhongMaterial({ color: C.wingCoral, flatShading: true });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 4.4, 10), bodyMat);
    body.rotation.x = Math.PI / 2;
    this.group.add(body);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 10), noseMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -2.75;
    this.group.add(nose);

    const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.2, 10), bodyMat);
    tailCone.rotation.x = Math.PI / 2;
    tailCone.position.z = 2.8;
    this.group.add(tailCone);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, 3.4), stripeMat);
    stripe.position.set(0, -0.12, -0.2);
    this.group.add(stripe);

    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhongMaterial({
        color: C.canopy, shininess: 120, specular: 0xbbddff, transparent: true, opacity: 0.92,
      }),
    );
    canopy.scale.set(0.9, 0.85, 1.7);
    canopy.position.set(0, 0.42, -0.9);
    this.group.add(canopy);
  }

  buildWings() {
    const wingMat = new THREE.MeshPhongMaterial({ color: C.wingCoral, flatShading: true });
    const main = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 1.7), wingMat);
    main.position.set(0, -0.05, -0.5);
    this.group.add(main);
    // Slight dihedral: tip panels angled up.
    for (const side of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 1.4), wingMat);
      tip.position.set(side * 4.3, 0.22, -0.5);
      tip.rotation.z = side * -0.18;
      this.group.add(tip);
    }
  }

  buildTail() {
    const tailMat = new THREE.MeshPhongMaterial({ color: C.accentTeal, flatShading: true });
    const stab = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 1.0), tailMat);
    stab.position.set(0, 0.12, 2.9);
    this.group.add(stab);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 1.1), tailMat);
    fin.position.set(0, 0.7, 2.9);
    fin.rotation.x = -0.25;
    this.group.add(fin);
  }

  buildPropeller() {
    this.propeller = new THREE.Group();
    const hub = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.5, 8),
      new THREE.MeshPhongMaterial({ color: 0x333333, flatShading: true }),
    );
    hub.rotation.x = -Math.PI / 2;
    this.propeller.add(hub);
    const bladeMat = new THREE.MeshPhongMaterial({ color: 0x222222, flatShading: true });
    for (const angle of [0, Math.PI]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.4, 0.08), bladeMat);
      blade.rotation.z = angle;
      this.propeller.add(blade);
      const tip = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.4, 0.09),
        new THREE.MeshPhongMaterial({ color: 0xffd23f, flatShading: true }),
      );
      tip.position.set(Math.sin(angle) * 1.05, Math.cos(angle) * 1.05, 0);
      tip.rotation.z = angle;
      this.propeller.add(tip);
    }
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.35, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.08, side: THREE.DoubleSide,
      }),
    );
    this.propeller.add(disc);
    this.propeller.position.z = -3.35;
    this.group.add(this.propeller);
  }

  buildGear() {
    const strutMat = new THREE.MeshPhongMaterial({ color: 0x444444, flatShading: true });
    const wheelMat = new THREE.MeshPhongMaterial({ color: 0x1a1a1a, flatShading: true });
    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6), strutMat);
      strut.position.set(side * 0.8, -0.85, -0.6);
      this.group.add(strut);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 0.8, -1.28, -0.6);
      this.group.add(wheel);
    }
    const tailWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 8), wheelMat);
    tailWheel.rotation.z = Math.PI / 2;
    tailWheel.position.set(0, -0.62, 2.7);
    this.group.add(tailWheel);
  }

  buildLights() {
    const left = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xff2222 }),
    );
    left.position.set(-5.05, 0.05, -0.5);
    this.group.add(left);
    const right = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0x22ff66 }),
    );
    right.position.set(5.05, 0.05, -0.5);
    this.group.add(right);
  }

  // Pose the mesh from the flight state; the propeller spins with throttle.
  // Rotation order is yaw, then pitch, then roll, so the mesh's forward
  // matches the physics forward vector exactly.
  update(state, dt) {
    this.group.position.copy(state.position);
    this.group.rotation.set(0, 0, 0);
    this.group.rotateY(-state.heading);
    this.group.rotateX(state.pitch);
    this.group.rotateZ(-state.roll);
    if (this.propeller) {
      this.propeller.rotation.z += dt * (4 + state.throttle * 42);
    }
  }
}
