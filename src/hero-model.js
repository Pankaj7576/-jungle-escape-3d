import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const HERO_MODEL_PATH = '/models/character_black_suit_rigged.glb';
export const HERO_TARGET_HEIGHT = 2.02;

/** Load the locally bundled GLB so the Android game does not need a model CDN. */
export function loadHeroModel(path = HERO_MODEL_PATH) {
  return new Promise((resolve, reject) => {
    new GLTFLoader().load(path, resolve, undefined, reject);
  });
}

/** Normalize a character to a predictable height and place its feet at y=0. */
export function fitHeroModel(model, targetHeight = HERO_TARGET_HEIGHT) {
  if (!model || typeof model.updateMatrixWorld !== 'function') {
    throw new TypeError('A Three.js model is required');
  }
  if (!Number.isFinite(targetHeight) || targetHeight <= 0) {
    throw new RangeError('targetHeight must be a positive finite number');
  }

  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  if (bounds.isEmpty()) throw new Error('Hero model has no visible geometry');

  const size = bounds.getSize(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y <= 1e-6) {
    throw new Error('Hero model has an invalid height');
  }

  const center = bounds.getCenter(new THREE.Vector3());
  const scale = targetHeight / size.y;
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  model.rotation.y = Math.PI;
  model.updateMatrixWorld(true);
  return model;
}

/**
 * Convert independently exported limb meshes into lightweight animation
 * pivots. Their geometry stays in the same world position before animation.
 */
function createTopPivot(model, nodeName) {
  const node = model.getObjectByName(nodeName);
  if (!node?.isMesh || !node.parent) return null;

  const parent = node.parent;
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(node);
  if (bounds.isEmpty()) return null;

  const worldPivot = new THREE.Vector3(
    (bounds.min.x + bounds.max.x) * 0.5,
    bounds.max.y,
    (bounds.min.z + bounds.max.z) * 0.5
  );
  parent.updateWorldMatrix(true, false);
  const localPivot = parent.worldToLocal(worldPivot.clone());
  const originalPosition = node.position.clone();

  const pivot = new THREE.Group();
  pivot.name = nodeName + '_motion_pivot';
  pivot.position.copy(localPivot);
  parent.add(pivot);
  parent.remove(node);
  node.position.copy(originalPosition).sub(localPivot);
  pivot.add(node);
  model.updateMatrixWorld(true);
  return pivot;
}

export function createHeroRig(model) {
  if (!model || typeof model.getObjectByName !== 'function') return null;
  return {
    model,
    basePosition: model.position.clone(),
    baseRotation: model.rotation.clone(),
    leftArm: createTopPivot(model, 'left_upper_sleeve'),
    leftForearm: createTopPivot(model, 'left_elbow'),
    rightArm: createTopPivot(model, 'right_upper_sleeve'),
    rightForearm: createTopPivot(model, 'right_elbow'),
    leftThigh: createTopPivot(model, 'left_thigh'),
    leftShin: createTopPivot(model, 'left_lower_leg'),
    rightThigh: createTopPivot(model, 'right_thigh'),
    rightShin: createTopPivot(model, 'right_lower_leg')
  };
}

function rotatePivot(pivot, angle) {
  if (pivot) pivot.rotation.x = angle;
}

/** Procedural run/jump/slide motion for this GLB, which contains no clips. */
export function updateHeroRig(rig, { state = 'run', phase = 0, speed = 1 } = {}) {
  if (!rig) return;

  const pace = Math.min(1.35, Math.max(0.7, Number(speed) || 1));
  const running = state === 'run';
  const sliding = state === 'slide';
  const jumping = state === 'jump';
  const swing = running ? Math.sin(phase) * 0.62 * pace : 0;

  rotatePivot(rig.leftThigh, sliding ? 0.72 : jumping ? -0.42 : swing);
  rotatePivot(rig.rightThigh, sliding ? 0.72 : jumping ? -0.42 : -swing);
  rotatePivot(rig.leftShin, sliding ? -0.55 : jumping ? 0.78 : Math.max(0, -Math.cos(phase)) * 0.68);
  rotatePivot(rig.rightShin, sliding ? -0.55 : jumping ? 0.78 : Math.max(0, Math.cos(phase)) * 0.68);
  rotatePivot(rig.leftArm, sliding ? -0.72 : jumping ? 0.72 : -swing * 0.68);
  rotatePivot(rig.rightArm, sliding ? -0.72 : jumping ? 0.72 : swing * 0.68);
  rotatePivot(rig.leftForearm, sliding ? -0.48 : running ? -0.16 - Math.max(0, Math.sin(phase)) * 0.2 : -0.18);
  rotatePivot(rig.rightForearm, sliding ? -0.48 : running ? -0.16 - Math.max(0, -Math.sin(phase)) * 0.2 : -0.18);

  rig.model.rotation.x = rig.baseRotation.x + (sliding ? 0.3 : jumping ? -0.04 : 0);
  rig.model.rotation.z = rig.baseRotation.z + (running ? Math.sin(phase * 0.5) * 0.018 : 0);
  rig.model.position.y = rig.basePosition.y +
    (sliding ? -0.16 : jumping ? 0.045 : running ? Math.abs(Math.sin(phase * 2)) * 0.022 : 0);
}
