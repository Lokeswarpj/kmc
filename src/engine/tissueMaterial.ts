import * as THREE from 'three';

export type HighlightRole = 'normal' | 'affected' | 'spared' | 'dimmed';

const CATEGORY_COLORS: Record<string, number> = {
  cortex: 0xd9b4a6,
  white_matter: 0xe8ddd5,
  tracts: 0xd8c7b8,
  diencephalon: 0xc89587,
  deep_grey: 0xb98579,
  brainstem: 0xd6bfb3,
  cerebellum: 0xc99f92,
  arteries: 0x9e3b3b,
  veins_sinuses: 0x4b6382,
  ventricles: 0x5c7a8c,
  meninges_dura: 0xb0a99f,
  cranial_nerves: 0xe5d9c3,
};

export function createTissueMaterial(category: string): THREE.MeshPhysicalMaterial {
  const color = CATEGORY_COLORS[category] ?? 0xd4b2a5;
  const isVessel = category === 'arteries' || category === 'veins_sinuses';
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: isVessel ? 0.35 : 0.56,
    metalness: 0.02,
    clearcoat: isVessel ? 0.35 : 0.18,
    clearcoatRoughness: 0.45,
    sheen: 0.25,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(0xfff0e8),
  });
}

export function createAffectedMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xe45d5d,
    emissive: 0x8a1c1c,
    emissiveIntensity: 0.45,
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.28,
    sheen: 0.25,
    depthTest: false,
    transparent: true,
    opacity: 0.94,
  });
}

export function createSparedMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x45d6c1,
    emissive: 0x0f766e,
    emissiveIntensity: 0.42,
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.25,
    sheen: 0.25,
    depthTest: false,
    transparent: true,
    opacity: 0.9,
  });
}

export function createDimmedMaterial(_category: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x9fb3c8,
    roughness: 0.45,
    metalness: 0.02,
    clearcoat: 0.25,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
}
