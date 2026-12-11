import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { ConditionId } from '../../data/types';
import { evaluateSimulation, type TelemetryFrame } from '../../engine/clipBuilder';

export type SimulationMode = 'opening' | 'neglect' | 'blindsight' | 'alien-hand';

export interface SimulationCanvasProps {
  mode: SimulationMode;
  conditionId: ConditionId;
  progress01: number;
  playing: boolean;
  speed: number;
  onAdvanceProgress?: (next01: number) => void;
  onTelemetry?: (frame: TelemetryFrame) => void;
  stageTag?: string;
  isAffected?: boolean;
}

function buildArticulatedHand(skinColor: number, accentColor: number, isLeft: boolean): {
  group: THREE.Group;
  knuckles: THREE.Group[];
  tipJoints: THREE.Group[];
} {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.08,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xffdfd0),
  });

  // Tailored dark wool sleeve & forearm
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.082, 0.36, 24),
    new THREE.MeshStandardMaterial({ color: 0x1b222c, roughness: 0.9 }),
  );
  sleeve.rotation.x = Math.PI / 2;
  sleeve.position.set(0, 0, 0.31);
  group.add(sleeve);

  // Subtle semantic wrist indicator ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.066, 0.005, 10, 28),
    new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.85 }),
  );
  ring.position.set(0, 0, 0.14);
  group.add(ring);

  // Tapered wrist
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.08, 20), skinMat);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, 0, 0.11);
  group.add(wrist);

  // Anatomically contoured palm (rounded beveled shape, not a flat box)
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.058, -0.07);
  palmShape.quadraticCurveTo(-0.072, 0, -0.064, 0.07);
  palmShape.quadraticCurveTo(0, 0.084, 0.064, 0.07);
  palmShape.quadraticCurveTo(0.072, 0, 0.056, -0.07);
  palmShape.quadraticCurveTo(0, -0.082, -0.058, -0.07);

  const palmGeo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 4,
  });
  palmGeo.rotateX(Math.PI / 2);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.position.set(0, 0.014, 0.01);
  group.add(palm);

  const knuckles: THREE.Group[] = [];
  const tipJoints: THREE.Group[] = [];
  const fingerX = [-0.048, -0.016, 0.016, 0.048];
  const fingerLen = [0.075, 0.088, 0.082, 0.064];

  fingerX.forEach((fx, idx) => {
    const k = new THREE.Group();
    k.position.set(fx, 0.004, -0.068);

    const knuckSphere = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 12), skinMat);
    k.add(knuckSphere);

    const prox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.013, fingerLen[idx] * 0.58, 12),
      skinMat,
    );
    prox.rotation.x = Math.PI / 2;
    prox.position.set(0, 0, -(fingerLen[idx] * 0.29));
    k.add(prox);

    const midJoint = new THREE.Group();
    midJoint.position.set(0, 0, -(fingerLen[idx] * 0.58));
    const midSphere = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 10, 10), skinMat);
    midJoint.add(midSphere);

    const dist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0085, 0.0105, fingerLen[idx] * 0.45, 12),
      skinMat,
    );
    dist.rotation.x = Math.PI / 2;
    dist.position.set(0, 0, -(fingerLen[idx] * 0.22));
    midJoint.add(dist);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 10), skinMat);
    tip.position.set(0, 0, -(fingerLen[idx] * 0.45));
    midJoint.add(tip);

    k.add(midJoint);
    group.add(k);
    knuckles.push(k);
    tipJoints.push(midJoint);
  });

  // Opposable thumb on medial side
  const thumbSide = isLeft ? 1 : -1;
  const thumbK = new THREE.Group();
  thumbK.position.set(thumbSide * 0.068, -0.005, 0.015);
  thumbK.rotation.y = thumbSide * -0.58;
  const thumbSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.068, 12), skinMat);
  thumbSeg.rotation.x = Math.PI / 2;
  thumbSeg.position.set(0, 0, -0.034);
  thumbK.add(thumbSeg);
  const thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), skinMat);
  thumbTip.position.set(0, 0, -0.068);
  thumbK.add(thumbTip);
  group.add(thumbK);
  knuckles.push(thumbK);

  return { group, knuckles, tipJoints };
}

export const SimulationCanvas: React.FC<SimulationCanvasProps> = ({
  mode,
  conditionId,
  progress01,
  playing,
  speed,
  onAdvanceProgress,
  onTelemetry,
  stageTag,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    mode,
    conditionId,
    progress01,
    playing,
    speed,
    onAdvanceProgress,
    onTelemetry,
  });
  propsRef.current = {
    mode,
    conditionId,
    progress01,
    playing,
    speed,
    onAdvanceProgress,
    onTelemetry,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let animId = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#080C12');
    scene.fog = new THREE.FogExp2('#080C12', 0.065);

    const simBgIco = new THREE.IcosahedronGeometry(4.0, 2);
    const simBgPts = new THREE.Points(
      simBgIco,
      new THREE.PointsMaterial({ color: 0x45d6c1, size: 0.03, transparent: true, opacity: 0.18 }),
    );
    scene.add(simBgPts);

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.05,
      40,
    );
    camera.position.set(0, 1.85, 2.3);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.4;
    controls.maxDistance = 4.5;

    scene.add(new THREE.AmbientLight(0xdbe4f0, 0.72));
    const key = new THREE.DirectionalLight(0xfff1e0, 1.75);
    key.position.set(3, 4, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7cc4ff, 0.95);
    rim.position.set(-3, 2, -3);
    scene.add(rim);

    // Calibrated dark laboratory stage floor
    const simPolar = new THREE.PolarGridHelper(1.75, 12, 4, 64, 0x1b2636, 0x121924);
    simPolar.position.y = -0.065;
    scene.add(simPolar);

    // 1. OPENING GROUP (Attentional Spotlight + Dynamic Tracking Array + Unexpected Stimulus)
    const openingGroup = new THREE.Group();
    const openGrid = new THREE.GridHelper(2.6, 12, 0x334155, 0x222936);
    openingGroup.add(openGrid);

    const trackingSpheres: THREE.Mesh[] = Array.from({ length: 6 }, (_, i) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 18, 18),
        new THREE.MeshStandardMaterial({ color: i < 3 ? 0xe2e8f0 : 0x64748b, roughness: 0.4 }),
      );
      openingGroup.add(m);
      return m;
    });

    const spotlightCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.44, 1.15, 28, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x5eead4,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
      }),
    );
    spotlightCone.position.set(0, 0.58, 0);
    openingGroup.add(spotlightCone);

    const spotlightRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.45, 36),
      new THREE.MeshBasicMaterial({ color: 0x5eead4, side: THREE.DoubleSide }),
    );
    spotlightRing.rotation.x = -Math.PI / 2;
    spotlightRing.position.set(0, 0.01, 0);
    openingGroup.add(spotlightRing);

    const unexpectedBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 24, 24),
      new THREE.MeshPhysicalMaterial({ color: 0xd92d20, emissive: 0x5c110b, clearcoat: 0.3 }),
    );
    unexpectedBall.position.set(0, 0.15, -0.22);
    openingGroup.add(unexpectedBall);
    scene.add(openingGroup);

    // 2. NEGLECT GROUP (Porcelain Plate + Cancellation Sheet + Soft Volumetric Gaze Beam)
    const neglectGroup = new THREE.Group();
    const tablePad = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.03, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x111923, roughness: 0.85 }),
    );
    tablePad.position.set(0, -0.04, 0);
    tablePad.receiveShadow = true;
    neglectGroup.add(tablePad);

    const plateDish = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.5, 0.035, 48),
      new THREE.MeshPhysicalMaterial({ color: 0xdce5ee, roughness: 0.25, clearcoat: 0.5 }),
    );
    plateDish.position.set(-0.35, 0, 0);
    plateDish.castShadow = true;
    plateDish.receiveShadow = true;
    neglectGroup.add(plateDish);

    const plateRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.035, 16, 48),
      new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, roughness: 0.25, clearcoat: 0.5 }),
    );
    plateRim.rotation.x = Math.PI / 2;
    plateRim.position.set(-0.35, 0.02, 0);
    neglectGroup.add(plateRim);

    // Paper cancellation sheet beside plate + 6 sheet targets & slashes
    const cancelSheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.012, 0.88),
      new THREE.MeshStandardMaterial({ color: 0xdce5ee, roughness: 0.7 }),
    );
    cancelSheet.position.set(0.62, 0.0, 0.05);
    cancelSheet.rotation.y = -0.18;
    neglectGroup.add(cancelSheet);

    const sheetGroup = new THREE.Group();
    sheetGroup.position.set(0.62, 0.01, 0.05);
    sheetGroup.rotation.y = -0.18;
    neglectGroup.add(sheetGroup);

    const sheetCoords: [number, number][] = [
      [-0.14, -0.24],
      [-0.14, 0.0],
      [-0.14, 0.24],
      [0.14, -0.24],
      [0.14, 0.0],
      [0.14, 0.24],
    ];
    const sheetSlashes: THREE.Mesh[] = [];
    sheetCoords.forEach(([sx, sz], i) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.042, 0.011, 10, 22),
        new THREE.MeshBasicMaterial({ color: i < 3 ? 0xe45d5d : 0x64748b }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(sx, 0, sz);
      sheetGroup.add(ring);

      const s1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.012, 0.016),
        new THREE.MeshBasicMaterial({ color: 0x0f766e }),
      );
      s1.position.set(sx, 0.008, sz);
      s1.rotation.y = Math.PI / 4;
      s1.visible = false;
      sheetGroup.add(s1);
      sheetSlashes.push(s1);
    });

    const targetPositions: [number, number][] = [
      [-0.64, -0.24],
      [-0.72, 0.04],
      [-0.58, 0.28],
      [-0.08, -0.24],
      [-0.02, 0.04],
      [-0.12, 0.28],
    ];
    const plateTargets: THREE.Mesh[] = [];
    const cancelSlashes: THREE.Mesh[] = [];

    targetPositions.forEach(([x, z]) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(0.052, 0.015, 12, 24),
        new THREE.MeshBasicMaterial({ color: 0xe45d5d }),
      );
      m.rotation.x = Math.PI / 2;
      m.position.set(x, 0.028, z);
      neglectGroup.add(m);
      plateTargets.push(m);

      const slash = new THREE.Group();
      const sA = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.016, 0.018),
        new THREE.MeshBasicMaterial({ color: 0x45d6c1 }),
      );
      sA.rotation.y = Math.PI / 4;
      const sB = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.016, 0.018),
        new THREE.MeshBasicMaterial({ color: 0x45d6c1 }),
      );
      sB.rotation.y = -Math.PI / 4;
      slash.add(sA, sB);
      slash.position.set(x, 0.04, z);
      slash.visible = false;
      neglectGroup.add(slash);
      cancelSlashes.push(slash as unknown as THREE.Mesh);
    });

    const gazeBeam = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.35, 28, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x45d6c1,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      }),
    );
    gazeBeam.position.set(0.15, 0.65, 0.05);
    neglectGroup.add(gazeBeam);

    const hemianopiaVeil = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 1.9),
      new THREE.MeshBasicMaterial({
        color: 0x07090d,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      }),
    );
    hemianopiaVeil.rotation.x = -Math.PI / 2;
    hemianopiaVeil.position.set(-0.55, 0.2, 0);
    neglectGroup.add(hemianopiaVeil);
    scene.add(neglectGroup);

    // 3. BLINDSIGHT GROUP (Centered Perimeter Field + Dual Pathway Circuit)
    const blindsightGroup = new THREE.Group();
    blindsightGroup.position.set(0, 0.25, 0.2);
    blindsightGroup.rotation.x = -0.42;

    const fieldBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x0d131c, roughness: 0.9 }),
    );
    fieldBoard.position.set(0, 0.35, -0.2);
    blindsightGroup.add(fieldBoard);

    // Concentric perimeter rings centered on left visual field
    [0.2, 0.36, 0.52].forEach((r) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.006, r, 48),
        new THREE.MeshBasicMaterial({ color: 0x263548, side: THREE.DoubleSide }),
      );
      ring.position.set(-0.38, 0.48, -0.18);
      blindsightGroup.add(ring);
    });

    const scotomaDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 36, Math.PI * 0.55, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({
        color: 0xe45d5d,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      }),
    );
    scotomaDisc.position.set(-0.38, 0.48, -0.17);
    blindsightGroup.add(scotomaDisc);

    const movingTarget = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0x45d6c1 }),
    );
    blindsightGroup.add(movingTarget);

    const choiceRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.015, 12, 32),
      new THREE.MeshBasicMaterial({ color: 0x45d6c1 }),
    );
    blindsightGroup.add(choiceRing);

    // Pathway nodes: LGN -> V1 (top) and LGN -> hMT+ (bottom curve)
    const lgnNode = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x45d6c1, emissive: 0x0f766e }),
    );
    lgnNode.position.set(0.18, 0.48, -0.15);
    blindsightGroup.add(lgnNode);

    const v1Node = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xe45d5d, emissive: 0x7a120a }),
    );
    v1Node.position.set(0.78, 0.68, -0.15);
    blindsightGroup.add(v1Node);

    const hmtNode = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x45d6c1, emissive: 0x0f766e }),
    );
    hmtNode.position.set(0.78, 0.28, -0.15);
    blindsightGroup.add(hmtNode);

    const v1Curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.18, 0.48, -0.15),
      new THREE.Vector3(0.48, 0.68, -0.15),
      new THREE.Vector3(0.78, 0.68, -0.15),
    );
    const v1Tube = new THREE.Mesh(
      new THREE.TubeGeometry(v1Curve, 20, 0.014, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xe45d5d }),
    );
    blindsightGroup.add(v1Tube);

    const bypassCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.18, 0.48, -0.15),
      new THREE.Vector3(0.48, 0.26, -0.15),
      new THREE.Vector3(0.78, 0.28, -0.15),
    );
    const bypassTube = new THREE.Mesh(
      new THREE.TubeGeometry(bypassCurve, 20, 0.016, 8, false),
      new THREE.MeshBasicMaterial({ color: 0x45d6c1 }),
    );
    blindsightGroup.add(bypassTube);

    const bypassPulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xdce5ee }),
    );
    blindsightGroup.add(bypassPulse);
    scene.add(blindsightGroup);

    // 4. ALIEN HAND GROUP (Full-frame tailored coat torso + side-reaching sculpted hands)
    const alienGroup = new THREE.Group();
    alienGroup.rotation.x = 0.25;

    const coatBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.04, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x151b23, roughness: 0.92 }),
    );
    coatBody.position.set(0, -0.05, 0);
    alienGroup.add(coatBody);

    // Tailored lapels forming a V-collar
    const lapelMat = new THREE.MeshStandardMaterial({ color: 0x1e2632, roughness: 0.88 });
    const leftLapel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.85), lapelMat);
    leftLapel.position.set(-0.22, -0.015, -0.58);
    leftLapel.rotation.y = 0.28;
    alienGroup.add(leftLapel);

    const rightLapel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.85), lapelMat);
    rightLapel.position.set(0.22, -0.015, -0.58);
    rightLapel.rotation.y = -0.28;
    alienGroup.add(rightLapel);

    const garmentStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.025, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x1b232e, roughness: 0.88 }),
    );
    garmentStrip.position.set(0, -0.015, 0.12);
    alienGroup.add(garmentStrip);

    const buttons: THREE.Mesh[] = [-0.24, 0.04, 0.32].map((z) => {
      const b = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.04, 0.016, 24),
        new THREE.MeshPhysicalMaterial({ color: 0x263140, roughness: 0.35, clearcoat: 0.45 }),
      );
      b.position.set(0, 0.008, z);
      alienGroup.add(b);
      return b;
    });

    const rightHand = buildArticulatedHand(0xd4a58f, 0x45d6c1, false);
    const leftHand = buildArticulatedHand(0xd4a58f, 0xe45d5d, true);
    rightHand.group.rotation.y = 1.08;
    leftHand.group.rotation.y = -1.08;
    alienGroup.add(rightHand.group);
    alienGroup.add(leftHand.group);

    const graspCylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.22, 20),
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.3, clearcoat: 0.4 }),
    );
    graspCylinder.position.set(0.2, 0.06, -0.02);
    alienGroup.add(graspCylinder);
    scene.add(alienGroup);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let lastTime = performance.now();
    let localProgress = propsRef.current.progress01;

    const tick = (now: number) => {
      if (disposed) return;
      animId = requestAnimationFrame(tick);

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const {
        mode: m,
        conditionId: cond,
        progress01: extProgress,
        playing: isPlaying,
        speed: spd,
        onAdvanceProgress: adv,
        onTelemetry: emit,
      } = propsRef.current;

      if (isPlaying) {
        localProgress = (localProgress + dt * 0.16 * spd) % 1;
        adv?.(localProgress);
      } else {
        localProgress = extProgress;
      }

      const pose = evaluateSimulation(cond, localProgress);
      emit?.(pose.telemetry);

      simPolar.visible = m === 'neglect' || m === 'blindsight';
      openingGroup.visible = m === 'opening';
      neglectGroup.visible = m === 'neglect';
      blindsightGroup.visible = m === 'blindsight';
      alienGroup.visible = m === 'alien-hand';

      if (m === 'opening') {
        spotlightCone.position.x = pose.spotlightX;
        spotlightRing.position.x = pose.spotlightX;
        trackingSpheres.forEach((s, idx) => {
          const ang = localProgress * Math.PI * 2 + idx * 1.05;
          const r = 0.26 + (idx % 2) * 0.16;
          s.position.set(
            pose.spotlightX * 0.65 + Math.cos(ang) * r,
            0.08,
            Math.sin(ang) * r,
          );
        });
        unexpectedBall.position.x = pose.unexpectedStimulusX;
        const ballMat = unexpectedBall.material as THREE.MeshPhysicalMaterial;
        ballMat.color.setHex(pose.unexpectedDetected ? 0x14b8a6 : 0xd92d20);
        ballMat.emissive.setHex(pose.unexpectedDetected ? 0x0f766e : 0x450a0a);
      } else if (m === 'neglect') {
        gazeBeam.position.x = -0.35 + Math.sin(pose.scanAngleRad) * 0.55;
        pose.plateItemsCancelled.forEach((cancelled, idx) => {
          const mat = plateTargets[idx].material as THREE.MeshBasicMaterial;
          mat.color.setHex(cancelled ? 0x45d6c1 : 0xe45d5d);
          cancelSlashes[idx].visible = cancelled;
          sheetSlashes[idx].visible = cancelled;
        });
        (hemianopiaVeil.material as THREE.MeshBasicMaterial).opacity =
          pose.hemianopiaVeilOpacity;
      } else if (m === 'blindsight') {
        movingTarget.position.set(pose.movingTargetX * 0.55 - 0.15, 0.48 + pose.movingTargetY * 0.55, -0.14);
        choiceRing.position.set(
          pose.forcedChoicePointerX * 0.55 - 0.15,
          0.48 + pose.forcedChoicePointerY * 0.55,
          -0.13,
        );
        const v1Intact = pose.v1SignalStrength > 0.5;
        (v1Tube.material as THREE.MeshBasicMaterial).color.setHex(v1Intact ? 0x14b8a6 : 0xd92d20);
        (v1Node.material as THREE.MeshStandardMaterial).color.setHex(v1Intact ? 0x14b8a6 : 0xd92d20);
        bypassPulse.position.copy(bypassCurve.getPoint(localProgress));
      } else if (m === 'alien-hand') {
        rightHand.group.position.set(
          pose.rightHandPos[0] * 1.15,
          pose.rightHandPos[1] + 0.04,
          pose.rightHandPos[2] - 0.14,
        );
        leftHand.group.position.set(
          pose.leftHandPos[0] * 1.15,
          pose.leftHandPos[1] + 0.04,
          pose.leftHandPos[2] + 0.14,
        );
        rightHand.knuckles.forEach((k) => {
          k.rotation.x = pose.rightHandCurl * 0.72;
        });
        rightHand.tipJoints.forEach((tj) => {
          tj.rotation.x = pose.rightHandCurl * 0.65;
        });
        leftHand.knuckles.forEach((k) => {
          k.rotation.x = pose.leftHandCurl * 0.72;
        });
        leftHand.tipJoints.forEach((tj) => {
          tj.rotation.x = pose.leftHandCurl * 0.65;
        });
        pose.buttonStates.forEach((fastened, idx) => {
          const mat = buttons[idx].material as THREE.MeshPhysicalMaterial;
          mat.emissive.setHex(fastened ? 0x0f766e : 0x451212);
          mat.emissiveIntensity = 0.45;
        });
        graspCylinder.visible = cond === 'alien-hand-frontal';
        if (pose.graspObjectHeld) {
          graspCylinder.position.set(
            pose.rightHandPos[0],
            pose.rightHandPos[1] + 0.03,
            pose.rightHandPos[2] - 0.06,
          );
        } else {
          graspCylinder.position.set(0.2, 0.06, -0.02);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      ro.disconnect();
      controls.dispose();
      simBgIco.dispose();
      (simBgPts.material as THREE.Material).dispose();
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
      <div
        className="pointer-events-none absolute top-3.5 left-4 font-mono-tech text-[11px] uppercase tracking-[0.12em]"
        style={{ color: 'var(--ink-muted)' }}
      >
        Experimental Simulation Viewport
      </div>
      <div
        className="pointer-events-none absolute top-3.5 right-4 font-mono-tech px-2 py-0.5 text-[10px] uppercase tracking-wider"
        style={{
          backgroundColor: 'rgba(17, 25, 35, 0.85)',
          color: 'var(--ink-muted)',
          border: '1px solid var(--border)',
          borderRadius: '4px',
        }}
      >
        Simulated
      </div>
      {mode === 'alien-hand' && (
        <svg className="pointer-events-none absolute inset-0 w-full h-full">
          <line x1="62%" y1="42%" x2="72%" y2="30%" stroke="#45D6C1" strokeWidth="1.1" strokeOpacity="0.8" />
          <circle cx="62%" cy="42%" r="3.5" fill="#45D6C1" />
          <line x1="38%" y1="58%" x2="26%" y2="70%" stroke="#E45D5D" strokeWidth="1.1" strokeOpacity="0.8" />
          <circle cx="38%" cy="58%" r="3.5" fill="#E45D5D" />
        </svg>
      )}
      {mode === 'alien-hand' && (
        <>
          <div
            className="pointer-events-none absolute text-xs font-medium whitespace-nowrap"
            style={{ left: '66%', top: '26%', color: 'var(--ink)' }}
          >
            {conditionId === 'alien-hand-frontal'
              ? 'Right Hand · Forced Grasp'
              : 'Right Hand · Fastening'}
          </div>
          <div
            className="pointer-events-none absolute text-xs font-medium whitespace-nowrap"
            style={{ left: '10%', top: '71%', color: 'var(--ink)' }}
          >
            {conditionId === 'alien-hand-posterior'
              ? 'Left Hand · Levitation'
              : 'Left Hand · Unbuttoning'}
          </div>
        </>
      )}
      {stageTag && (
        <div
          className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-medium"
          style={{ color: 'var(--ink-muted)' }}
        >
          {stageTag}
        </div>
      )}
    </div>
  );
};
