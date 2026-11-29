import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { fitHeroModel, createHeroRig, updateHeroRig } from '../src/hero-model.js';

test('fits the hero to the requested height and grounds the feet', () => {
  const model = new THREE.Group();
  const world = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1, 2, 1),
    new THREE.MeshBasicMaterial()
  );
  body.position.y = 1;
  world.add(body);
  model.add(world);

  fitHeroModel(model, 2.4);
  const bounds = new THREE.Box3().setFromObject(model);
  assert.ok(Math.abs(bounds.getSize(new THREE.Vector3()).y - 2.4) < 1e-5);
  assert.ok(Math.abs(bounds.min.y) < 1e-5);
});

test('creates a limb pivot without moving the model before animation', () => {
  const model = new THREE.Group();
  const world = new THREE.Group();
  const thigh = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.8, 0.3),
    new THREE.MeshBasicMaterial()
  );
  thigh.name = 'left_thigh';
  thigh.position.set(-0.2, 1, 0);
  world.add(thigh);
  model.add(world);
  model.updateMatrixWorld(true);
  const before = thigh.getWorldPosition(new THREE.Vector3());

  const rig = createHeroRig(model);
  model.updateMatrixWorld(true);
  const after = thigh.getWorldPosition(new THREE.Vector3());

  assert.ok(rig.leftThigh);
  assert.ok(before.distanceTo(after) < 1e-6);
  updateHeroRig(rig, { state: 'run', phase: Math.PI / 2, speed: 1 });
  assert.ok(Math.abs(rig.leftThigh.rotation.x) > 0.1);
});

test('missing optional limb meshes do not break jump or slide poses', () => {
  const model = new THREE.Group();
  const rig = createHeroRig(model);
  assert.ok(rig);
  updateHeroRig(rig, { state: 'jump' });
  updateHeroRig(rig, { state: 'slide' });
  assert.ok(Number.isFinite(rig.model.rotation.x));
  assert.ok(Number.isFinite(rig.model.position.y));
});
