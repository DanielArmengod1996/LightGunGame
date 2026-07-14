import * as THREE from 'three';
import { STAGES } from './config.js';

export class Environment {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.root = new THREE.Group();
    this.root.name = 'Facility 13 environment';
    this.scene.add(this.root);
    this.animated = [];
    this.flickerLights = [];
    this.impactMarks = [];
    this.zoneLights = [];
    this.buildLighting();
    this.buildZones();
  }

  buildLighting() {
    const ambient = new THREE.HemisphereLight(0x6b7890, 0x1b0905, 1.25);
    this.scene.add(ambient);
    this.keyLight = new THREE.DirectionalLight(0xff9a55, 2.4);
    this.keyLight.position.set(-4, 10, 6);
    this.scene.add(this.keyLight);
  }

  material(textureName, tint = 0xffffff, repeat = [1, 1], emissive = 0x000000) {
    const map = this.assets.get(textureName).clone();
    map.repeat.set(repeat[0], repeat[1]);
    map.needsUpdate = true;
    return new THREE.MeshLambertMaterial({ map, color: tint, emissive, emissiveIntensity: emissive ? .35 : 0 });
  }

  box(parent, size, position, material, rotation = [0, 0, 0]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.receiveShadow = false;
    mesh.castShadow = false;
    parent.add(mesh);
    return mesh;
  }

  cylinder(parent, radius, height, position, material, segments = 8) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), material);
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  }

  buildZones() {
    STAGES.forEach((stage, index) => {
      const group = new THREE.Group();
      group.name = stage.title;
      const [fx, fy, fz] = stage.from;
      const [tx, ty, tz] = stage.to;
      const centerX = (fx + tx) / 2;
      const centerY = (fy + ty) / 2 - 3.25;
      const centerZ = (fz + tz) / 2;
      const length = Math.abs(tz - fz) + 20;
      if (stage.environment !== 'elevator') this.buildCorridorShell(group, stage, centerX, centerY, centerZ, length, index);
      this.decorate(group, stage, { x: centerX, y: centerY, z: centerZ, length, index });
      this.root.add(group);
    });
  }

  buildCorridorShell(group, stage, x, y, z, length, index) {
    const exterior = stage.environment === 'exterior';
    const temple = ['temple', 'boss'].includes(stage.environment);
    const floorTexture = exterior ? 'floorDesert' : 'floorShip';
    const wallTexture = exterior ? 'desert0' : temple ? 'wall7' : `wall${index % 7}`;
    const floorTint = exterior ? 0x8a4a35 : temple ? 0x4d3431 : 0x6c6962;
    const wallTint = temple ? 0x5a2522 : exterior ? 0x70382d : 0x6b625d;
    this.box(group, [25, .8, length], [x, y, z], this.material(floorTexture, floorTint, [4, Math.max(1, length / 12)]));
    this.box(group, [1.1, 8, length], [x - 12.5, y + 4.2, z], this.material(wallTexture, wallTint, [1, Math.max(1, length / 10)]));
    this.box(group, [1.1, 8, length], [x + 12.5, y + 4.2, z], this.material(wallTexture, wallTint, [1, Math.max(1, length / 10)]));
    if (!exterior && stage.environment !== 'reactor' && stage.environment !== 'boss') {
      this.box(group, [25, .65, length], [x, y + 8.2, z], this.material('ceiling', 0x48433f, [4, Math.max(1, length / 12)]));
    }
    for (let offset = -length / 2 + 6; offset < length / 2; offset += 12) {
      const ribMat = new THREE.MeshLambertMaterial({ color: temple ? 0x351716 : 0x312b28 });
      this.box(group, [1.2, 7.8, .65], [x - 11.7, y + 4.1, z + offset], ribMat);
      this.box(group, [1.2, 7.8, .65], [x + 11.7, y + 4.1, z + offset], ribMat);
      if (!exterior) this.box(group, [24, .8, .65], [x, y + 7.6, z + offset], ribMat);
    }
  }

  decorate(group, stage, area) {
    const { x, y, z, length } = area;
    const metal = new THREE.MeshLambertMaterial({ color: 0x302b27 });
    const dark = new THREE.MeshLambertMaterial({ color: 0x161311 });
    const rust = new THREE.MeshLambertMaterial({ color: 0x71321f });
    const glow = (color) => new THREE.MeshBasicMaterial({ color });

    if (stage.environment === 'exterior') {
      // Keep the first combat stop readable: low barricades sit beside the rail
      // instead of placing a tall block directly through the camera path.
      for (const side of [-1, 1]) {
        this.box(
          group,
          [5.2, 2.15, 2.2],
          [x + side * 6.6, y + 1.08, z - length * .2 + side * 1.8],
          this.material('desert1', 0x6a3025),
        );
      }
      this.box(group, [4.4, 1.25, 1.7], [x, y + .63, z - length * .2 - 1], this.material('desert1', 0x603025));
      this.box(group, [16, 1.4, 2], [x, y + 6.5, stage.to[2] - 5], rust);
      this.addLight(group, [x, y + 6, stage.to[2] - 3], 0xff3b18, 3, 19, true);
    }

    if (stage.environment === 'checkpoint') {
      for (const side of [-1, 1]) {
        this.box(group, [5, 3.1, 3], [x + side * 6.5, y + 1.7, z], this.material('wall2', 0x55616b));
        this.box(group, [2.3, 1.4, .2], [x + side * 6.5, y + 2.2, z - 1.6], glow(side > 0 ? 0x8d2516 : 0x1c6b75));
      }
      this.addDoor(group, x, y, stage.to[2] - 4, 0xd44b20);
    }

    if (stage.environment === 'labs') {
      for (let offset = -length * .3; offset <= length * .3; offset += 14) {
        this.box(group, [5.5, 1.3, 2.3], [x - 7.5, y + 1.1, z + offset], metal);
        this.box(group, [5.5, 2.4, .2], [x - 7.5, y + 3.1, z + offset - 1.2], new THREE.MeshBasicMaterial({ color: 0x43785d, transparent: true, opacity: .65 }));
        this.cylinder(group, .9, 3.5, [x + 7.4, y + 2.1, z + offset], new THREE.MeshLambertMaterial({ color: 0x47605c, transparent: true, opacity: .7 }), 8);
      }
      this.addLight(group, [x, y + 6.5, z], 0x62c48c, 2.5, 22, true);
    }

    if (stage.environment === 'waste') {
      const toxicMat = new THREE.MeshBasicMaterial({ color: 0x93d719, transparent: true, opacity: .72 });
      const pool = this.box(group, [8, .12, length * .72], [x - 6.5, y + .55, z], toxicMat);
      this.animated.push({ type: 'toxic', mesh: pool, phase: Math.random() * 4 });
      this.box(group, [7, .5, length], [x + 4.2, y + .75, z], metal);
      for (let offset = -length * .35; offset < length * .35; offset += 11) {
        this.cylinder(group, .48, 9, [x + 8, y + 4, z + offset], rust, 8).rotation.x = Math.PI / 2;
      }
      this.addLight(group, [x - 3, y + 5, z], 0xb8ff23, 3.4, 28, false);
    }

    if (stage.environment === 'tunnels') {
      for (let offset = -length * .4; offset < length * .4; offset += 9) {
        const pipe = this.cylinder(group, .38, 11, [x - 8, y + 6.5, z + offset], rust, 7);
        pipe.rotation.z = Math.PI / 2;
        this.box(group, [3.5, .25, 2.2], [x + 7, y + 6.7, z + offset], dark);
      }
      this.addLight(group, [x, y + 5.8, z - 8], 0xd64b20, 2.1, 15, true);
    }

    if (stage.environment === 'reactor') {
      for (const side of [-1, 1]) {
        const core = this.cylinder(group, 3.2, 13, [x + side * 8, y + 5.5, z - 8], metal, 10);
        const coreGlow = this.cylinder(group, 2.15, 13.2, [x + side * 8, y + 5.5, z - 8], new THREE.MeshBasicMaterial({ color: 0xf15a16, wireframe: true }), 10);
        this.animated.push({ type: 'reactor', mesh: coreGlow, phase: side });
        core.rotation.y = side * .2;
      }
      this.addLight(group, [x, y + 7, z - 10], 0xff6a17, 5, 38, true);
    }

    if (stage.environment === 'elevator') {
      const platformY = 3.2;
      this.box(group, [18, 1, 18], [x, platformY, z], this.material('floorShip', 0x665d56, [3, 3]));
      for (const sideX of [-10, 10]) this.box(group, [1, 32, 20], [sideX, 12, z], this.material('wall4', 0x403a38, [2, 5]));
      for (const sideZ of [-10, 10]) this.box(group, [20, 32, 1], [0, 12, z + sideZ], this.material('wall4', 0x403a38, [2, 5]));
      for (let yy = 0; yy < 26; yy += 5) this.box(group, [18, .3, .3], [0, yy, z - 9.3], rust);
      this.addLight(group, [0, 12, z], 0xbc2517, 4, 25, true);
    }

    if (stage.environment === 'temple' || stage.environment === 'boss') {
      const count = stage.environment === 'boss' ? 10 : 6;
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2;
        const px = x + Math.sin(angle) * 10;
        const pz = stage.environment === 'boss' ? stage.to[2] - 18 + Math.cos(angle) * 10 : z + (i - count / 2) * 10;
        this.cylinder(group, 1.2, 9, [px, y + 4.5, pz], this.material('wall7', 0x4b2523), 7);
        const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.assets.get('flare'), color: 0xff5d17, transparent: true, depthWrite: false }));
        flame.position.set(px, y + 4.3, pz - 1.1); flame.scale.set(1.5, 1.5, 1.5); group.add(flame);
        this.animated.push({ type: 'flame', mesh: flame, phase: i });
      }
      this.addDoor(group, x, y, stage.to[2] - 5, 0xb21d12, true);
      this.addLight(group, [x, y + 6, stage.to[2] - 14], 0xe64618, 4.5, 34, true);
    }
  }

  addDoor(group, x, y, z, color, arch = false) {
    const frame = new THREE.MeshLambertMaterial({ color: arch ? 0x4c201e : 0x332b28 });
    const glow = new THREE.MeshBasicMaterial({ color });
    this.box(group, [2, 8, 2], [x - 5.5, y + 4, z], frame);
    this.box(group, [2, 8, 2], [x + 5.5, y + 4, z], frame);
    this.box(group, [13, 1.6, 2], [x, y + 7.3, z], frame);
    this.box(group, [9, 6, .5], [x, y + 3.2, z + .5], this.material(arch ? 'wall7' : 'wall3', 0x4c3730));
    this.box(group, [7.6, .22, .65], [x, y + 6.5, z - .1], glow);
  }

  addLight(group, position, color, intensity, distance, flicker) {
    const light = new THREE.PointLight(color, intensity, distance, 1.8);
    light.position.set(...position); group.add(light);
    this.zoneLights.push(light);
    if (flicker) this.flickerLights.push({ light, base: intensity, phase: Math.random() * 9 });
    return light;
  }

  setStage(index) {
    const stage = STAGES[index];
    this.scene.fog.color.set(stage.palette).multiplyScalar(.22);
    this.keyLight.color.set(stage.palette).lerp(new THREE.Color(0xffb172), .45);
    this.keyLight.intensity = stage.blackout ? .42 : 2.4;
  }

  addImpact(point, normal = new THREE.Vector3(0, 0, 1)) {
    const mark = new THREE.Mesh(
      new THREE.PlaneGeometry(.24, .24),
      new THREE.MeshBasicMaterial({ color: 0x120b07, transparent: true, opacity: .8, depthWrite: false }),
    );
    mark.position.copy(point).addScaledVector(normal, .012);
    mark.lookAt(point.clone().add(normal));
    this.scene.add(mark);
    this.impactMarks.push(mark);
    if (this.impactMarks.length > 35) {
      const old = this.impactMarks.shift(); this.scene.remove(old); old.geometry.dispose(); old.material.dispose();
    }
  }

  update(time) {
    this.animated.forEach((item) => {
      if (item.type === 'toxic') item.mesh.material.opacity = .58 + Math.sin(time * 2 + item.phase) * .12;
      if (item.type === 'reactor') { item.mesh.rotation.y = time * .12 * item.phase; item.mesh.material.color.setHSL(.06, 1, .45 + Math.sin(time * 3 + item.phase) * .12); }
      if (item.type === 'flame') { const s = 1.25 + Math.sin(time * 9 + item.phase) * .28; item.mesh.scale.set(s, s * 1.2, s); item.mesh.material.opacity = .75 + Math.random() * .25; }
    });
    this.flickerLights.forEach(({ light, base, phase }) => { light.intensity = base * (.78 + Math.sin(time * 13 + phase) * .13 + Math.random() * .12); });
  }
}
