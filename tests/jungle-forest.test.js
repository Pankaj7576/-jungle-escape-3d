import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createJungleForest } from '../src/jungle-forest.js';

function makeMaterials() {
  return {
    trunk: new THREE.MeshStandardMaterial({ color: 0x432610 }),
    leaves: new THREE.MeshStandardMaterial({ color: 0x156534 })
  };
}

function instanceTransform(mesh, index) {
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  mesh.getMatrixAt(index, matrix);
  matrix.decompose(position, rotation, scale);
  return { position, rotation, scale };
}

test('builds the 70-tree roadside forest with only three instanced draw batches', () => {
  const materials = makeMaterials();
  const forest = createJungleForest({
    count: 70,
    random: () => 0.5,
    trunkMaterial: materials.trunk,
    leafMaterial: materials.leaves
  });

  assert.equal(forest.name, 'instanced-jungle-forest');
  assert.equal(forest.userData.treeCount, 70);
  assert.equal(forest.userData.drawBatchCount, 3);
  assert.equal(forest.children.length, 3);
  assert.ok(forest.children.every(mesh => mesh.isInstancedMesh && mesh.count === 70));
  assert.deepEqual(
    forest.children.map(mesh => mesh.name),
    ['jungle-tree-trunks', 'jungle-tree-lower-canopies', 'jungle-tree-upper-canopies']
  );
  assert.ok(forest.children.every(mesh => mesh.boundingBox && mesh.boundingSphere));
});

test('preserves roadside clearance, alternating sides and original tree proportions', () => {
  const materials = makeMaterials();
  const forest = createJungleForest({
    count: 2,
    random: () => 0.5,
    trunkMaterial: materials.trunk,
    leafMaterial: materials.leaves
  });
  const [trunks, lower, upper] = forest.children;
  const firstTrunk = instanceTransform(trunks, 0);
  const secondTrunk = instanceTransform(trunks, 1);
  const firstLower = instanceTransform(lower, 0);
  const firstUpper = instanceTransform(upper, 0);

  assert.ok(Math.abs(firstTrunk.position.x + 17.2) < 1e-5);
  assert.ok(Math.abs(secondTrunk.position.x - 17.2) < 1e-5);
  assert.equal(firstTrunk.position.z, 14);
  assert.equal(secondTrunk.position.z, 10);
  assert.ok(Math.abs(firstTrunk.scale.y - 9.25) < 1e-9);
  assert.ok(Math.abs(firstLower.scale.x - 3) < 1e-9);
  assert.ok(Math.abs(firstUpper.scale.x - 2.15) < 1e-6);
  assert.ok(Math.abs(firstTrunk.position.x) >= 8.2, 'trees must remain outside the bridge corridor');
});

test('supports an empty forest and rejects invalid count, random source and materials', () => {
  const materials = makeMaterials();
  const empty = createJungleForest({
    count: 0,
    trunkMaterial: materials.trunk,
    leafMaterial: materials.leaves
  });
  assert.equal(empty.children.length, 0);
  assert.equal(empty.userData.drawBatchCount, 0);

  const validMaterials = { trunkMaterial: materials.trunk, leafMaterial: materials.leaves };
  assert.throws(() => createJungleForest({ count: -1, ...validMaterials }), RangeError);
  assert.throws(() => createJungleForest({ count: 513, ...validMaterials }), RangeError);
  assert.throws(() => createJungleForest({ count: 1, random: 4, ...validMaterials }), TypeError);
  assert.throws(() => createJungleForest({
    count: 1,
    random: () => 1,
    ...validMaterials
  }), RangeError);
  assert.throws(() => createJungleForest({ count: 1, random: () => 0.5 }), TypeError);
});
