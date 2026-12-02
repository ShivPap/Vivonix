"use client";
/* three.js uniforms are mutated inside useFrame, outside React's render (see HomeWorld.tsx). */
/* eslint-disable react-hooks/immutability */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { city, closeUpDirections, landmarks } from "@/lib/city";
import { DIAGRAM_POINTS, buildDiagrams } from "@/lib/diagrams";
import { blendAt, stops } from "@/lib/tour";
import { zoneStories } from "@/content/story";
import { frame, useStore } from "@/lib/store";
import { LIVE, MIST } from "./colors";

const NO_RAYCAST = () => null;
const SHAPES = 5;
/**
 * Set to false to swap shapes with a plain retract-and-rise instead of a shapeshift.
 * (Client: keep the shapeshift only if it looks right.)
 */
export const SHAPESHIFT = true;

const STOP_OF = [...zoneStories.map((z) => stops.findIndex((s) => s.id === z.slug)), stops.findIndex((s) => s.id === "platform")];

/**
 * Diagrams that rise out of each zone landmark as the camera arrives, and shapeshift into the
 * next zone's diagram as it moves on. Lives inside the city group (city coordinates).
 */
export function ZoneDiagrams() {
  const tier = useStore((s) => s.tier);
  const { size } = useThree();
  const count = tier === "high" ? DIAGRAM_POINTS : Math.floor(DIAGRAM_POINTS * 0.6);

  const geometry = useMemo(() => {
    const { targets, rand } = buildDiagrams();
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(targets[0].slice(), 3));
    targets.forEach((t, k) => g.setAttribute(`aT${k}`, new THREE.BufferAttribute(t, 3)));
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
    return g;
  }, []);
  useEffect(() => geometry.setDrawRange(0, count), [geometry, count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: {
          uW: { value: new Array<number>(SHAPES).fill(0) },
          uAnchor: { value: Array.from({ length: SHAPES }, () => new THREE.Vector3()) },
          uScale: { value: new Array<number>(SHAPES).fill(1) },
          uRoof: { value: new THREE.Vector3() },
          uEmerge: { value: 0 },
          uTurb: { value: 0 },
          uTime: { value: 0 },
          uPx: { value: 1 },
          uMist: { value: new THREE.Color(MIST).multiplyScalar(1.5) },
          uLive: { value: new THREE.Color(LIVE).multiplyScalar(2.2) },
        },
        vertexShader: /* glsl */ `
          attribute vec3 aT0; attribute vec3 aT1; attribute vec3 aT2; attribute vec3 aT3; attribute vec3 aT4;
          attribute vec4 aRand;
          uniform float uW[${SHAPES}];
          uniform vec3 uAnchor[${SHAPES}];
          uniform float uScale[${SHAPES}];
          uniform vec3 uRoof;
          uniform float uEmerge;
          uniform float uTurb;
          uniform float uTime;
          uniform float uPx;
          varying float vA;
          varying float vLive;
          vec3 at(int k, vec3 t) { return uAnchor[k] + t * uScale[k]; }
          void main() {
            float sw = uW[0] + uW[1] + uW[2] + uW[3] + uW[4] + 1e-5;
            vec3 p = (at(0, aT0) * uW[0] + at(1, aT1) * uW[1] + at(2, aT2) * uW[2] + at(3, aT3) * uW[3] + at(4, aT4) * uW[4]) / sw;
            // Shapeshift: mid-morph the points swirl, then lock into the new form.
            float ph = aRand.w;
            vec3 swirl = vec3(
              sin(p.y * 3.1 + uTime * 1.3 + ph),
              sin(p.z * 2.7 + uTime * 1.1 + ph * 1.7) * 0.6,
              cos(p.x * 2.9 + uTime * 1.2 + ph * 0.7)
            );
            p += swirl * uTurb * 0.3;
            // Idle: a slight shimmer, so the diagram is alive while you read.
            p += vec3(sin(uTime * 0.8 + ph), cos(uTime * 0.7 + ph * 1.3), sin(uTime * 0.6 + ph * 0.5)) * 0.006;
            // Rise out of the roof, a few points at a time.
            float e = clamp(uEmerge * 1.35 - aRand.x * 0.35, 0.0, 1.0);
            e = e * e * (3.0 - 2.0 * e);
            vec3 q = mix(uRoof, p, e);
            q.y += sin(e * 3.14159) * 0.25 * (1.0 - aRand.x);
            vec4 mv = modelViewMatrix * vec4(q, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = (1.1 + aRand.y * 1.7) * uPx / -mv.z;
            vA = e * (0.6 + 0.2 * sin(uTime * 2.0 + ph * 3.0)) * (1.0 - uTurb * 0.45);
            vLive = step(0.72, aRand.z) + uTurb * 0.15;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uMist;
          uniform vec3 uLive;
          varying float vA;
          varying float vLive;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.05, d) * vA;
            if (a < 0.01) discard;
            gl_FragColor = vec4(mix(uMist, uLive, clamp(vLive, 0.0, 1.0)), a);
          }
        `,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((three) => {
    const pos = frame.storyEased;
    const u = material.uniforms;
    const narrow = size.width / size.height < 0.9;
    u.uTime.value = three.clock.elapsedTime;
    u.uPx.value = Math.min(three.gl.getPixelRatio(), 2) * size.height * 0.022;

    const w = STOP_OF.map((k) => blendAt(pos, k));
    let total = 0;
    w.forEach((x) => (total += x));

    // Where each diagram floats: beside its landmark, on the open side of the frame.
    landmarks.forEach((li, z) => {
      const L = city.towers[li];
      const [dx, dz] = closeUpDirections[z];
      const side = narrow ? 1.05 : 1.35;
      (u.uAnchor.value[z] as THREE.Vector3).set(
        L.x - dz * side,
        narrow ? L.height * 0.62 : L.height * 0.7 + 0.35,
        L.z + dx * side,
      );
      u.uScale.value[z] = narrow ? 0.8 : 1;
    });
    (u.uAnchor.value[4] as THREE.Vector3).set(0, 0, 0);
    u.uScale.value[4] = 1;

    // Top two shapes: their balance drives the swirl; the lead one is where points emerge from.
    let a = 0;
    let b = -1;
    w.forEach((x, k) => {
      if (x > w[a]) {
        b = a;
        a = k;
      } else if (k !== a && (b < 0 || x > w[b])) b = k;
    });
    const wa = w[a];
    const wb = b >= 0 ? w[b] : 0;

    if (SHAPESHIFT) {
      w.forEach((x, k) => (u.uW.value[k] = x));
      u.uTurb.value = Math.min(1, 4 * wa * wb);
      u.uEmerge.value = Math.min(1, total);
    } else {
      // Fallback: one shape at a time; it sinks back into its roof before the next rises.
      w.forEach((_, k) => (u.uW.value[k] = k === a ? 1 : 0));
      u.uTurb.value = 0;
      u.uEmerge.value = Math.max(0, wa * 2 - 1);
    }

    const lead = a < 4 ? city.towers[landmarks[a]] : city.towers[city.destination];
    (u.uRoof.value as THREE.Vector3).set(lead.x, lead.height + 0.05, lead.z);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} raycast={NO_RAYCAST} renderOrder={5} />;
}
