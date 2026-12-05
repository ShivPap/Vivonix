"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { city, landmarks } from "@/lib/city";
import { frame, useStore } from "@/lib/store";
import { createCityMaterials, spreadUniforms, windowUniforms } from "./cityMaterials";
import { buildRealGeometry } from "./HomeWorld";
import { LIVE } from "./colors";

const NO_RAYCAST = () => null;
const target = new THREE.Vector3();

/**
 * The Zones page: the four zone sculptures from the home city, standing together in order.
 * The zone being read stands lit while the others step back; on "how it connects" and the
 * journey all four are lit. The camera holds steady with a slow drift.
 * Section index (frame.zoneProgress): 0 opening, 1..4 the zones, 5 how it connects, 6 journey.
 */
export function ZonesWorld() {
  const tier = useStore((s) => s.tier) ?? "medium";
  const { camera, size } = useThree();
  const materials = useMemo(() => createCityMaterials(tier), [tier]);
  const geoms = useMemo(() => landmarks.map((ti) => buildRealGeometry(city.towers[ti], ti)), []);
  const group = useRef<THREE.Group>(null);
  const rings = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const st = useRef({ view: 0, shown: 0, lit: [0, 0, 0, 0] });

  useEffect(
    () => () => {
      geoms.forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    },
    [geoms, materials],
  );
  useEffect(() => {
    frame.vignette = 0.55;
    return () => {
      spreadUniforms.uSpreadRadius.value = 0;
      spreadUniforms.uMorph.value.fill(0);
      spreadUniforms.uTowerDim.value.fill(0);
      spreadUniforms.uTowerFocus.value.fill(0);
      frame.vignette = 0;
      (camera as THREE.PerspectiveCamera).clearViewOffset();
    };
  }, [camera]);

  useFrame((three, dt) => {
    const delta = Math.min(dt, 0.05);
    const time = three.clock.elapsedTime;
    const s = st.current;
    windowUniforms.uTime.value = time;
    const ready = useStore.getState().introPhase === "done";
    if (group.current) group.current.visible = ready;
    if (!ready) return;

    spreadUniforms.uSpreadRadius.value = 999;
    spreadUniforms.uSpreadCenter.value.set(0, -50, 0);
    spreadUniforms.uBand.value.z = 0;
    s.shown = Math.min(1, s.shown + delta / 1.5);
    s.view = THREE.MathUtils.damp(s.view, frame.zoneProgress, 3, delta);

    // Each sculpture stands in its finished form, easing in on arrival.
    const form = s.shown * s.shown * (3 - 2 * s.shown);
    for (let z = 0; z < 4; z++) spreadUniforms.uMorph.value[z] = form;

    // Which zones are lit: the one being read, or all of them before and after the zone list.
    const v = s.view;
    landmarks.forEach((ti, z) => {
      const reading = Math.max(0, 1 - Math.abs(v - (z + 1)) * 1.4);
      const all = v < 0.6 || (v > 4.4 && v < 5.4) ? 1 : 0;
      // On the journey (wide text across the page) the sculptures step right back.
      const goal = v >= 5.4 ? 0 : Math.max(reading, all * 0.75);
      s.lit[z] = THREE.MathUtils.damp(s.lit[z], goal, 3, delta);
      spreadUniforms.uTowerFocus.value[ti] = s.lit[z] * 0.45;
      spreadUniforms.uTowerDim.value[ti] = (1 - s.lit[z]) * (v >= 5.4 ? 1 : 0.9);
      const ring = rings.current[z];
      if (ring) ring.opacity = (0.15 + s.lit[z] * 0.75) * s.shown;
    });

    // Darker behind the wide journey text, so it reads cleanly.
    frame.vignette = THREE.MathUtils.damp(frame.vignette, v >= 5.2 ? 0.95 : 0.55, 3, delta);

    // A steady camera with a very slow drift; the scene sits to the right of the text.
    const narrow = size.width / size.height < 0.9;
    const dist = narrow ? 20 : 12.2;
    const a = 0.95 + Math.sin(time * 0.05) * 0.04 + Math.min(1, v / 6) * 0.25;
    target.set(0.9, 2.3, 1.2);
    camera.position.set(Math.cos(a) * dist, 4.6, Math.sin(a) * dist + 1.2);
    camera.lookAt(target);
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(size.width, size.height, narrow ? 0 : -size.width * 0.22, narrow ? size.height * 0.22 : 0, size.width, size.height);
    cam.updateMatrixWorld();
  });

  return (
    <group ref={group} visible={false}>
      {landmarks.map((ti, z) => {
        // In order along a gentle arc: IdeaForge, AI Studio, AI Foundry, NeuralOrg.
        const ang = (z - 1.5) * 0.34;
        const x = Math.sin(ang) * 5.2;
        const zz = -Math.cos(ang) * 5.2 + 5.2;
        return (
          <group key={ti} position={[x, 0, zz]}>
            <mesh geometry={geoms[z]} material={materials.facade} raycast={NO_RAYCAST} />
            <mesh position-y={-0.05} raycast={NO_RAYCAST}>
              <cylinderGeometry args={[0.95, 1.02, 0.1, 48]} />
              <meshBasicMaterial color="#0c141b" />
            </mesh>
            <mesh rotation-x={-Math.PI / 2} position-y={0.006} raycast={NO_RAYCAST}>
              <ringGeometry args={[1.0, 1.035, 96]} />
              <meshBasicMaterial
                ref={(m) => {
                  rings.current[z] = m;
                }}
                color={new THREE.Color(LIVE).multiplyScalar(2)}
                transparent
                opacity={0}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
