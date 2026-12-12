import React, { useEffect, useId, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { SimulationPose } from '../../engine/clipBuilder';

export interface SimulationCanvasProps {
  pose: SimulationPose;
}

function map2DTo3D(x2d: number, y2d: number): [number, number] {
  return [(x2d - 270) / 145, (y2d - 195) / 115];
}

export const SimulationCanvas: React.FC<SimulationCanvasProps> = ({ pose }) => {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ pose });
  propsRef.current = { pose };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let animId = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a121c');
    scene.fog = new THREE.FogExp2('#0a121c', 0.085);

    const camera = new THREE.PerspectiveCamera(
      36,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.05,
      40,
    );
    camera.position.set(0, 2.35, 3.35);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.0;
    controls.maxDistance = 5.5;
    controls.maxPolarAngle = Math.PI * 0.48;

    scene.add(new THREE.AmbientLight(0xdbe4f0, 0.72));
    const keyLight = new THREE.DirectionalLight(0xf6ffff, 1.6);
    keyLight.position.set(2.2, 4.2, 2.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x65e1d3, 0.75);
    rimLight.position.set(-3, 2.2, -3);
    scene.add(rimLight);

    // Restrained perspective grid floor
    const grid = new THREE.GridHelper(5.2, 16, 0x354a59, 0x1d2d3b);
    grid.position.y = -0.02;
    scene.add(grid);

    const floorPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(6.5, 4.5),
      new THREE.MeshStandardMaterial({ color: 0x0b131c, roughness: 0.92 }),
    );
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.y = -0.025;
    floorPlane.receiveShadow = true;
    scene.add(floorPlane);

    // Left-hemifield impairment tint & midline barrier (visible only in Brain Lesion)
    const impairGeo = new THREE.PlaneGeometry(2.6, 4.4);
    const impairMat = new THREE.MeshBasicMaterial({
      color: 0xe45d5d,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const impairZone = new THREE.Mesh(impairGeo, impairMat);
    impairZone.rotation.x = -Math.PI / 2;
    impairZone.position.set(-1.3, -0.018, 0);
    impairZone.visible = false;
    scene.add(impairZone);

    const dividerGeo = new THREE.PlaneGeometry(0.03, 4.4);
    const dividerMat = new THREE.MeshBasicMaterial({
      color: 0xf47b83,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const midlineDivider = new THREE.Mesh(dividerGeo, dividerMat);
    midlineDivider.rotation.x = -Math.PI / 2;
    midlineDivider.position.set(0, -0.016, 0);
    midlineDivider.visible = false;
    scene.add(midlineDivider);

    // 6 softly shaded 3D spheres + contact shadows
    const spherePalette = [0xa6c8cc, 0x647d93, 0xd76564];
    const sphereGeo = new THREE.SphereGeometry(0.145, 28, 24);
    const shadowGeo = new THREE.CircleGeometry(0.175, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x03070b,
      transparent: true,
      opacity: 0.52,
    });

    const sphereMats: THREE.MeshPhysicalMaterial[] = [];
    const spheres: THREE.Mesh[] = [];
    const shadows: THREE.Mesh[] = [];

    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: spherePalette[i % 3],
        roughness: 0.3,
        metalness: 0.05,
        clearcoat: 0.45,
        clearcoatRoughness: 0.2,
      });
      sphereMats.push(mat);

      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.castShadow = true;
      mesh.position.set(0, 0.14, 0);
      scene.add(mesh);
      spheres.push(mesh);

      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(0, -0.01, 0);
      scene.add(sh);
      shadows.push(sh);
    }

    // Attention spotlight cone (angled from overhead aperture to focusX, focusZ)
    const coneGeo = new THREE.ConeGeometry(0.46, 1.0, 32, 1, true);
    // Shift apex to top (y=0) and base to y=-1 so scaling/aiming is clean
    coneGeo.translate(0, -0.5, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x65e1d3,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const coneMesh = new THREE.Mesh(coneGeo, coneMat);
    coneMesh.position.set(0, 1.45, -0.15);
    scene.add(coneMesh);

    // Floor spotlight ring
    const spotRingGeo = new THREE.RingGeometry(0.36, 0.42, 44);
    const spotRingMat = new THREE.MeshBasicMaterial({
      color: 0x65e1d3,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const spotRing = new THREE.Mesh(spotRingGeo, spotRingMat);
    spotRing.rotation.x = -Math.PI / 2;
    spotRing.position.y = -0.005;
    scene.add(spotRing);

    // White target cue ring (shows newly cued target even while attention lingers)
    const cueRingGeo = new THREE.RingGeometry(0.21, 0.24, 36);
    const cueRingMat = new THREE.MeshBasicMaterial({
      color: 0xdbe8ed,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    const cueRing = new THREE.Mesh(cueRingGeo, cueRingMat);
    cueRing.rotation.x = -Math.PI / 2;
    cueRing.position.y = 0.002;
    scene.add(cueRing);

    // Active selection ring around currently attended sphere
    const focusRingGeo = new THREE.TorusGeometry(0.2, 0.014, 12, 36);
    const focusRingMat = new THREE.MeshBasicMaterial({ color: 0x65e1d3 });
    const focusRing = new THREE.Mesh(focusRingGeo, focusRingMat);
    focusRing.rotation.x = Math.PI / 2;
    focusRing.position.y = 0.14;
    scene.add(focusRing);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    const upVec = new THREE.Vector3(0, -1, 0);
    const apex = new THREE.Vector3(0, 1.45, -0.15);
    const targetPt = new THREE.Vector3();
    const dirVec = new THREE.Vector3();
    const quat = new THREE.Quaternion();

    const tick = () => {
      if (disposed) return;
      animId = requestAnimationFrame(tick);

      const { attention } = propsRef.current.pose;

      attention.spheres.forEach((s, i) => {
        const [wx, wz] = map2DTo3D(s.x, s.y);
        spheres[i].position.set(wx, 0.145, wz);
        shadows[i].position.set(wx, -0.01, wz);
      });

      const cued = attention.spheres[attention.cueIdx];
      if (cued) {
        const [cx, cz] = map2DTo3D(cued.x, cued.y);
        cueRing.position.set(cx, 0.002, cz);
      }
      const cueScale = attention.isWaiting
        ? 1 + 0.16 * Math.sin(performance.now() * 0.008)
        : 1;
      cueRing.scale.set(cueScale, cueScale, 1);

      const [fx, fz] = map2DTo3D(attention.focusX, attention.focusY - 16);
      spotRing.position.set(fx, -0.004, fz);
      focusRing.position.set(fx, 0.145, fz);

      impairZone.visible = attention.isLesion;
      midlineDivider.visible = attention.isLesion;

      const accentHex = attention.isLesion ? 0xf47b83 : 0x45d6c1;
      coneMat.color.setHex(accentHex);
      coneMat.opacity = attention.isWaiting ? 0.28 : 0.2;
      spotRingMat.color.setHex(accentHex);
      focusRingMat.color.setHex(accentHex);

      targetPt.set(fx, -0.005, fz);
      dirVec.subVectors(targetPt, apex);
      const dist = dirVec.length();
      dirVec.normalize();
      quat.setFromUnitVectors(upVec, dirVec);
      coneMesh.position.copy(apex);
      coneMesh.quaternion.copy(quat);
      coneMesh.scale.set(1, dist, 1);

      controls.update();
      renderer.render(scene, camera);
    };
    animId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      ro.disconnect();
      controls.dispose();
      sphereGeo.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      sphereMats.forEach((m) => m.dispose());
      coneGeo.dispose();
      coneMat.dispose();
      spotRingGeo.dispose();
      spotRingMat.dispose();
      cueRingGeo.dispose();
      cueRingMat.dispose();
      focusRingGeo.dispose();
      focusRingMat.dispose();
      impairGeo.dispose();
      impairMat.dispose();
      dividerGeo.dispose();
      dividerMat.dispose();
      grid.dispose();
      floorPlane.geometry.dispose();
      (floorPlane.material as THREE.Material).dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const { attention } = pose;
  const accentColor = attention.isLesion ? '#f47b83' : '#45d6c1';
  const reportDim = attention.isWaiting || attention.isShifting ? 0.28 : 1;

  return (
    <div
      className="w-full h-full flex flex-col justify-between p-3 sm:p-4 gap-2.5 min-w-0"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      {/* Top HUD */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <span
          className="font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-[0.12em]"
          style={{ color: 'var(--ink-muted)' }}
        >
          Behavioral Simulation // Selective Attention
        </span>
        <span
          className="font-mono-tech px-2.5 py-0.5 text-[10px] uppercase tracking-wider shrink-0 font-semibold"
          style={{
            backgroundColor: attention.isLesion ? 'rgba(228, 93, 93, 0.14)' : 'rgba(69, 214, 193, 0.14)',
            color: accentColor,
            border: `1px solid ${attention.isLesion ? 'rgba(228, 93, 93, 0.45)' : 'rgba(69, 214, 193, 0.45)'}`,
            borderRadius: '4px',
          }}
        >
          {attention.isLesion ? 'Lesion · Rightward Lock' : 'Normal · Flexible Shift'}
        </span>
      </div>

      {/* Three.js 3D Stage */}
      <div
        ref={containerRef}
        className="relative w-full min-h-[240px] flex-1 overflow-hidden"
        style={{
          borderRadius: '8px',
          border: '1px solid var(--border)',
          backgroundColor: '#0a121c',
        }}
        role="img"
        aria-label="3D spotlight of selective attention over six moving spheres"
      />

      {/* Dedicated Non-Overlapping Status & 3-Stage Pipeline */}
      <div className="shrink-0 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span
            className="font-mono-tech text-[11px] tracking-[0.08em] font-semibold"
            style={{ color: accentColor }}
          >
            {attention.focusText}
          </span>
          <span
            className="font-mono-tech text-[11px]"
            style={{ color: 'var(--ink-muted)' }}
          >
            {attention.priorityText}
          </span>
        </div>

        {/* 3-stage pipeline: SENSORY INPUT -> SELECTION -> REPORT */}
        <svg
          viewBox="0 0 520 62"
          className="w-full h-auto block"
          aria-labelledby={`pipe-${uid}`}
        >
          <title id={`pipe-${uid}`}>Three-stage attentional processing pipeline</title>
          <g fill="#121e2b" stroke="#364c5c">
            <rect x="2" y="3" width="144" height="56" rx="6" />
            <rect x="188" y="3" width="144" height="56" rx="6" />
            <rect x="374" y="3" width="144" height="56" rx="6" />
          </g>
          <g textAnchor="middle" fill="#c2d1d8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            <text x="74" y="19">SENSORY INPUT (6)</text>
            <text x="260" y="19">SELECTION</text>
            <text x="446" y="19">REPORT</text>
          </g>
          {[32, 49, 66, 83, 100, 117].map((cx) => (
            <circle key={cx} cx={cx} cy="38" r="4.5" fill="#7c9aa9" />
          ))}
          <path
            d="M148 31H186"
            stroke="#45d6c1"
            strokeWidth="1.8"
            strokeDasharray="4 4"
          />
          <path
            d="M334 31H372"
            stroke={attention.isLesion ? '#f47b83' : '#45d6c1'}
            strokeWidth="1.8"
            strokeDasharray="4 4"
          />
          <circle cx="260" cy="38" r="7.5" fill={accentColor} />
          <circle cx="446" cy="34" r="7.5" fill={accentColor} opacity={reportDim} />
          <text
            x="446"
            y="53"
            textAnchor="middle"
            fill={accentColor}
            fontSize="8.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            {attention.outputLabel}
          </text>
        </svg>

        <p className="m-0 text-xs sm:text-sm" style={{ color: 'var(--ink-muted)', lineHeight: 1.4 }}>
          {attention.noteText}
        </p>
      </div>
    </div>
  );
};
