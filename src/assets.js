import * as THREE from 'three';

const FILES = {
  floorShip: '/assets/textures/cc0-scifi/floor_ship.png',
  floorDesert: '/assets/textures/cc0-scifi/floor_desert.png',
  ceiling: '/assets/textures/cc0-scifi/ceiling.png',
  wall0: '/assets/textures/cc0-scifi/wall_ship_0.png',
  wall1: '/assets/textures/cc0-scifi/wall_ship_1.png',
  wall2: '/assets/textures/cc0-scifi/wall_ship_2.png',
  wall3: '/assets/textures/cc0-scifi/wall_ship_3.png',
  wall4: '/assets/textures/cc0-scifi/wall_ship_4.png',
  wall5: '/assets/textures/cc0-scifi/wall_ship_5.png',
  wall6: '/assets/textures/cc0-scifi/wall_ship_6.png',
  wall7: '/assets/textures/cc0-scifi/wall_ship_7.png',
  desert0: '/assets/textures/cc0-scifi/wall_desert_0.png',
  desert1: '/assets/textures/cc0-scifi/wall_desert_1.png',
  stalker: '/assets/sprites/stalker.png',
  spitter: '/assets/sprites/spitter.png',
  brute: '/assets/sprites/brute.png',
  archon: '/assets/sprites/archon.png',
};

export class AssetManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.textures = new Map();
    this.loader = new THREE.TextureLoader();
  }

  async load(onProgress = () => {}) {
    const entries = Object.entries(FILES);
    let loaded = 0;
    await Promise.all(entries.map(async ([name, url]) => {
      try {
        const texture = await this.loader.loadAsync(url);
        this.configure(texture, name);
        this.textures.set(name, texture);
      } catch (error) {
        console.warn(`Asset fallback used for ${name}`, error);
        this.textures.set(name, this.makeFallback(name));
      } finally {
        loaded += 1;
        onProgress(loaded / entries.length, name);
      }
    }));

    this.textures.set('civilian', this.makePixelCharacter('civilian'));
    this.textures.set('friendly', this.makePixelCharacter('friendly'));
    this.textures.set('target', this.makeIcon('target'));
    this.textures.set('health', this.makeIcon('health'));
    this.textures.set('time', this.makeIcon('time'));
    this.textures.set('ammo', this.makeIcon('ammo'));
    this.textures.set('flare', this.makeIcon('flare'));
  }

  get(name) { return this.textures.get(name) ?? this.makeFallback(name); }

  configure(texture, name) {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestMipmapNearestFilter;
    texture.generateMipmaps = !['stalker', 'spitter', 'brute', 'archon'].includes(name);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.needsUpdate = true;
  }

  makeFallback(name) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#261e1a';
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        ctx.fillStyle = (x + y) % 2 ? '#3b3029' : '#171311';
        ctx.fillRect(x * 8, y * 8, 8, 8);
      }
    }
    ctx.fillStyle = '#df7a23';
    ctx.font = '8px monospace';
    ctx.fillText(name.slice(0, 7).toUpperCase(), 3, 34);
    const texture = new THREE.CanvasTexture(canvas);
    this.configure(texture, name);
    return texture;
  }

  makePixelCharacter(kind) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.clearRect(0, 0, 64, 64);
    const suit = kind === 'friendly' ? '#7aa9a4' : '#d7ba7b';
    const trim = kind === 'friendly' ? '#304e56' : '#6d4f3d';
    x.fillStyle = '#c39575'; x.fillRect(25, 7, 14, 13);
    x.fillStyle = '#2d211e'; x.fillRect(24, 6, 16, 5);
    x.fillStyle = '#110d0b'; x.fillRect(28, 12, 2, 2); x.fillRect(35, 12, 2, 2);
    x.fillStyle = suit; x.fillRect(19, 20, 27, 25);
    x.fillStyle = trim; x.fillRect(19, 27, 27, 5); x.fillRect(28, 20, 8, 25);
    x.fillStyle = '#b48363'; x.fillRect(13, 22, 6, 25); x.fillRect(46, 22, 6, 25);
    x.fillStyle = trim; x.fillRect(19, 44, 11, 15); x.fillRect(35, 44, 11, 15);
    x.fillStyle = '#151312'; x.fillRect(17, 57, 14, 5); x.fillRect(35, 57, 14, 5);
    const texture = new THREE.CanvasTexture(c);
    this.configure(texture, kind);
    texture.generateMipmaps = false;
    return texture;
  }

  makeIcon(kind) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.clearRect(0, 0, 64, 64);
    if (kind === 'flare') {
      const g = x.createRadialGradient(32, 32, 1, 32, 32, 30);
      g.addColorStop(0, '#fff8bf'); g.addColorStop(.18, '#ff8a1e'); g.addColorStop(1, '#ff230000');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    } else if (kind === 'target') {
      x.strokeStyle = '#ffb11b'; x.lineWidth = 5;
      x.beginPath(); x.arc(32, 32, 22, 0, Math.PI * 2); x.stroke();
      x.beginPath(); x.arc(32, 32, 9, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#ff4b1b'; x.fillRect(29, 29, 6, 6);
    } else {
      x.fillStyle = kind === 'health' ? '#c63124' : kind === 'time' ? '#e8b32d' : '#6bb3c1';
      x.fillRect(10, 10, 44, 44);
      x.fillStyle = '#1c1713';
      if (kind === 'health') { x.fillRect(27, 17, 10, 30); x.fillRect(17, 27, 30, 10); }
      if (kind === 'time') { x.beginPath(); x.arc(32, 32, 15, 0, Math.PI * 2); x.strokeStyle = '#1c1713'; x.lineWidth = 5; x.stroke(); x.fillRect(30, 20, 4, 14); x.fillRect(30, 30, 12, 4); }
      if (kind === 'ammo') { x.fillRect(18, 18, 8, 30); x.fillRect(29, 14, 8, 34); x.fillRect(40, 20, 8, 28); }
    }
    const texture = new THREE.CanvasTexture(c);
    this.configure(texture, kind);
    texture.generateMipmaps = false;
    return texture;
  }
}
