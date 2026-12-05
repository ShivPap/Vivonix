"use client";
/* three.js uniforms are mutated inside useFrame, outside React's render (see HomeWorld.tsx). */
/* eslint-disable react-hooks/immutability */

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
const want = new THREE.Vector3();

/**
 * Zone pages: the zone's own landmark from the home page city, standing alone as the page's
 * centrepiece (CLAUDE.md 6.3: the same object carries over from home to its zone page).
 * It tells the page's story with the scroll, never repeating: the page opens on the plain tower;
 * as each capability is read the tower turns a share further into the zone's sculpture and that
 * capability's floors slide outward and light up, base first, climbing as the list goes on.
 * The camera stays steady and only turns slowly round it; the building carries the motion.
 * Scrolling back plays it back.
 */
export function ZoneWorld() {
  const tier = useStore((s) => s.tier) ?? "medium";
  const zone = useStore((s) => s.zonePage);
  const { camera, size } = useThree();
  const materials = useMemo(() => createCityMaterials(tier), [tier]);
  const ti = landmarks[zone];
  const tower = city.towers[ti];
  const geometry = useMemo(() => buildRealGeometry(tower, ti), [tower, ti]);
  const ring = useRef<THREE.Mesh>(null);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const group = useRef<THREE.Group>(null);
  const st = useRef({ shown: 0, view: 0, angle: 0, spin: 0 });
  const scanRing = useRef<THREE.Mesh>(null);
  const scanMat = useRef<THREE.MeshBasicMaterial>(null);
  const orbit = useRef<THREE.Points>(null);
  const orbitMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: {
          uAlpha: { value: 0 },
          uPx: { value: 1 },
          uLive: { value: new THREE.Color(LIVE).multiplyScalar(2) },
          uMist: { value: new THREE.Color("#E6EBEF").multiplyScalar(1.4) },
        },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          uniform float uPx;
          varying float vSeed;
          void main() {
            vSeed = aSeed;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = (1.0 + aSeed * 1.6) * uPx / -mv.z;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uAlpha;
          uniform vec3 uLive;
          uniform vec3 uMist;
          varying float vSeed;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.05, d) * uAlpha * (0.4 + vSeed * 0.6);
            if (a < 0.01) discard;
            gl_FragColor = vec4(mix(uMist, uLive, step(0.55, vSeed)), a);
          }
        `,
      }),
    [],
  );
  /** A loose ring of data points that orbits the floors being read. */
  const orbitGeom = useMemo(() => {
    const n = 260;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    let r = 7;
    const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand() * 0.2;
      const rad = 1.05 + rand() * 0.35;
      pos.set([Math.cos(a) * rad, (rand() - 0.5) * 0.22, Math.sin(a) * rad], i * 3);
      seed[i] = rand();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, []);
  useEffect(
    () => () => {
      orbitGeom.dispose();
      orbitMat.dispose();
    },
    [orbitGeom, orbitMat],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    },
    [geometry, materials],
  );

  // A different zone: replay the opening shapeshift from a tower.
  useEffect(() => {
    st.current.shown = 0;
    st.current.view = 0;
  }, [zone]);

  useEffect(() => {
    // The facade shows its real side everywhere here (no spread wave on this page).
    spreadUniforms.uSpreadRadius.value = 999;
    spreadUniforms.uSpreadCenter.value.set(0, -50, 0);
    spreadUniforms.uTowerDim.value.fill(0);
    spreadUniforms.uTowerFocus.value.fill(0);
    spreadUniforms.uTowerFocus.value[ti] = 0.35;
    frame.vignette = 0.55;
    return () => {
      spreadUniforms.uSpreadRadius.value = 0;
      spreadUniforms.uMorph.value.fill(0);
      spreadUniforms.uBand.value.z = 0;
      spreadUniforms.uTowerFocus.value.fill(0);
      frame.vignette = 0;
      (camera as THREE.PerspectiveCamera).clearViewOffset();
    };
  }, [ti, camera]);

  useFrame((three, dt) => {
    const delta = Math.min(dt, 0.05);
    const time = three.clock.elapsedTime;
    const s = st.current;
    windowUniforms.uTime.value = time;
    const ready = useStore.getState().introPhase === "done";
    if (group.current) group.current.visible = ready;
    if (!ready) return;

    // Keep the facade fully "real" here every frame (the home page uses the same uniforms).
    spreadUniforms.uSpreadRadius.value = 999;
    spreadUniforms.uSpreadCenter.value.set(0, -50, 0);

    // Follow the reading position smoothly.
    s.view = THREE.MathUtils.damp(s.view, frame.zoneProgress, 3, delta);
    const caps = Math.max(1, frame.zoneCaps);
    // 0 at the opening, 1 once the last capability has been read; holds after that.
    const read = THREE.MathUtils.clamp(s.view / caps, 0, 1);

    // The tower becomes the sculpture as the capabilities are read, one share per capability.
    // A gentle fade-in on arrival so it never pops.
    s.shown = Math.min(1, s.shown + delta / 1.2);
    const form = read * read * (3 - 2 * read);
    spreadUniforms.uMorph.value.fill(0);
    spreadUniforms.uMorph.value[zone] = form;

    // The capability being read lights its own band of floors, from the base upward.
    const k = s.view - 1; // 0 .. caps-1 while reading the capabilities
    const inCaps = THREE.MathUtils.clamp(Math.min(s.view - 0.5, caps + 0.5 - s.view) * 2, 0, 1);
    const band = spreadUniforms.uBand.value;
    band.set((THREE.MathUtils.clamp(k, 0, caps - 1) + 0.5) / caps, 0.5 / caps, inCaps * s.shown);

    // A steady camera: it turns slowly round the sculpture over the whole page, and nothing
    // else. The building carries the motion.
    s.angle = 0.6 + read * 0.9 + time * 0.006;

    const narrow = size.width / size.height < 0.9;
    const h = tower.height + 0.4;
    const dist = narrow ? 14 : 9.8;
    target.set(0, h * 0.5, 0);
    want.set(Math.cos(s.angle) * dist, h * 0.62 + 1.4, Math.sin(s.angle) * dist);
    camera.position.copy(want);
    camera.lookAt(target);
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(size.width, size.height, narrow ? 0 : -size.width * 0.22, narrow ? size.height * 0.22 : 0, size.width, size.height);
    cam.updateMatrixWorld();

    // The floors being read: a scan ring rides up to them, and data orbits them.
    const bandRestY = band.x * tower.height;
    const f = band.x;
    const t = spreadUniforms.uMorph.value[zone];
    const bandWorldY = bandRestY; // forms stay solid, so floors keep their height
    if (scanRing.current && scanMat.current) {
      const sr = scanRing.current;
      sr.position.y = THREE.MathUtils.damp(sr.position.y, bandWorldY, 5, delta);
      const base = Math.max(tower.tiers[0].w, tower.tiers[0].d);
      sr.scale.setScalar(base * 0.95 + (zone === 3 ? 0.3 * f * t : 0) + (zone === 2 ? 0.2 : 0) + 0.25);
      scanMat.current.opacity = inCaps * s.shown * 0.85;
      sr.visible = scanMat.current.opacity > 0.01;
    }
    if (orbit.current) {
      s.spin += delta * 0.22;
      orbit.current.position.y = scanRing.current?.position.y ?? bandWorldY;
      orbit.current.rotation.y = s.spin;
      orbitMat.uniforms.uAlpha.value = (0.35 + 0.65 * inCaps) * s.shown;
      orbitMat.uniforms.uPx.value = Math.min(three.gl.getPixelRatio(), 2) * size.height * 0.02;
    }

    if (ring.current && ringMat.current) {
      const t = (time * 0.45) % 1;
      ring.current.scale.setScalar(0.75 + t * 1.1);
      ringMat.current.opacity = (1 - t) * 0.7 * s.shown;
    }
  });

  return (
    <group ref={group} visible={false}>
      <mesh geometry={geometry} material={materials.facade} raycast={NO_RAYCAST} />
      {/* A dark plinth for the sculpture, and a pulse of live data at its base. */}
      <mesh position-y={-0.05} raycast={NO_RAYCAST}>
        <cylinderGeometry args={[1.05, 1.12, 0.1, 64]} />
        <meshBasicMaterial color="#0c141b" />
      </mesh>
      <mesh ref={scanRing} rotation-x={-Math.PI / 2} visible={false} raycast={NO_RAYCAST}>
        <ringGeometry args={[0.985, 1, 96]} />
        <meshBasicMaterial ref={scanMat} color={new THREE.Color(LIVE).multiplyScalar(2.4)} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <points ref={orbit} geometry={orbitGeom} material={orbitMat} frustumCulled={false} raycast={NO_RAYCAST} />
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.005} raycast={NO_RAYCAST}>
        <ringGeometry args={[0.97, 1, 96]} />
        <meshBasicMaterial ref={ringMat} color={new THREE.Color(LIVE).multiplyScalar(2)} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
