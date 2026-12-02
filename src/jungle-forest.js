import * as THREE from 'three';

function sample(random) {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError('random must return a finite value in [0, 1)');
  }
  return value;
}

/**
 * Build the roadside forest as three instanced batches instead of 210
 * individual meshes. Tree positions and proportions match the active runner.
 */
export function createJungleForest({
  count = 70,
  random = Math.random,
  trunkMaterial,
  leafMaterial
} = {}) {
  if (!Number.isInteger(count) || count < 0 || count > 512) {
    throw new RangeError('count must be an integer between 0 and 512');
  }
  if (typeof random !== 'function') {
    throw new TypeError('random must be a function');
  }
  if (!trunkMaterial || !leafMaterial) {
    throw new TypeError('trunkMaterial and leafMaterial are required');
  }

  const forest = new THREE.Group();
  forest.name = 'instanced-jungle-forest';
  forest.userData.treeCount = count;
  forest.userData.drawBatchCount = count === 0 ? 0 : 3;
  if (count === 0) return forest;

  const trunks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.35, 0.55, 1, 8),
    trunkMaterial,
    count
  );
  const lowerCanopies = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1, 4.4, 8),
    leafMaterial,
    count
  );
  const upperCanopies = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1, 3.6, 8),
    leafMaterial,
    count
  );

  trunks.name = 'jungle-tree-trunks';
  lowerCanopies.name = 'jungle-tree-lower-canopies';
  upperCanopies.name = 'jungle-tree-upper-canopies';

  for (const mesh of [trunks, lowerCanopies, upperCanopies]) {
    mesh.castShadow = false;
    mesh.receiveShadow = false;
  }

  const transform = new THREE.Object3D();
  for (let index = 0; index < count; index++) {
    const side = index % 2 === 0 ? -1 : 1;
    const x = side * (8.2 + sample(random) * 18);
    const z = 14 - index * 4;
    const height = 6.5 + sample(random) * 5.5;
    const lowerRadius = 2.5 + sample(random);
    const upperRadius = 1.8 + sample(random) * 0.7;

    transform.position.set(x, height * 0.5 - 5.5, z);
    transform.rotation.set(0, 0, 0);
    transform.scale.set(1, height, 1);
    transform.updateMatrix();
    trunks.setMatrixAt(index, transform.matrix);

    transform.position.set(x, height - 4.2, z);
    transform.scale.set(lowerRadius, 1, lowerRadius);
    transform.updateMatrix();
    lowerCanopies.setMatrixAt(index, transform.matrix);

    transform.position.set(x, height - 2.2, z);
    transform.scale.set(upperRadius, 1, upperRadius);
    transform.updateMatrix();
    upperCanopies.setMatrixAt(index, transform.matrix);
  }

  for (const mesh of [trunks, lowerCanopies, upperCanopies]) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    forest.add(mesh);
  }

  return forest;
}
