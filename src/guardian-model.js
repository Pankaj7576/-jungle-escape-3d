import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

export const GUARDIAN_MODEL_PATH = '/models/unity_guardian_ape.fbx';
export const GUARDIAN_TARGET_HEIGHT = 2.55;

const CLIP_MATCHERS = Object.freeze({
  idle: /idle|stand/i,
  run: /run|chase|walk/i,
  roar: /roar|attack/i,
  catch: /catch|grab|capture/i,
  fall: /fall|death/i
});

const LOOPING_STATES = new Set(['idle', 'run']);
const FALLBACK_STATES = Object.freeze({
  idle: ['run'],
  run: ['idle'],
  roar: ['catch', 'run', 'idle'],
  catch: ['roar', 'run', 'idle'],
  fall: ['catch', 'run', 'idle']
});

export function loadGuardianModel(path = GUARDIAN_MODEL_PATH) {
  return new FBXLoader().loadAsync(path);
}

export function selectGuardianClip(clips, state) {
  const matcher = CLIP_MATCHERS[state];
  if (!matcher || !Array.isArray(clips)) return null;
  return clips.find(clip => matcher.test(String(clip?.name ?? ''))) ?? null;
}

/** Remove only armature/root translation so gameplay owns the chase position. */
export function createInPlaceGuardianClip(sourceClip) {
  if (!sourceClip || typeof sourceClip.clone !== 'function' || !Array.isArray(sourceClip.tracks)) {
    throw new TypeError('A valid Three.js animation clip is required');
  }

  const clip = sourceClip.clone();
  clip.tracks = clip.tracks.filter(track => {
    const name = String(track?.name ?? '');
    const separator = name.lastIndexOf('.');
    if (separator < 0 || name.slice(separator + 1).toLowerCase() !== 'position') return true;

    const nodePath = name.slice(0, separator);
    if (!nodePath) return false;
    const pathParts = nodePath.split(/[|/:.]/).filter(Boolean);
    const isRootMotionNode = pathParts.some(part =>
      /^(?:mixamorig)?(?:root|armature|hips|pelvis)$/i.test(part)
    );
    return !isRootMotionNode;
  });
  return clip;
}

/** Normalize the original ape to a known height, ground its feet, and retain its authored materials. */
export function prepareGuardianModel(root, targetHeight = GUARDIAN_TARGET_HEIGHT, yaw = Math.PI) {
  if (!root || typeof root.traverse !== 'function' || typeof root.updateMatrixWorld !== 'function') {
    throw new TypeError('A Three.js guardian model is required');
  }
  if (!Number.isFinite(targetHeight) || targetHeight <= 0) {
    throw new RangeError('targetHeight must be a positive finite number');
  }
  if (!Number.isFinite(yaw)) {
    throw new RangeError('yaw must be a finite number');
  }

  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  if (bounds.isEmpty()) throw new Error('Guardian model has no visible geometry');

  const size = bounds.getSize(new THREE.Vector3());
  if (!Number.isFinite(size.y) || size.y <= 1e-6) {
    throw new Error('Guardian model has an invalid height');
  }

  const center = bounds.getCenter(new THREE.Vector3());
  const scale = targetHeight / size.y;
  root.scale.setScalar(scale);
  root.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  root.rotation.y = yaw;

  root.traverse(node => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = false;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      if (material && Number.isFinite(material.roughness)) {
        material.roughness = Math.max(material.roughness, 0.72);
      }
    }
  });
  root.updateMatrixWorld(true);
  return root;
}

export function createGuardianAnimator(root) {
  if (!root || !root.isObject3D) {
    throw new TypeError('A Three.js guardian Object3D is required');
  }

  const clips = Array.isArray(root.animations) ? root.animations : [];
  const mixer = new THREE.AnimationMixer(root);
  const actions = new Map();

  for (const state of Object.keys(CLIP_MATCHERS)) {
    const sourceClip = selectGuardianClip(clips, state);
    if (!sourceClip) continue;

    const action = mixer.clipAction(createInPlaceGuardianClip(sourceClip));
    const looping = LOOPING_STATES.has(state);
    action.setLoop(looping ? THREE.LoopRepeat : THREE.LoopOnce, looping ? Infinity : 1);
    action.clampWhenFinished = !looping;
    actions.set(state, action);
  }

  if (actions.size === 0) {
    mixer.uncacheRoot(root);
    throw new Error('Guardian FBX contains no supported animation clips');
  }

  let currentAction = null;
  let currentState = null;

  function play(requestedState, fadeSeconds = 0.16) {
    const state = Object.hasOwn(CLIP_MATCHERS, requestedState) ? requestedState : 'run';
    const selectedState = [state, ...(FALLBACK_STATES[state] ?? ['run', 'idle'])]
      .find(candidate => actions.has(candidate));
    if (!selectedState) return false;

    const action = actions.get(selectedState);
    if (action === currentAction && action.isRunning()) return true;

    const fade = Number.isFinite(fadeSeconds)
      ? THREE.MathUtils.clamp(fadeSeconds, 0, 0.5)
      : 0.16;
    action.reset();
    action.enabled = true;
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(1);
    action.fadeIn(fade).play();
    if (currentAction && currentAction !== action) currentAction.fadeOut(fade);
    currentAction = action;
    currentState = selectedState;
    return true;
  }

  return {
    mixer,
    has: state => actions.has(state),
    play,
    update(deltaSeconds) {
      if (Number.isFinite(deltaSeconds) && deltaSeconds > 0) {
        mixer.update(Math.min(deltaSeconds, 0.1));
      }
      if (currentState === 'roar' && currentAction && !currentAction.isRunning()) {
        play('run', 0.12);
      }
    },
    stop() {
      mixer.stopAllAction();
      currentAction = null;
      currentState = null;
    },
    get currentState() {
      return currentState;
    }
  };
}
