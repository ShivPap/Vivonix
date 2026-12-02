"use client";
/* three.js uniforms are mutated inside useFrame, outside React's render (see HomeWorld.tsx). */
/* eslint-disable react-hooks/immutability */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CITY_RADIUS, SPACING, city } from "@/lib/city";
import { rng } from "@/lib/random";
import { useStore } from "@/lib/store";
import { spreadUniforms, withSpread, type CityMaterials } from "./cityMaterials";
import { MIST, STEEL } from "./colors";

const NO_RAYCAST = () => null;
/** The land the spread reveals runs well past the central city, out into the haze. */
export const GROUND_RADIUS = 34;
const OUTSKIRTS_RADIUS = 22;
const TRAFFIC_RADIUS = 12;

/**
 * Street level, revealed by the spread: asphalt streets on the city grid with lane markings,
 * sidewalks and pools of street light, lit by the sun and catching the towers' shadows; moving
 * traffic; and the rest of the city, block after block, out to the horizon.
 * Lives inside the city group, so local radial distance matches the wave radius.
 */
export function CityGround({ materials }: { materials: CityMaterials }) {
  const tier = useStore((s) => s.tier);
  const cars = tier === "high" ? 1400 : 600;

  const groundGeom = useMemo(() => {
    const g = new THREE.CircleGeometry(GROUND_RADIUS, 160);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  const groundMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, metalness: 0, envMapIntensity: 0.6 });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uMist = { value: new THREE.Color(MIST) };
      shader.uniforms.uSteel = { value: new THREE.Color(STEEL) };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vGround;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = position.xz;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vGround;\nuniform vec3 uMist;\nuniform vec3 uSteel;")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float S = ${SPACING.toFixed(3)};
          vec2 gd = abs(fract(vGround / S) - 0.5) * S;
          float dm = min(gd.x, gd.y);
          float road = 1.0 - step(0.075, dm);
          float walk = step(0.075, dm) * (1.0 - step(0.1, dm));
          float alongX = step(gd.y, gd.x);
          float along = alongX > 0.5 ? vGround.x : vGround.y;
          float centre = (1.0 - step(0.004, alongX > 0.5 ? gd.y : gd.x)) * step(0.5, fract(along * 9.0)) * road;
          vec3 gc = vec3(0.028, 0.033, 0.04);
          gc = mix(gc, vec3(0.014, 0.017, 0.021), road);
          gc = mix(gc, vec3(0.055, 0.06, 0.068), walk);
          diffuseColor.rgb = gc;
          float gCentre = centre;
          float gWalk = walk;`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          vec2 lamp = fract(vGround / (S * 0.5)) - 0.5;
          totalEmissiveRadiance += uMist * gCentre * 0.18 + uSteel * gWalk * smoothstep(0.35, 0.0, length(lamp)) * 0.35;`,
        );
    };
    m.customProgramCacheKey = () => "ground";
    return withSpread(m, "real", "ground");
  }, []);

  /** Blocks beyond the central city: lower towers, thinning out towards the horizon. */
  const outskirts = useMemo(() => {
    const r = rng(611);
    const parts: THREE.BufferGeometry[] = [];
    const n = Math.ceil(OUTSKIRTS_RADIUS / SPACING);
    // A few secondary clusters of mid-rise towers, like neighbourhood centres.
    const clusters = Array.from({ length: 7 }, () => {
      const a = r() * Math.PI * 2;
      const d = 7 + r() * 11;
      return { x: Math.cos(a) * d, z: Math.sin(a) * d, s: 1.2 + r() * 1.8, h: 0.5 + r() * 1.1 };
    });
    let k = 0;
    for (let gx = -n; gx <= n; gx++) {
      for (let gz = -n; gz <= n; gz++) {
        const cx = gx * SPACING;
        const cz = gz * SPACING;
        const d = Math.hypot(cx, cz);
        if (d < CITY_RADIUS + 0.4 || d > OUTSKIRTS_RADIUS) continue;
        // Parks get more common further out.
        if (r() < 0.14 + (d / OUTSKIRTS_RADIUS) * 0.22) continue;
        // Each block holds one large building or two or three smaller ones.
        const lots = r() < 0.55 ? 1 : 2 + Math.floor(r() * 2);
        for (let l = 0; l < lots; l++) {
          const big = lots === 1;
          const w = big ? 0.5 + r() * 0.3 : 0.26 + r() * 0.14;
          const dd = big ? 0.5 + r() * 0.3 : 0.26 + r() * 0.14;
          const x = cx + (big ? (r() - 0.5) * 0.1 : (l % 2 ? 0.2 : -0.2) + (r() - 0.5) * 0.06);
          const z = cz + (big ? (r() - 0.5) * 0.1 : (l > 1 ? 0.2 : -0.2) + (r() - 0.5) * 0.06);
          let h = 0.1 + r() * r() * 0.5 * Math.exp(-(d - CITY_RADIUS) / 9);
          for (const c of clusters) {
            const q = Math.hypot(x - c.x, z - c.z) / c.s;
            if (q < 1) h += c.h * (1 - q) * (0.5 + r() * 0.7);
          }
          h = Math.max(0.08, h);
        const g = new THREE.BoxGeometry(w, h, dd);
        g.translate(0, h / 2, 0);
        const verts = g.attributes.position.count;
        // Facade attributes are per building; positions stay local to the building, so the
        // window grid lines up with each building's own floors.
        g.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array(verts).fill(city.towers.length + 1 + k), 1));
        g.setAttribute("aKind", new THREE.BufferAttribute(new Float32Array(verts).fill(0), 1));
        g.setAttribute("aTop", new THREE.BufferAttribute(new Float32Array(verts).fill(h), 1));
        g.setAttribute("aShape", new THREE.BufferAttribute(new Float32Array(verts).fill(0), 1));
        g.setAttribute("aOffset", new THREE.BufferAttribute(new Float32Array(verts * 3).map((_, i) => (i % 3 === 0 ? x : i % 3 === 2 ? z : 0)), 3));
        parts.push(g);
        k++;
        }
      }
    }
    const merged = mergeGeometries(parts)!;
    parts.forEach((g) => g.dispose());
    return merged;
  }, []);

  const traffic = useMemo(() => {
    const r = rng(404);
    const lines: number[] = [];
    const n = Math.ceil(TRAFFIC_RADIUS / SPACING);
    for (let k = -n; k < n; k++) lines.push((k + 0.5) * SPACING);
    const g = new THREE.BufferGeometry();
    const data = new Float32Array(cars * 4);
    for (let i = 0; i < cars; i++) {
      const axis = r() < 0.5 ? 0 : 1;
      const line = lines[Math.floor(r() * lines.length)];
      const dir = r() < 0.5 ? 1 : -1;
      data.set([axis, line + dir * 0.03, dir * (0.25 + r() * 0.35), r() * 40], i * 4);
    }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(cars * 3), 3));
    g.setAttribute("aData", new THREE.BufferAttribute(data, 4));
    return g;
  }, [cars]);

  const trafficMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        uniforms: {
          uTime: { value: 0 },
          uRadius: spreadUniforms.uSpreadRadius,
          uMist: { value: new THREE.Color(MIST).multiplyScalar(1.6) },
          uSteel: { value: new THREE.Color(STEEL) },
        },
        vertexShader: /* glsl */ `
          attribute vec4 aData;
          uniform float uTime;
          uniform float uRadius;
          varying float vA;
          varying float vHead;
          void main() {
            float span = ${(TRAFFIC_RADIUS * 2).toFixed(2)};
            float t = mod(aData.w + uTime * aData.z, span) - span * 0.5;
            vec3 p = aData.x < 0.5 ? vec3(aData.y, 0.02, t) : vec3(t, 0.02, aData.y);
            float r = length(p.xz);
            vA = step(r, min(uRadius - 0.1, ${(TRAFFIC_RADIUS - 0.5).toFixed(2)}));
            vHead = step(0.0, aData.z);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = vA * 26.0 / -mv.z;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uMist;
          uniform vec3 uSteel;
          varying float vA;
          varying float vHead;
          void main() {
            if (vA < 0.5) discard;
            float d = length(gl_PointCoord - 0.5);
            gl_FragColor = vec4(mix(uSteel, uMist, vHead), smoothstep(0.5, 0.0, d) * 0.9);
          }
        `,
      }),
    [],
  );

  useEffect(
    () => () => {
      groundGeom.dispose();
      groundMat.dispose();
      outskirts.dispose();
      trafficMat.dispose();
      traffic.dispose();
    },
    [groundGeom, groundMat, outskirts, trafficMat, traffic],
  );

  useFrame((s) => {
    trafficMat.uniforms.uTime.value = s.clock.elapsedTime;
  });

  return (
    <group>
      <mesh geometry={groundGeom} material={groundMat} position-y={0.004} receiveShadow raycast={NO_RAYCAST} />
      <mesh geometry={outskirts} material={materials.outskirts} receiveShadow raycast={NO_RAYCAST} />
      <points geometry={traffic} material={trafficMat} frustumCulled={false} raycast={NO_RAYCAST} />
    </group>
  );
}
