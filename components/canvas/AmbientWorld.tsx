"use client";
/* three.js uniforms are mutated inside useFrame, outside React's render (see HomeWorld.tsx). */
/* eslint-disable react-hooks/immutability */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { rng } from "@/lib/random";
import { frame, useStore } from "@/lib/store";
import { LIVE, NIGHT, STEEL } from "./colors";

const NO_RAYCAST = () => null;

/**
 * The background of every page other than home: a dark floor grid running out to the horizon,
 * with pulses of live data travelling along its lines, and fine dust drifting above it. The grid
 * travels toward the viewer as the page scrolls, so every page reads as part of the same world.
 * Under a page's own scene (particle forms, zone sculpture) it is the floor; on pages without
 * one it is the whole scene and holds the camera.
 */
export function AmbientWorld({ ownCamera, floorY }: { ownCamera: boolean; floorY: number }) {
  const tier = useStore((s) => s.tier);
  const { camera, size } = useThree();

  const gridMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uTime: { value: 0 },
          uScroll: { value: 0 },
          uSteel: { value: new THREE.Color(STEEL) },
          uLive: { value: new THREE.Color(LIVE).multiplyScalar(2.2) },
          uNight: { value: new THREE.Color(NIGHT) },
          uCam: { value: new THREE.Vector3() },
        },
        vertexShader: /* glsl */ `
          varying vec3 vW;
          void main() {
            vec4 w = modelMatrix * vec4(position, 1.0);
            vW = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uScroll;
          uniform vec3 uSteel;
          uniform vec3 uLive;
          uniform vec3 uCam;
          varying vec3 vW;
          float h(float n) { return fract(sin(n * 91.345) * 47453.13); }
          void main() {
            float S = 1.4;
            vec2 p = vec2(vW.x, vW.z + uScroll);
            vec2 cell = p / S;
            vec2 g = abs(fract(cell) - 0.5);
            // Lines, anti-aliased by screen-space width.
            vec2 w = fwidth(cell) * 1.2;
            float onX = smoothstep(0.5 - w.x, 0.5, g.x);
            float onZ = smoothstep(0.5 - w.y, 0.5, g.y);
            float line = max(onX, onZ);
            // Pulses of live data running along some of the lines.
            float ix = floor(cell.x + 0.5);
            float iz = floor(cell.y + 0.5);
            float runZ = fract(p.y / 26.0 - uTime * (0.05 + h(ix) * 0.08) + h(ix + 3.0));
            float runX = fract(p.x / 26.0 + uTime * (0.04 + h(iz) * 0.07) + h(iz + 7.0));
            float pz = onX * step(0.72, h(ix + 11.0)) * smoothstep(0.0, 0.03, runZ) * (1.0 - smoothstep(0.03, 0.09, runZ));
            float px = onZ * step(0.78, h(iz + 19.0)) * smoothstep(0.0, 0.03, runX) * (1.0 - smoothstep(0.03, 0.09, runX));
            float pulse = max(pz, px);
            // Fade with distance, so the grid dissolves into the night at the horizon.
            float d = length(vW - uCam);
            float fade = 1.0 - smoothstep(6.0, 34.0, d);
            vec3 col = uSteel * line * 0.55 + uLive * pulse;
            float a = (line * 0.34 + pulse * 1.0) * fade;
            if (a < 0.003) discard;
            gl_FragColor = vec4(col, a);
          }
        `,
      }),
    [],
  );

  const dustCount = tier === "high" ? 700 : 350;
  const dust = useMemo(() => {
    const r = rng(303);
    const pos = new Float32Array(dustCount * 3);
    const seed = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      pos.set([(r() - 0.5) * 30, r() * 9 - 1, (r() - 0.5) * 30], i * 3);
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [dustCount]);
  const dustMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uScroll: { value: 0 }, uColor: { value: new THREE.Color(STEEL) } },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          uniform float uTime;
          uniform float uScroll;
          varying float vA;
          void main() {
            vec3 p = position;
            p.y = mod(p.y + uTime * (0.04 + aSeed * 0.08) + 1.0, 9.0) - 1.0;
            p.z = mod(p.z + uScroll * (0.3 + aSeed * 0.7) + 15.0, 30.0) - 15.0;
            p.x += sin(uTime * 0.2 + aSeed * 30.0) * 0.3;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = (1.0 + aSeed * 2.0) * (20.0 / -mv.z);
            vA = 0.2 + aSeed * 0.4;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vA);
          }
        `,
      }),
    [],
  );

  useEffect(
    () => () => {
      gridMat.dispose();
      dustMat.dispose();
      dust.dispose();
    },
    [gridMat, dustMat, dust],
  );

  useEffect(() => {
    if (!ownCamera) return;
    frame.vignette = 0.3;
    return () => {
      frame.vignette = 0;
      (camera as THREE.PerspectiveCamera).clearViewOffset();
    };
  }, [ownCamera, camera]);

  useFrame((three) => {
    const time = three.clock.elapsedTime;
    const scroll = typeof window !== "undefined" ? window.scrollY / window.innerHeight : 0;
    gridMat.uniforms.uTime.value = time;
    gridMat.uniforms.uScroll.value = scroll * 4.5;
    dustMat.uniforms.uTime.value = time;
    dustMat.uniforms.uScroll.value = scroll * 2;

    if (ownCamera && useStore.getState().introPhase === "done") {
      // A slow drift and a little parallax with the pointer.
      camera.position.set(Math.sin(time * 0.04) * 0.4 + frame.pointer.x * 0.1, 1.5 + frame.pointer.y * 0.05, 9);
      camera.lookAt(0, 0.3, 0);
      const cam = camera as THREE.PerspectiveCamera;
      if (cam.view) cam.clearViewOffset();
      cam.updateMatrixWorld();
    }
    (gridMat.uniforms.uCam.value as THREE.Vector3).copy(camera.position);
  });

  const narrow = size.width / size.height < 0.9;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={floorY} material={gridMat} raycast={NO_RAYCAST} renderOrder={-5}>
        <planeGeometry args={[90, 90, 1, 1]} />
      </mesh>
      <points geometry={dust} material={dustMat} frustumCulled={false} raycast={NO_RAYCAST} scale={narrow ? 0.8 : 1} />
    </group>
  );
}
