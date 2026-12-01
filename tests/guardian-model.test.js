import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import {
  createGuardianAnimator,
  createInPlaceGuardianClip,
  GUARDIAN_TARGET_HEIGHT,
  prepareGuardianModel,
  selectGuardianClip
} from '../src/guardian-model.js';

test('the bundled original guardian FBX parses with all five authored actions', () => {
  const bytes = readFileSync(new URL('../public/models/unity_guardian_ape.fbx', import.meta.url));
  assert.ok(bytes.byteLength > 1_000_000, 'guardian FBX should be bundled as a full model');
  assert.equal(bytes.subarray(0, 18).toString('ascii'), 'Kaydara FBX Binary');

  const arrayBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const model = new FBXLoader().parse(arrayBuffer, '/models/');
  assert.ok(model.isGroup, 'FBXLoader should return a Three.js group');

  const clipNames = model.animations.map(clip => clip.name);
  for (const actionName of ['Idle', 'Run', 'Roar', 'Catch', 'Fall']) {
    assert.ok(
      clipNames.some(name => name.toLowerCase().includes(actionName.toLowerCase())),
      `guardian FBX is missing its ${actionName} animation`
    );
  }

  const before = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y;
  assert.ok(before > 0.5, 'guardian model should have usable height');
  prepareGuardianModel(model);
  const after = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y;
  assert.ok(Math.abs(after - GUARDIAN_TARGET_HEIGHT) < 0.05, 'guardian should normalize to the target height');

  const animator = createGuardianAnimator(model);
  assert.equal(animator.has('idle'), true);
  assert.equal(animator.has('run'), true);
  assert.equal(animator.has('roar'), true);
  assert.equal(animator.has('catch'), true);
  assert.equal(animator.has('fall'), true);
  assert.equal(animator.play('run'), true);
  animator.update(1 / 60);
  assert.equal(animator.currentState, 'run');
  assert.equal(animator.play('catch'), true);
  animator.update(1 / 60);
  assert.equal(animator.currentState, 'catch');
});

test('in-place animation filtering removes root and pelvis translation only', () => {
  const clip = new THREE.AnimationClip('Guardian_Run', 1, [
    new THREE.VectorKeyframeTrack('Guardian_Ape_Armature|root.position', [0, 1], [0, 0, 0, 1, 0, 0]),
    new THREE.VectorKeyframeTrack('pelvis.position', [0, 1], [0, 0, 0, 0, 0.02, 0]),
    new THREE.VectorKeyframeTrack('upperarm.L.position', [0, 1], [0, 0, 0, 0, 0.1, 0]),
    new THREE.QuaternionKeyframeTrack('upperarm.L.quaternion', [0, 1], [0, 0, 0, 1, 0, 0.2, 0, 0.98])
  ]);

  const inPlace = createInPlaceGuardianClip(clip);
  assert.deepEqual(
    inPlace.tracks.map(track => track.name),
    ['upperarm.L.position', 'upperarm.L.quaternion']
  );
  assert.equal(clip.tracks.length, 4, 'the source clip must remain unchanged');
});

test('guardian clip selection resolves the named action and safely handles unknown states', () => {
  const clips = ['Guardian_Idle', 'Guardian_Run', 'Guardian_Roar', 'Guardian_Catch', 'Guardian_Fall']
    .map(name => new THREE.AnimationClip(name, 1, []));
  assert.equal(selectGuardianClip(clips, 'run'), clips[1]);
  assert.equal(selectGuardianClip(clips, 'catch'), clips[3]);
  assert.equal(selectGuardianClip(clips, 'missing'), null);
});
