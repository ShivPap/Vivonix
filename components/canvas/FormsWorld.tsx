"use client";
/* three.js uniforms are mutated inside useFrame, outside React's render (see HomeWorld.tsx). */
/* eslint-disable react-hooks/immutability */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { DIAGRAM_POINTS } from "@/lib/diagrams";
import { FORM_IDS, buildForms } from "@/lib/forms";
import { rng } from "@/lib/random";
import { frame, useStore } from "@/lib/store";
import { LIVE, MIST, STEEL } from "./colors";

const K = FORM_IDS.length;
const v = new THREE.Vector3();
const dir = new THREE.Vector3();

/**
 * Inner pages: one particle field that swirls from form to form as you scroll (CLAUDE.md 6.4,
 * simplified: forms are precomputed point sets, morphing on the GPU). Particles are steel at
 * rest and turn live while they move; the pointer gently pushes them aside.
 */
export function FormsWorld() {
  const tier = useStore((s) => s.tier);
  const { camera, size } = useThree();
  const count = tier === "high" ? DIAGRAM_POINTS : Math.floor(DIAGRAM_POINTS * 0.6);
  const group = useRef<THREE.Group>(null);
  const weights = useMemo(() => new Float32Array(K), []);
  const wide = useRef(0);

  const geometry = useMemo(() => {
    const forms = buildForms();
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(forms[0].slice(), 3));
    forms.forEach((f, k) => g.setAttribute(`aF${k}`, new THREE.BufferAttribute(f, 3)));
    const r = rng(1999);
    const rand = new Float32Array(DIAGRAM_POINTS * 4);
    for (let i = 0; i < DIAGRAM_POINTS; i++) rand.set([r(), r(), r(), r() * Math.PI * 2], i * 4);
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
    return g;
  }, []);
  useEffect(() => geometry.setDrawRange(0, count), [geometry, count]);

  const material = useMemo(() => {
    const attrs = FORM_IDS.map((_, k) => `attribute vec3 aF${k};`).join("\n");
    const sum = FORM_IDS.map((_, k) => `aF${k} * uW[${k}]`).join(" + ");
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: {
        uW: { value: new Array<number>(K).fill(0) },
        uTurb: { value: 0 },
        uTime: { value: 0 },
        uPx: { value: 1 },
        uPointer: { value: new THREE.Vector3(99, 99, 0) },
        uSteel: { value: new THREE.Color(STEEL).multiplyScalar(1.3) },
        uMist: { value: new THREE.Color(MIST).multiplyScalar(1.2) },
        uLive: { value: new THREE.Color(LIVE).multiplyScalar(2) },
      },
      vertexShader: /* glsl */ `
        ${attrs}
        attribute vec4 aRand;
        uniform float uW[${K}];
        uniform float uTurb;
        uniform float uTime;
        uniform float uPx;
        uniform vec3 uPointer;
        varying float vA;
        varying float vMove;
        varying float vMist;
        void main() {
          float sw = 0.0;
          for (int k = 0; k < ${K}; k++) sw += uW[k];
          vec3 p = (${sum}) / max(sw, 1e-5);
          float ph = aRand.w;
          vec3 swirl = vec3(sin(p.y * 3.1 + uTime * 1.3 + ph), sin(p.z * 2.7 + uTime * 1.1 + ph * 1.7) * 0.6, cos(p.x * 2.9 + uTime * 1.2 + ph * 0.7));
          p += swirl * uTurb * 0.45;
          p += vec3(sin(uTime * 0.7 + ph), cos(uTime * 0.6 + ph * 1.3), sin(uTime * 0.5 + ph * 0.5)) * 0.01;
          vec4 world = modelMatrix * vec4(p, 1.0);
          // The pointer gently pushes nearby particles away.
          vec3 away = world.xyz - uPointer;
          float d = length(away.xy);
          float push = smoothstep(0.7, 0.0, d) * 0.28;
          world.xy += normalize(away.xy + 1e-4) * push;
          vec4 mv = viewMatrix * world;
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (1.0 + aRand.y * 1.6) * uPx / -mv.z;
          vMove = clamp(uTurb + push * 3.0, 0.0, 1.0);
          vA = 0.55 + 0.25 * sin(uTime * 1.7 + ph * 3.0);
          vMist = step(0.55, aRand.z);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSteel;
        uniform vec3 uMist;
        uniform vec3 uLive;
        varying float vA;
        varying float vMove;
        varying float vMist;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.05, d) * vA;
          if (a < 0.01) discard;
          vec3 rest = mix(uSteel, uMist, vMist);
          gl_FragColor = vec4(mix(rest, uLive, vMove), a);
        }
      `,
    });
  }, []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      (camera as THREE.PerspectiveCamera).clearViewOffset();
    },
    [geometry, material, camera],
  );

  useFrame((three, dt) => {
    const delta = Math.min(dt, 0.05);
    const u = material.uniforms;
    const time = three.clock.elapsedTime;
    const w = size.width;
    const h = size.height;
    const narrow = w / h < 0.9;
    u.uTime.value = time;
    u.uPx.value = Math.min(three.gl.getPixelRatio(), 2) * h * 0.03;

    // Crossfade toward the form the page is showing.
    const target = Math.max(0, (FORM_IDS as string[]).indexOf(frame.form));
    let a = 0;
    let b = 0;
    for (let k = 0; k < K; k++) {
      weights[k] = THREE.MathUtils.damp(weights[k], k === target ? 1 : 0, 2.4, delta);
      u.uW.value[k] = weights[k];
      if (weights[k] > a) {
        b = a;
        a = weights[k];
      } else if (weights[k] > b) b = weights[k];
    }
    u.uTurb.value = Math.min(1, 4 * a * b);

    // The intro owns the camera until it lands; the forms appear after it.
    const ready = useStore.getState().introPhase === "done";
    if (group.current) group.current.visible = ready;
    if (!ready) return;

    // Camera: fixed, the form sits to the right of the text (above it on phones).
    camera.position.set(0, 0, narrow ? 7.5 : 6.2);
    camera.lookAt(0, 0, 0);
    const cam = camera as THREE.PerspectiveCamera;
    wide.current = THREE.MathUtils.damp(wide.current, frame.formWide && !narrow ? 1 : 0, 3, delta);
    cam.setViewOffset(w, h, narrow ? 0 : -w * (0.22 + 0.11 * wide.current), narrow ? h * 0.24 : 0, w, h);
    cam.updateMatrixWorld();

    if (group.current) {
      // A gentle sway rather than a full turn, so flat forms never go edge-on.
      group.current.rotation.y = Math.sin(time * 0.22) * 0.45 + frame.pointer.x * 0.25;
      group.current.rotation.x = -frame.pointer.y * 0.12;
      group.current.scale.setScalar(1 - 0.35 * wide.current);
    }

    // Pointer position on the z = 0 plane, for the push.
    v.set(frame.pointer.x, frame.pointer.y, 0.5).unproject(cam);
    dir.copy(v).sub(cam.position).normalize();
    const t = -cam.position.z / dir.z;
    (u.uPointer.value as THREE.Vector3).copy(cam.position).addScaledVector(dir, t);
  });

  return (
    <group ref={group}>
      <points geometry={geometry} material={material} frustumCulled={false} raycast={() => null} />
    </group>
  );
}
