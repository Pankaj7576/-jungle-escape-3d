import * as THREE from 'three';

function requireMaterials(materials, names) {
  if (!materials || names.some(name => !materials[name])) {
    throw new TypeError('Stone bridge materials are incomplete');
  }
}

function addMesh(parent, geometry, material, position, role) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.role = role;
  parent.add(mesh);
  return mesh;
}

function addInstances(parent, geometry, material, positions, role) {
  const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
  const transform = new THREE.Object3D();
  positions.forEach((position, index) => {
    transform.position.set(position[0], position[1], position[2]);
    transform.rotation.set(0, 0, 0);
    transform.scale.set(1, 1, 1);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.role = role;
  parent.add(mesh);
  return mesh;
}

/**
 * Build one low-poly ancient stone bridge section.
 * Each section owns its geometry so the existing restart cleanup can dispose it safely.
 */
export function createStoneBridgeSegment({
  isGap = false,
  bridgeWidth = 7.6,
  segmentLength = 6,
  materials
} = {}) {
  requireMaterials(materials, ['deck', 'trim', 'cap', 'joint', 'moss']);
  if (!Number.isFinite(bridgeWidth) || bridgeWidth <= 1 ||
      !Number.isFinite(segmentLength) || segmentLength <= 1) {
    throw new RangeError('Bridge dimensions must be positive and usable');
  }

  const group = new THREE.Group();
  group.userData.kind = isGap ? 'stone-gap' : 'stone-bridge';

  if (!isGap) {
    addMesh(
      group,
      new THREE.BoxGeometry(bridgeWidth - 0.38, 0.42, segmentLength),
      materials.deck,
      [0, -0.21, 0],
      'deck'
    );

    // Fine transverse joints make the running surface read as fitted stone slabs.
    // Keep them in one instanced draw call and omit them on open gap sections.
    const deckJointPositions = [-segmentLength / 4, segmentLength / 4]
      .map(z => [0, 0.006, z]);
    addInstances(
      group,
      new THREE.BoxGeometry(bridgeWidth - 0.78, 0.018, 0.045),
      materials.joint,
      deckJointPositions,
      'deck-joints'
    );
  }

  const postPositions = [];
  const capPositions = [];
  const groovePositions = [];
  for (const side of [-1, 1]) {
    const railX = side * (bridgeWidth * 0.5 - 0.22);
    addMesh(group, new THREE.BoxGeometry(0.42, 0.66, segmentLength), materials.trim,
      [railX, 0.33, 0], 'parapet');
    addMesh(group, new THREE.BoxGeometry(0.60, 0.18, segmentLength + 0.08), materials.cap,
      [railX, 0.75, 0], 'parapet-cap');
    addMesh(group, new THREE.BoxGeometry(0.055, 0.10, segmentLength * 0.46), materials.moss,
      [side * (bridgeWidth * 0.5 - 0.015), 0.10, 0], 'moss-band');

    for (const z of [-segmentLength / 3, segmentLength / 3]) {
      postPositions.push([railX, 0.86, z]);
      capPositions.push([railX, 1.36, z]);
      groovePositions.push([side * (bridgeWidth * 0.5 - 0.445), 0.36, z]);
    }
  }

  addInstances(group, new THREE.CylinderGeometry(0.18, 0.23, 0.94, 8),
    materials.trim, postPositions, 'guard-posts');
  addInstances(group, new THREE.BoxGeometry(0.56, 0.14, 0.58),
    materials.cap, capPositions, 'guard-post-caps');
  addInstances(group, new THREE.BoxGeometry(0.035, 0.32, 0.045),
    materials.joint, groovePositions, 'carved-insets');

  return group;
}

/** A square carved-stone platform with four corner pillars and a clear turn cue. */
export function createStoneBridgeJunction({
  dir = 'left',
  bridgeWidth = 7.6,
  materials
} = {}) {
  requireMaterials(materials, ['deck', 'trim', 'cap', 'joint', 'marker']);
  if (dir !== 'left' && dir !== 'right') {
    throw new TypeError('Junction direction must be left or right');
  }
  if (!Number.isFinite(bridgeWidth) || bridgeWidth <= 1) {
    throw new RangeError('Bridge width must be positive and usable');
  }

  const group = new THREE.Group();
  group.userData.kind = 'stone-junction';
  const size = bridgeWidth + 1.4;
  addMesh(group, new THREE.BoxGeometry(size, 0.42, size), materials.deck,
    [0, -0.21, 0], 'junction-deck');

  const half = size * 0.5 - 0.42;
  const corners = [
    [-half, 0.76, -half], [half, 0.76, -half],
    [-half, 0.76, half], [half, 0.76, half]
  ];
  addInstances(group, new THREE.CylinderGeometry(0.24, 0.30, 1.5, 8),
    materials.trim, corners, 'junction-pillars');
  addInstances(group, new THREE.BoxGeometry(0.70, 0.16, 0.70),
    materials.cap, corners.map(([x, y, z]) => [x, 1.55, z]), 'junction-pillar-caps');

  addMesh(group, new THREE.BoxGeometry(size - 1.2, 0.035, 0.055),
    materials.joint, [0, 0.01, -half], 'junction-inlay');
  addMesh(group, new THREE.BoxGeometry(size - 1.2, 0.035, 0.055),
    materials.joint, [0, 0.01, half], 'junction-inlay');
  addMesh(group, new THREE.BoxGeometry(0.055, 0.035, size - 1.2),
    materials.joint, [-half, 0.01, 0], 'junction-inlay');
  addMesh(group, new THREE.BoxGeometry(0.055, 0.035, size - 1.2),
    materials.joint, [half, 0.01, 0], 'junction-inlay');

  addMesh(group, new THREE.BoxGeometry(4.2, 0.06, 0.7), materials.marker,
    [dir === 'left' ? -1.4 : 1.4, 0.055, 0], 'turn-marker');
  return group;
}
