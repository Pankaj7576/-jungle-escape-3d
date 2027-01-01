import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStoneBridgeSegment, createStoneBridgeJunction } from '../src/bridge-visuals.js';
function materials() {
  return { deck:new THREE.MeshStandardMaterial(), trim:new THREE.MeshStandardMaterial(), cap:new THREE.MeshStandardMaterial(),
    joint:new THREE.MeshStandardMaterial(), moss:new THREE.MeshStandardMaterial(), marker:new THREE.MeshStandardMaterial() };
}
test('solid stone bridge section has a deck and carved side guardrails', () => {
  const section=createStoneBridgeSegment({materials:materials()});
  assert.equal(section.userData.kind,'stone-bridge');
  assert.ok(section.children.some(child=>child.userData.role==='deck'));
  assert.equal(section.children.find(child=>child.userData.role==='deck-joints').count,2);
  assert.equal(section.children.filter(child=>child.userData.role==='parapet').length,2);
  assert.equal(section.children.find(child=>child.userData.role==='guard-posts').count,4);
  assert.equal(section.children.find(child=>child.userData.role==='carved-insets').count,4);
});
test('broken stone bridge section leaves the running deck open but keeps both side rails', () => {
  const gap=createStoneBridgeSegment({isGap:true,materials:materials()});
  assert.equal(gap.userData.kind,'stone-gap');
  assert.equal(gap.children.some(child=>child.userData.role==='deck'),false);
  assert.equal(gap.children.some(child=>child.userData.role==='deck-joints'),false);
  assert.equal(gap.children.filter(child=>child.userData.role==='parapet').length,2);
  assert.equal(gap.children.find(child=>child.userData.role==='guard-posts').count,4);
});
test('left and right stone junctions place their direction markers correctly', () => {
  const left=createStoneBridgeJunction({dir:'left',materials:materials()}), right=createStoneBridgeJunction({dir:'right',materials:materials()});
  assert.ok(left.children.find(child=>child.userData.role==='turn-marker').position.x<0);
  assert.ok(right.children.find(child=>child.userData.role==='turn-marker').position.x>0);
  assert.equal(left.children.find(child=>child.userData.role==='junction-pillars').count,4);
});
test('temple gateway has four anchored bases and a high-clearance stepped lintel', () => {
  const junction=createStoneBridgeJunction({dir:'left',materials:materials()});
  const lintel=junction.children.find(child=>child.userData.role==='temple-gateway-lintel');
  const crown=junction.children.find(child=>child.userData.role==='temple-gateway-crown');
  assert.equal(junction.children.find(child=>child.userData.role==='gateway-pillar-bases').count,4);
  assert.ok(lintel && crown);
  assert.ok(lintel.position.y-lintel.geometry.parameters.height/2>3.7);
  assert.ok(lintel.geometry.parameters.width>9);
  assert.ok(crown.position.y>lintel.position.y);
});
