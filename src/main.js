import * as THREE from 'three';
import { INTERNAL_WIDTH, INTERNAL_HEIGHT, STAGES } from './config.js';
import { GameState } from './game-state.js';
import { AssetManager } from './assets.js';
import { AudioSystem } from './audio.js';
import { Interface } from './ui.js';
import { Environment } from './environment.js';
import { EncounterController } from './encounters.js';
import { RailController } from './rail.js';
import { ShootingSystem } from './shooting.js';

const canvas = document.querySelector('#game-canvas');
const viewport = document.querySelector('#viewport');
const state = new GameState();
const audio = new AudioSystem();
const ui = new Interface(state);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(INTERNAL_WIDTH, INTERNAL_HEIGHT, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ReinhardToneMapping;
renderer.toneMappingExposure = 1.25;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x130806);
scene.fog = new THREE.FogExp2(0x2b100b, .022);

const camera = new THREE.PerspectiveCamera(67, INTERNAL_WIDTH / INTERNAL_HEIGHT, .1, 130);
camera.position.set(0, 3.2, 16);
scene.add(camera);

const assets = new AssetManager(renderer);
await assets.load((progress, name) => ui.setLoading(progress, name));

const environment = new Environment(scene, assets);
const encounters = new EncounterController({ scene, camera, assets, state, audio, ui });
const rail = new RailController(camera, state, encounters, environment);
encounters.setRail(rail);
const shooting = new ShootingSystem({ canvas, viewport, scene, camera, state, audio, ui, rail, environment, encounters });

rail.addEventListener('stage', (event) => {
  ui.stage(event.detail.index);
  audio.setIntensity(.25 + event.detail.index / STAGES.length * .65);
});
rail.addEventListener('hold', () => audio.setIntensity(1));

function start(difficulty = state.difficultyKey) {
  // Audio resume may be deferred by a browser running the tab in the background;
  // mission state must never wait on that permission/state transition.
  audio.init().catch((error) => console.warn('Audio resume deferred', error));
  state.setDifficulty(difficulty);
  encounters.reset(); shooting.reset(); state.start(); rail.reset();
  ui.showGame(); ui.stage(0); audio.setIntensity(.35);
}

function pause() {
  if (state.status === 'playing') { state.pause(); ui.showPause(); }
}

function resume() {
  if (state.status === 'paused') { state.resume(); ui.hidePause(); audio.init(); }
}

function title() {
  encounters.reset(); shooting.reset(); state.status = 'title'; ui.showTitle(); audio.setIntensity(.12);
}

ui.bindControls({
  start,
  pause,
  resume,
  restart: () => start(state.difficultyKey),
  title,
  mute: () => audio.toggleMute(),
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.status === 'playing') pause();
});

ui.ready();
rail.reset();
state.status = 'title';

const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, clock.getDelta());
  const time = clock.elapsedTime;
  if (state.status === 'playing') {
    state.update(dt);
    encounters.update(dt, time);
    rail.update(dt);
    shooting.update(dt);
  }
  environment.update(time);
  renderer.render(scene, camera);
}
frame();

// Exposed only for lightweight smoke tests and manual debugging.
window.__FACILITY13__ = { state, scene, camera, start, pause, resume, encounters, rail };
