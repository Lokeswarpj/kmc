import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export interface ManifestNode {
  id: number;
  name: string;
  label: string;
  category: string;
  side: string;
  region: string;
  core: boolean;
}

export interface BrainManifest {
  nodes: ManifestNode[];
  categories: Record<string, { label: string; count: number }>;
}

let cachedManifestPromise: Promise<BrainManifest> | null = null;
let cachedBrainScenePromise: Promise<THREE.Group> | null = null;

export function loadBrainManifest(): Promise<BrainManifest> {
  if (!cachedManifestPromise) {
    cachedManifestPromise = fetch('./models/manifest.json')
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load manifest.json (${res.status})`);
        return res.json() as Promise<BrainManifest>;
      })
      .catch((err) => {
        cachedManifestPromise = null;
        throw err;
      });
  }
  return cachedManifestPromise;
}

export function loadBrainModel(
  onProgress?: (pct: number) => void,
): Promise<THREE.Group> {
  if (!cachedBrainScenePromise) {
    cachedBrainScenePromise = new Promise<THREE.Group>((resolve, reject) => {
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('./draco/');

      const gltfLoader = new GLTFLoader();
      gltfLoader.setDRACOLoader(dracoLoader);

      gltfLoader.load(
        './models/brain.glb',
        (gltf) => {
          const root = gltf.scene;
          // Center and normalize scale around the cerebrum (ignore long descending nerves)
          const box = new THREE.Box3();
          root.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const n = obj.name.toLowerCase();
              const isDescendingNerve =
                n.includes('nerve') || n.includes('spinal') || n.includes('plexus') || n.includes('artery');
              if (!isDescendingNerve) {
                box.expandByObject(obj);
              }
            }
          });
          if (box.isEmpty()) {
            box.setFromObject(root);
          }
          const center = new THREE.Vector3();
          const size = new THREE.Vector3();
          box.getCenter(center);
          box.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 2.05 / maxDim;
          root.position.sub(center).multiplyScalar(scale);
          root.scale.setScalar(scale);
          root.updateMatrixWorld(true);
          onProgress?.(100);
          resolve(root);
        },
        (evt) => {
          if (evt.lengthComputable && evt.total > 0) {
            onProgress?.(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
          }
        },
        (err) => {
          cachedBrainScenePromise = null;
          reject(err instanceof Error ? err : new Error('Failed to load brain.glb'));
        },
      );
    });
  } else {
    onProgress?.(100);
  }
  return cachedBrainScenePromise;
}
