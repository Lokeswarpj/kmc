import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BRAIN_REGIONS, REGION_LIST } from '../../data/regions';
import type { CameraPreset, RegionId } from '../../data/types';
import {
  loadBrainManifest,
  loadBrainModel,
  type BrainManifest,
} from '../../engine/assetLoader';
import {
  REGION_SPARED_TONE,
  SPARED_TONES,
  createAffectedMaterial,
  createDimmedMaterial,
  createSparedMaterial,
  createTissueMaterial,
  type SparedToneKey,
} from '../../engine/tissueMaterial';

export interface SpecimenCanvasProps {
  affectedRegions: RegionId[];
  sparedRegions: RegionId[];
  cameraPreset: CameraPreset;
  cutaway: boolean;
  showLabels?: boolean;
  onSelectRegion?: (regionId: RegionId) => void;
  stageTag?: string;
  isAffected?: boolean;
}

interface LabelProjection {
  id: RegionId;
  label: string;
  role: 'affected' | 'spared';
  color: string;
  x: number;
  y: number;
  visible: boolean;
}

const normalizeKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const CAMERA_VECTORS: Record<CameraPreset, [number, number, number]> = {
  'lateral-right': [4.6, 0.3, 0.35],
  'lateral-left': [-4.6, 0.3, 0.35],
  'posterior-occipital': [0.15, 0.25, -4.6],
  superior: [0.0, 4.7, 0.4],
  'medial-sagittal': [4.5, 0.25, 0.2],
  anterior: [0.0, 0.25, 4.6],
};

export const SpecimenCanvas: React.FC<SpecimenCanvasProps> = ({
  affectedRegions,
  sparedRegions,
  cameraPreset,
  cutaway,
  showLabels = true,
  onSelectRegion,
  stageTag,
  isAffected = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadPct, setLoadPct] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [labels, setLabels] = useState<LabelProjection[]>([]);
  const [hoverText, setHoverText] = useState<string | null>(null);

  const propsRef = useRef({
    affectedRegions,
    sparedRegions,
    cameraPreset,
    cutaway,
    showLabels,
    onSelectRegion,
  });
  propsRef.current = {
    affectedRegions,
    sparedRegions,
    cameraPreset,
    cutaway,
    showLabels,
    onSelectRegion,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let animId = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080C12');
    scene.fog = new THREE.FogExp2('#080C12', 0.07);

    // Subtle deep-background 3D neural constellation
    const bgIco = new THREE.IcosahedronGeometry(4.2, 2);
    const bgPts = new THREE.Points(
      bgIco,
      new THREE.PointsMaterial({ color: 0x5eead4, size: 0.035, transparent: true, opacity: 0.25 }),
    );
    scene.add(bgPts);

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.05,
      50,
    );
    camera.position.set(...CAMERA_VECTORS[propsRef.current.cameraPreset]);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.6;
    controls.maxDistance = 6.0;

    // Warm key light + cool rim light on dark stage
    const ambient = new THREE.AmbientLight(0xdbe4f0, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.85);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7cc4ff, 1.1);
    rimLight.position.set(-4, 2, -4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.45);
    fillLight.position.set(0, -4, 2);
    scene.add(fillLight);

    // Subtle studio rim glow behind specimen (clean #080C12 exhibition stage)

    // Materials & mesh lookup
    const affectedMat = createAffectedMaterial();
    const sparedMats: Record<SparedToneKey, THREE.MeshPhysicalMaterial> = {
      teal: createSparedMaterial('teal'),
      amber: createSparedMaterial('amber'),
      indigo: createSparedMaterial('indigo'),
    };
    const baseMaterials = new Map<THREE.Mesh, THREE.Material>();
    const dimmedMaterials = new Map<THREE.Mesh, THREE.Material>();
    const meshToMeta = new Map<THREE.Mesh, { name: string; category: string; side: string }>();
    const meshNameToRegion = new Map<string, RegionId>();
    for (const region of REGION_LIST) {
      for (const mName of region.meshNames) {
        meshNameToRegion.set(mName, region.id);
      }
    }

    let brainRoot: THREE.Object3D | null = null;
    let pathwayTube: THREE.Mesh | null = null;
    let pathwayPulse: THREE.Mesh | null = null;
    let pathwayCurve: THREE.QuadraticBezierCurve3 | null = null;
    let lastSig = '';
    let lastPreset: CameraPreset | null = null;
    const targetCamPos = new THREE.Vector3(...CAMERA_VECTORS[propsRef.current.cameraPreset]);
    let cameraLerping = false;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    function applyHighlights(): boolean {
      if (!brainRoot) return false;
      const { affectedRegions: aff, sparedRegions: spa, cutaway: cut } = propsRef.current;
      const sig = `${aff.join(',')}|${spa.join(',')}|${cut}`;
      if (sig === lastSig) return false;
      lastSig = sig;

      const affectedMeshNames = new Set<string>();
      for (const rId of aff) {
        BRAIN_REGIONS[rId]?.meshNames.forEach((n) => affectedMeshNames.add(n));
      }
      const sparedMeshToMat = new Map<string, THREE.MeshPhysicalMaterial>();
      for (const rId of spa) {
        const toneMat = sparedMats[REGION_SPARED_TONE[rId] ?? 'teal'];
        BRAIN_REGIONS[rId]?.meshNames.forEach((n) => {
          if (!sparedMeshToMat.has(n)) sparedMeshToMat.set(n, toneMat);
        });
      }

      const hasDeep =
        cut ||
        aff.some((r) => BRAIN_REGIONS[r]?.isDeep) ||
        spa.some((r) => BRAIN_REGIONS[r]?.isDeep);

      meshToMeta.forEach((meta, mesh) => {
        if (
          meta.category === 'cranial_nerves' ||
          meta.category === 'arteries' ||
          meta.category === 'veins_sinuses' ||
          meta.category === 'meninges_dura'
        ) {
          mesh.visible = false;
          return;
        }
        if (affectedMeshNames.has(meta.name)) {
          mesh.visible = true;
          mesh.material = affectedMat;
          mesh.renderOrder = 20;
        } else if (sparedMeshToMat.has(meta.name)) {
          mesh.visible = true;
          mesh.material = sparedMeshToMat.get(meta.name)!;
          mesh.renderOrder = 15;
        } else if (hasDeep && meta.category === 'cortex') {
          // Cutaway: hide right hemisphere cortex on medial/deep view, dim left
          if (cut && meta.side === 'right') {
            mesh.visible = false;
          } else {
            mesh.visible = true;
            mesh.material = dimmedMaterials.get(mesh) ?? baseMaterials.get(mesh)!;
            mesh.renderOrder = 1;
          }
        } else {
          mesh.visible = true;
          mesh.material = baseMaterials.get(mesh)!;
          mesh.renderOrder = 2;
        }
      });

      // Build or toggle LGN -> hMT+ glowing 3D pathway curve when both are spared (Blindsight)
      if (pathwayTube) {
        scene.remove(pathwayTube);
        pathwayTube.geometry.dispose();
        (pathwayTube.material as THREE.Material).dispose();
        pathwayTube = null;
      }
      if (pathwayPulse) {
        scene.remove(pathwayPulse);
        pathwayPulse.geometry.dispose();
        (pathwayPulse.material as THREE.Material).dispose();
        pathwayPulse = null;
      }
      pathwayCurve = null;

      if (spa.includes('lgn-thalamus') && spa.includes('extrastriate-hmt')) {
        const lgnBox = new THREE.Box3();
        const hmtBox = new THREE.Box3();
        meshToMeta.forEach((meta, mesh) => {
          if (BRAIN_REGIONS['lgn-thalamus'].meshNames.includes(meta.name)) lgnBox.expandByObject(mesh);
          if (BRAIN_REGIONS['extrastriate-hmt'].meshNames.includes(meta.name)) hmtBox.expandByObject(mesh);
        });
        if (!lgnBox.isEmpty() && !hmtBox.isEmpty()) {
          const p0 = new THREE.Vector3();
          const p2 = new THREE.Vector3();
          lgnBox.getCenter(p0);
          hmtBox.getCenter(p2);
          const p1 = p0.clone().lerp(p2, 0.5).add(new THREE.Vector3(0, 0.18, -0.1));
          pathwayCurve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
          pathwayTube = new THREE.Mesh(
            new THREE.TubeGeometry(pathwayCurve, 28, 0.016, 8, false),
            new THREE.MeshBasicMaterial({ color: 0x45d6c1, depthTest: false, transparent: true, opacity: 0.9 }),
          );
          pathwayTube.renderOrder = 25;
          scene.add(pathwayTube);

          pathwayPulse = new THREE.Mesh(
            new THREE.SphereGeometry(0.032, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0xdce5ee, depthTest: false }),
          );
          pathwayPulse.renderOrder = 26;
          scene.add(pathwayPulse);
        }
      }
      return true;
    }

    function computeLabels(): LabelProjection[] {
      if (!brainRoot || !propsRef.current.showLabels) return [];
      const w = container?.clientWidth ?? 1;
      const h = container?.clientHeight ?? 1;
      const out: LabelProjection[] = [];

      const addRegion = (rId: RegionId, role: 'affected' | 'spared') => {
        const def = BRAIN_REGIONS[rId];
        if (!def) return;
        const box = new THREE.Box3();
        let count = 0;
        meshToMeta.forEach((meta, mesh) => {
          if (def.meshNames.includes(meta.name)) {
            box.expandByObject(mesh);
            count++;
          }
        });
        if (count === 0 || box.isEmpty()) return;
        const center = new THREE.Vector3();
        box.getCenter(center);
        center.project(camera);
        if (center.z > 1) return;
        const px = (center.x * 0.5 + 0.5) * w;
        const py = (-center.y * 0.5 + 0.5) * h;
        out.push({
          id: rId,
          label: def.shortLabel,
          role,
          color:
            role === 'affected'
              ? '#E45D5D'
              : SPARED_TONES[REGION_SPARED_TONE[rId] ?? 'teal'].hex,
          x: Math.max(48, Math.min(w - 48, px)),
          y: Math.max(48, Math.min(h - 48, py)),
          visible: true,
        });
      };

      for (const rId of propsRef.current.affectedRegions) addRegion(rId, 'affected');
      for (const rId of propsRef.current.sparedRegions) {
        if (!propsRef.current.affectedRegions.includes(rId)) addRegion(rId, 'spared');
      }
      return out;
    }

    Promise.all([loadBrainModel(setLoadPct), loadBrainManifest()])
      .then(([rawBrain, manifest]: [THREE.Group, BrainManifest]) => {
        if (disposed) return;
        const cloned = cloneSkeleton(rawBrain);
        const byName = new Map(manifest.nodes.map((n) => [normalizeKey(n.name), n]));

        cloned.traverse((obj: THREE.Object3D) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            let meta = byName.get(normalizeKey(mesh.name));
            let cur: THREE.Object3D | null = mesh.parent;
            while (!meta && cur) {
              meta = byName.get(normalizeKey(cur.name));
              cur = cur.parent;
            }
            const category = meta?.category ?? 'cortex';
            const side = meta?.side ?? 'median';
            const mat = createTissueMaterial(category);
            const dimMat = createDimmedMaterial(category);
            mesh.material = mat;
            baseMaterials.set(mesh, mat);
            dimmedMaterials.set(mesh, dimMat);
            meshToMeta.set(mesh, {
              name: meta?.name ?? mesh.name,
              category,
              side,
            });
          }
        });

        brainRoot = cloned;
        scene.add(cloned);
        applyHighlights();
        setLabels(computeLabels());
        setReady(true);
      })
      .catch((err) => {
        if (!disposed) {
          setError(err instanceof Error ? err.message : 'Unable to load 3D brain model');
        }
      });

    const onPointerMove = (ev: PointerEvent) => {
      if (!brainRoot) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(brainRoot.children, true);
      const hitMesh = hits.find((h) => h.object.visible && (h.object as THREE.Mesh).isMesh);
      if (hitMesh) {
        const meta = meshToMeta.get(hitMesh.object as THREE.Mesh);
        const regionId = meta ? meshNameToRegion.get(meta.name) : undefined;
        setHoverText(
          regionId
            ? `${BRAIN_REGIONS[regionId].shortLabel} (click to focus)`
            : meta?.name.replace(/\.[lr]$/, '') ?? null,
        );
        renderer.domElement.style.cursor = regionId ? 'pointer' : 'grab';
      } else {
        setHoverText(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onClick = (ev: MouseEvent) => {
      if (!brainRoot || !propsRef.current.onSelectRegion) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(brainRoot.children, true);
      for (const h of hits) {
        if (!h.object.visible) continue;
        const meta = meshToMeta.get(h.object as THREE.Mesh);
        const rId = meta ? meshNameToRegion.get(meta.name) : undefined;
        if (rId) {
          propsRef.current.onSelectRegion(rId);
          break;
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let frameCount = 0;
    const tick = () => {
      if (disposed) return;
      animId = requestAnimationFrame(tick);

      if (propsRef.current.cameraPreset !== lastPreset) {
        lastPreset = propsRef.current.cameraPreset;
        targetCamPos.set(...CAMERA_VECTORS[lastPreset]);
        cameraLerping = true;
      }

      if (cameraLerping) {
        camera.position.lerp(targetCamPos, 0.1);
        if (camera.position.distanceTo(targetCamPos) < 0.03) {
          cameraLerping = false;
        }
      }

      const sigChanged = applyHighlights();
      const pulse = 0.42 + 0.16 * Math.sin(performance.now() * 0.0025);
      affectedMat.emissiveIntensity = pulse;
      const sparedPulse = 0.36 + 0.12 * Math.cos(performance.now() * 0.002);
      sparedMats.teal.emissiveIntensity = sparedPulse;
      sparedMats.amber.emissiveIntensity = sparedPulse;
      sparedMats.indigo.emissiveIntensity = sparedPulse;
      if (pathwayPulse && pathwayCurve) {
        const u = (performance.now() * 0.00045) % 1;
        pathwayPulse.position.copy(pathwayCurve.getPoint(u));
      }
      controls.update();
      renderer.render(scene, camera);

      frameCount++;
      if ((sigChanged || frameCount % 6 === 0) && brainRoot) {
        setLabels(computeLabels());
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose();
      affectedMat.dispose();
      sparedMats.teal.dispose();
      sparedMats.amber.dispose();
      sparedMats.indigo.dispose();
      baseMaterials.forEach((m) => m.dispose());
      dimmedMaterials.forEach((m) => m.dispose());
      bgIco.dispose();
      (bgPts.material as THREE.Material).dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden"
      style={{
        backgroundColor: 'var(--bg)',
      }}
    >
      {/* Scientific connector lines + minimal annotations (no heavy boxes) */}
      {ready && labels.length > 0 && (() => {
        const w = containerRef.current?.clientWidth ?? 420;
        const visibleLabels = labels.slice(0, 4);
        const anchorPos = (idx: number): [number, number] => [
          idx % 2 === 0 ? Math.max(88, w * 0.22) : Math.min(w - 88, w * 0.78),
          86 + Math.floor(idx / 2) * 52,
        ];
        return (
          <>
            <svg className="pointer-events-none absolute inset-0 w-full h-full z-10">
              {visibleLabels.map((lbl, idx) => {
                const tx = lbl.x;
                const ty = lbl.y;
                const [lx, ly] = anchorPos(idx);
                return (
                  <g key={`line-${lbl.role}-${lbl.id}`}>
                    <line
                      x1={tx}
                      y1={ty}
                      x2={lx}
                      y2={ly}
                      stroke={lbl.color}
                      strokeWidth="1.15"
                      strokeOpacity="0.88"
                    />
                    <circle cx={tx} cy={ty} r="3.2" fill={lbl.color} />
                  </g>
                );
              })}
            </svg>
            {visibleLabels.map((lbl, idx) => {
              const [lx, ly] = anchorPos(idx);
              return (
                <div
                  key={`${lbl.role}-${lbl.id}`}
                  className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full pb-1 whitespace-nowrap text-center"
                  style={{ left: `${lx}px`, top: `${ly}px` }}
                >
                  <div className="text-xs font-medium" style={{ color: 'var(--ink)' }}>
                    {lbl.label}
                  </div>
                  <div
                    className="font-mono-tech text-[10px] uppercase tracking-wider"
                    style={{ color: lbl.color }}
                  >
                    {lbl.role === 'affected' ? 'Lesion site' : 'Spared activity'}
                  </div>
                </div>
              );
            })}
          </>
        );
      })()}

      {/* Scientific viewport header top-left */}
      {ready && (
        <div
          className="pointer-events-none absolute top-3.5 left-4 font-mono-tech text-[11px] uppercase tracking-[0.12em]"
          style={{ color: 'var(--ink-muted)' }}
        >
          3D Brain Model // Specimen
        </div>
      )}

      {/* Hover tooltip */}
      {hoverText && (
        <div
          className="pointer-events-none absolute top-3.5 right-4 px-2.5 py-1 text-xs font-medium"
          style={{
            backgroundColor: 'rgba(17, 25, 35, 0.9)',
            color: 'var(--ink)',
            border: '1px solid var(--border)',
            borderRadius: '4px',
          }}
        >
          {hoverText}
        </div>
      )}

      {/* Stage tag bottom-left */}
      {stageTag && (
        <div
          className="pointer-events-none absolute bottom-3.5 left-4 flex items-center gap-2 px-2.5 py-1 text-xs font-medium"
          style={{
            backgroundColor: 'rgba(17, 25, 35, 0.85)',
            color: 'var(--ink)',
            borderRadius: '4px',
            border: '1px solid var(--border)',
          }}
        >
          <span
            className="inline-block w-2 h-2 rounded-full"
            style={{
              backgroundColor: isAffected ? 'var(--lesion)' : 'var(--neural)',
            }}
          />
          <span>{stageTag}</span>
        </div>
      )}

      {/* Solid loading veil */}
      {!ready && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6"
          style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
        >
          {error ? (
            <div className="max-w-md text-center">
              <p className="font-semibold text-base" style={{ color: 'var(--lesion)' }}>
                3D Specimen Load Error
              </p>
              <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
                {error}
              </p>
            </div>
          ) : (
            <>
              <p className="font-mono-tech text-sm tracking-wide" style={{ color: 'var(--ink-muted)' }}>
                LOADING 3D ANATOMY… {loadPct}%
              </p>
              <div
                className="w-56 h-1.5 overflow-hidden"
                style={{
                  backgroundColor: 'var(--surface-2)',
                  borderRadius: 'var(--radius-pill)',
                }}
              >
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${loadPct}%`,
                    backgroundColor: 'var(--neural)',
                  }}
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
