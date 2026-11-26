// Sunreef Run world: bright sky, animated sea, low-poly islands with palms,
// a mesa island carrying Runway 09, drifting clouds and a lighthouse.
// heightAt(x, z) is the single source of truth for terrain height — the
// physics uses the same function that placed the meshes.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const C = CONFIG.colors;

function makeSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#2f8fd8');
  grad.addColorStop(0.55, '#7ec8f0');
  grad.addColorStop(0.8, '#cfeefb');
  grad.addColorStop(1, '#e8f7ff');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPalmTree() {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshPhongMaterial({ color: 0x8a5a33, flatShading: true });
  const leafMat = new THREE.MeshPhongMaterial({ color: 0x2f9e4f, flatShading: true });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.6, 7, 6),
    trunkMat,
  );
  trunk.position.y = 3.5;
  trunk.rotation.z = 0.12;
  tree.add(trunk);
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.5, 4), leafMat);
    const angle = (i / 5) * Math.PI * 2;
    leaf.position.set(Math.cos(angle) * 1.8, 7.4, Math.sin(angle) * 1.8);
    leaf.rotation.z = Math.cos(angle) * 1.1;
    leaf.rotation.x = -Math.sin(angle) * 1.1;
    tree.add(leaf);
  }
  const nut = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 6, 5),
    new THREE.MeshPhongMaterial({ color: 0x6b4a22, flatShading: true }),
  );
  nut.position.y = 6.9;
  tree.add(nut);
  return tree;
}

function buildCloud() {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshPhongMaterial({
    color: 0xffffff, flatShading: true, transparent: true, opacity: 0.92,
    emissive: 0xcfd8dd, emissiveIntensity: 0.45,
  });
  const puffs = [
    [0, 0, 0, 9], [-8, -1, 2, 6.5], [8, -1, -2, 7], [3, 2, 1, 6], [-4, 2, -3, 5.5],
  ];
  for (const [x, y, z, r] of puffs) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
    puff.position.set(x, y, z);
    puff.scale.y = 0.55;
    cloud.add(puff);
  }
  return cloud;
}

export class IslandWorld {
  constructor(scene) {
    this.scene = scene;
    this.clouds = [];
    this.seaMesh = null;
    this.seaBase = null;
    this.windsock = null;
    this.buildLights();
    this.buildSky();
    this.buildSea();
    this.buildIslands();
    this.buildRunway();
    this.buildClouds();
    this.buildLighthouse();
  }

  buildLights() {
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
    sun.position.set(600, 900, 400);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -260;
    sun.shadow.camera.right = 260;
    sun.shadow.camera.top = 260;
    sun.shadow.camera.bottom = -260;
    sun.shadow.camera.near = 100;
    sun.shadow.camera.far = 2600;
    sun.shadow.bias = -0.0004;
    this.sun = sun;
    this.scene.add(sun);
    this.scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x3d7a52, 1.15));
  }

  buildSky() {
    this.scene.background = makeSkyTexture();
    this.scene.fog = new THREE.Fog(0xcfe8f5, 900, 3400);
  }

  buildSea() {
    const geo = new THREE.PlaneGeometry(5200, 5200, 72, 72);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshPhongMaterial({
      color: C.sea, shininess: 90, specular: 0x99ccdd, flatShading: true,
    });
    this.seaMesh = new THREE.Mesh(geo, mat);
    this.seaMesh.position.y = 0;
    this.seaMesh.receiveShadow = true;
    this.seaBase = geo.attributes.position.array.slice();
    this.scene.add(this.seaMesh);
  }

  buildIslands() {
    for (const island of CONFIG.islands) {
      if (island.kind === 'mesa') {
        this.buildMesaIsland(island);
      } else {
        this.buildConeIsland(island);
      }
    }
  }

  buildMesaIsland(island) {
    const group = new THREE.Group();
    const rockMat = new THREE.MeshPhongMaterial({ color: C.rock, flatShading: true });
    const grassMat = new THREE.MeshPhongMaterial({ color: C.grass, flatShading: true });
    const sandMat = new THREE.MeshPhongMaterial({ color: C.sand, flatShading: true });

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(300, 420, 58, 24), rockMat,
    );
    base.position.y = 29;
    base.receiveShadow = true;
    base.castShadow = true;
    group.add(base);

    const top = new THREE.Mesh(new THREE.CircleGeometry(302, 24), grassMat);
    top.rotation.x = -Math.PI / 2;
    top.position.y = 58.2;
    top.receiveShadow = true;
    group.add(top);

    const beach = new THREE.Mesh(new THREE.CircleGeometry(430, 24), sandMat);
    beach.rotation.x = -Math.PI / 2;
    beach.position.y = 0.4;
    beach.receiveShadow = true;
    group.add(beach);

    // A green hill at the far end of the mesa, clear of the runway.
    const hill = new THREE.Mesh(new THREE.ConeGeometry(90, 42, 8), grassMat);
    hill.position.set(-140, 79, -120);
    hill.castShadow = true;
    group.add(hill);

    // Palms along the south beach.
    for (let i = 0; i < 6; i++) {
      const palm = buildPalmTree();
      const angle = -0.6 + i * 0.24;
      palm.position.set(Math.sin(angle) * 340, 0, Math.cos(angle) * 340);
      palm.rotation.y = i * 1.3;
      group.add(palm);
    }
    group.position.set(island.x, 0, island.z);
    this.scene.add(group);
  }

  buildConeIsland(island) {
    const group = new THREE.Group();
    const grassMat = new THREE.MeshPhongMaterial({
      color: island.kind === 'mountain' ? C.grassDark : C.grass, flatShading: true,
    });
    const sandMat = new THREE.MeshPhongMaterial({ color: C.sand, flatShading: true });

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(island.radius, island.height, 9), grassMat,
    );
    cone.position.y = island.height / 2;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    if (island.kind === 'mountain') {
      const snow = new THREE.Mesh(
        new THREE.ConeGeometry(island.radius * 0.3, island.height * 0.32, 9),
        new THREE.MeshPhongMaterial({ color: C.snow, flatShading: true }),
      );
      snow.position.y = island.height * 0.86;
      group.add(snow);
    }

    const beach = new THREE.Mesh(new THREE.CircleGeometry(island.radius * 1.1, 18), sandMat);
    beach.rotation.x = -Math.PI / 2;
    beach.position.y = 0.4;
    beach.receiveShadow = true;
    group.add(beach);

    const palms = island.kind === 'mountain' ? 3 : 5;
    for (let i = 0; i < palms; i++) {
      const palm = buildPalmTree();
      const angle = (i / palms) * Math.PI * 2 + island.x * 0.01;
      palm.position.set(
        Math.cos(angle) * island.radius * 0.95, 0,
        Math.sin(angle) * island.radius * 0.95,
      );
      palm.rotation.y = angle * 2;
      group.add(palm);
    }
    group.position.set(island.x, 0, island.z);
    this.scene.add(group);
  }

  buildRunway() {
    const r = CONFIG.runway;
    const group = new THREE.Group();
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(r.width, 1, r.length),
      new THREE.MeshPhongMaterial({ color: C.runway, flatShading: true }),
    );
    strip.position.set(r.centerX, r.topY + 0.5, r.centerZ);
    strip.receiveShadow = true;
    group.add(strip);

    // Centreline dashes and threshold bars.
    const markMat = new THREE.MeshBasicMaterial({ color: C.marking });
    for (let z = r.southZ + 24; z >= r.northZ + 14; z -= 24) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 10), markMat);
      dash.position.set(r.centerX, r.topY + 1.1, z);
      group.add(dash);
    }
    for (const zEdge of [r.southZ + 8, r.northZ - 8]) {
      for (let x = -8; x <= 8; x += 4) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 8), markMat);
        bar.position.set(r.centerX + x, r.topY + 1.1, zEdge);
        group.add(bar);
      }
    }

    // Edge lights: small amber posts along both sides.
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xffb020 });
    for (let z = r.southZ + 10; z >= r.northZ - 10; z -= 32) {
      for (const x of [r.centerX - r.width / 2 - 2, r.centerX + r.width / 2 + 2]) {
        const post = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 5), lightMat);
        post.position.set(x, r.topY + 1.6, z);
        group.add(post);
      }
    }

    // Windsock beside the threshold.
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 12, 6),
      new THREE.MeshPhongMaterial({ color: 0xdddddd, flatShading: true }),
    );
    pole.position.set(r.centerX + 20, r.topY + 6, r.southZ - 14);
    group.add(pole);
    this.windsock = new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 6, 8),
      new THREE.MeshPhongMaterial({ color: 0xff7b24, flatShading: true }),
    );
    this.windsock.rotation.z = Math.PI / 2;
    this.windsock.position.set(r.centerX + 17, r.topY + 11.4, r.southZ - 14);
    group.add(this.windsock);

    // Control tower and two hangars near the north end.
    const tower = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(8, 26, 8),
      new THREE.MeshPhongMaterial({ color: 0xf0ead8, flatShading: true }),
    );
    shaft.position.y = 13;
    shaft.castShadow = true;
    tower.add(shaft);
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(12, 6, 12),
      new THREE.MeshPhongMaterial({ color: 0x1d4e89, flatShading: true }),
    );
    cab.position.y = 29;
    tower.add(cab);
    tower.position.set(r.centerX + 34, r.topY, r.northZ + 30);
    group.add(tower);

    const hangarMat = new THREE.MeshPhongMaterial({ color: 0xe8e2d0, flatShading: true });
    for (const dz of [60, 92]) {
      const hangar = new THREE.Mesh(new THREE.BoxGeometry(26, 12, 18), hangarMat);
      hangar.position.set(r.centerX - 36, r.topY + 6, r.northZ + dz);
      hangar.castShadow = true;
      group.add(hangar);
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(28, 1.6, 20),
        new THREE.MeshPhongMaterial({ color: C.accentTeal, flatShading: true }),
      );
      roof.position.set(r.centerX - 36, r.topY + 12.8, r.northZ + dz);
      group.add(roof);
    }

    this.scene.add(group);
  }

  buildClouds() {
    const spots = [
      [-500, 260, -200], [300, 300, 500], [900, 280, -700], [-900, 320, 600],
      [100, 340, -1100], [-300, 260, 1100], [1200, 300, 300], [-1200, 280, -500],
      [600, 330, -1200], [-600, 300, -900], [1500, 280, -100], [200, 260, 1400],
      [-1400, 320, 100], [800, 360, 900],
    ];
    for (const [x, y, z] of spots) {
      const cloud = buildCloud();
      cloud.position.set(x, y, z);
      const s = 0.8 + ((x * 7 + z * 13) % 10) / 25;
      cloud.scale.setScalar(Math.max(0.7, s));
      this.scene.add(cloud);
      this.clouds.push(cloud);
    }
  }

  buildLighthouse() {
    const group = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(4, 6, 26, 10),
      new THREE.MeshPhongMaterial({ color: 0xfff4e0, flatShading: true }),
    );
    shaft.position.y = 13;
    shaft.castShadow = true;
    group.add(shaft);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.4, 4, 10),
      new THREE.MeshPhongMaterial({ color: 0xe14b32, flatShading: true }),
    );
    band.position.y = 18;
    group.add(band);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(3, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8 }),
    );
    lamp.position.y = 28;
    group.add(lamp);
    // On the cone island at (-700, 200), near its summit.
    group.position.set(-700, 88, 200);
    this.scene.add(group);
  }

  // Analytic terrain height: mesa top is flat, cones fall off smoothly.
  heightAt(x, z) {
    let h = 0;
    for (const island of CONFIG.islands) {
      const dx = x - island.x;
      const dz = z - island.z;
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d >= island.radius) continue;
      if (island.kind === 'mesa') {
        if (d < 300) h = Math.max(h, island.height);
        else h = Math.max(h, island.height * (1 - (d - 300) / 120));
      } else {
        const t = 0.5 + 0.5 * Math.cos((Math.PI * d) / island.radius);
        h = Math.max(h, island.height * t);
      }
    }
    return h;
  }

  isOnRunway(x, z) {
    const r = CONFIG.runway;
    return (
      Math.abs(x - r.centerX) <= r.width / 2 + 1 &&
      z <= r.southZ + 1 && z >= r.northZ - 1
    );
  }

  update(dt, time) {
    // Gentle sea swell.
    const pos = this.seaMesh.geometry.attributes.position;
    const arr = pos.array;
    const base = this.seaBase;
    for (let i = 0; i < arr.length; i += 3) {
      const bx = base[i];
      const bz = base[i + 2];
      arr[i + 1] = Math.sin(bx * 0.012 + time * 0.9) * 0.7
        + Math.cos(bz * 0.01 + time * 0.7) * 0.7;
    }
    pos.needsUpdate = true;
    // Clouds drift east, slowly.
    for (const cloud of this.clouds) {
      cloud.position.x += dt * 2.2;
      if (cloud.position.x > 1700) cloud.position.x = -1700;
    }
    // Windsock swings gently.
    if (this.windsock) this.windsock.rotation.y = Math.sin(time * 0.8) * 0.35;
    // Keep the shadow camera centred near the action.
    this.sun.target.position.set(0, 0, -200);
    this.sun.target.updateMatrixWorld();
  }
}
