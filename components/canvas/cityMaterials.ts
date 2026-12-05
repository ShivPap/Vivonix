import * as THREE from "three";
import { rng } from "@/lib/random";
import type { Tier } from "@/lib/store";
import { city } from "@/lib/city";
import { LIVE, MIST } from "./colors";

const TOWER_COUNT = city.towers.length;

/**
 * Tower materials. Metal and stone towers get procedural windows that light up as the
 * city comes alive and flicker gently; glass towers are smoked glass (CLAUDE.md 3).
 */

let textures: { brushed: THREE.CanvasTexture; grain: THREE.CanvasTexture } | null = null;

function makeBrushed() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const r = rng(21);
  ctx.fillStyle = "rgb(120,120,120)";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = r() * 256;
    const v = 90 + r() * 80;
    ctx.strokeStyle = `rgba(${v},${v},${v},${0.2 + r() * 0.3})`;
    ctx.lineWidth = 0.5 + r();
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.lineTo(x + (r() - 0.5) * 2, 266);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

function makeGrain() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const r = rng(5);
  for (let i = 0; i < size * size; i++) {
    const v = 110 + (r() + r() + r() - 1.5) * 70;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

export function prepareCityTextures(gl?: THREE.WebGLRenderer) {
  if (!textures) textures = { brushed: makeBrushed(), grain: makeGrain() };
  if (gl) {
    gl.initTexture(textures.brushed);
    gl.initTexture(textures.grain);
  }
  return textures;
}

/** Shared by every window material, animated once per frame. */
export const windowUniforms = {
  uTime: { value: 0 },
  /** 0..1: share of windows lit. */
  uWindows: { value: 0.15 },
  uWindowColor: { value: new THREE.Color(MIST).multiplyScalar(1.6) },
};

function withWindows<T extends THREE.MeshStandardMaterial>(m: T, density: [number, number]) {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, windowUniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float aSeed;
        varying vec3 vLocalPos;
        varying vec3 vLocalNormal;
        varying float vSeed;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vLocalPos = position;
        vLocalNormal = normal;
        vSeed = aSeed;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;
        uniform float uWindows;
        uniform vec3 uWindowColor;
        varying vec3 vLocalPos;
        varying vec3 vLocalNormal;
        varying float vSeed;
        float vxHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        {
          vec3 an = abs(vLocalNormal);
          float side = step(an.y, 0.5);
          bool facesX = an.x > an.z;
          vec2 cell = facesX ? vec2(vLocalPos.z, vLocalPos.y) : vec2(vLocalPos.x, vLocalPos.y);
          vec2 g = cell * vec2(${density[0].toFixed(1)}, ${density[1].toFixed(1)});
          vec2 f = fract(g);
          float win = step(0.2, f.x) * step(f.x, 0.8) * step(0.28, f.y) * step(f.y, 0.72);
          vec2 id = floor(g) + vec2(vSeed * 17.0, facesX ? 9.0 : 0.0) + sign(facesX ? vLocalNormal.x : vLocalNormal.z) * 31.0;
          float h = vxHash(id);
          float lit = step(1.0 - uWindows * 0.6, h);
          float flick = 0.7 + 0.3 * sin(uTime * (0.6 + h * 2.5) + h * 40.0);
          float above = step(0.08, vLocalPos.y);
          totalEmissiveRadiance += uWindowColor * win * lit * side * flick * above * (0.35 + h * 0.65);
        }`,
      );
  };
  m.customProgramCacheKey = () => `windows-${density.join("-")}`;
  return m;
}

/**
 * The spread (client direction): after the city lands, a wave runs outward from its centre and
 * turns the abstract fragments into realistic buildings. Both looks are drawn; each discards
 * the side of the wave it doesn't own, and a thin band of live light marks the front.
 */
export const spreadUniforms = {
  uSpreadCenter: { value: new THREE.Vector3() },
  /** World-space radius of the wave around the city centre. */
  uSpreadRadius: { value: 0 },
  uSpreadLive: { value: new THREE.Color(LIVE).multiplyScalar(3) },
  /** Per tower: 1 when its district is out of focus (zone stops), and focus highlight. */
  uTowerDim: { value: new Array<number>(TOWER_COUNT).fill(0) },
  uTowerFocus: { value: new Array<number>(TOWER_COUNT).fill(0) },
  /** Dim for the buildings beyond the central city (outskirts). */
  uOuterDim: { value: 0 },
  /** Shapeshift of each zone landmark (0 = tower, 1 = the zone's sculpture). */
  uMorph: { value: [0, 0, 0, 0] },
  /**
   * Zone pages: a band of a landmark's floors lit as "active" (the capability being read).
   * x = band centre and y = half-width, as fractions of the tower height; z = strength.
   */
  uBand: { value: new THREE.Vector3(0.5, 0.1, 0) },
};

/**
 * The landmark shapeshift (client request: the buildings themselves change shape).
 * A landmark is built from stacked floor slabs; each zone moves its slabs into its own form:
 *   0 IdeaForge   the tower twists and blooms open, ideas opening out
 *   1 AI Studio   the floors separate into offset layers, like a network's layers
 *   2 AI Foundry  the slabs taper and turn into a faceted crystal
 *   3 NeuralOrg   the floors cantilever out in a spiral of branches, like nerves
 * slab.x = the slab's centre height at rest, slab.y = its height fraction up the tower.
 */
const SLAB_GLSL = /* glsl */ `
  uniform float uMorph[4];
  uniform vec3 uBand;
  // Every form stays solid: floors only turn, shift sideways a little and change width, and
  // never move apart vertically, so the building never looks broken (client direction).
  void vxSlab(int zi, float t, vec2 slab, out float ang, out vec3 off, out vec2 scl) {
    float f = slab.y;
    ang = 0.0; off = vec3(0.0); scl = vec2(1.0);
    if (zi == 0) {
      // IdeaForge: a tower that twists as it rises and swells in the middle.
      ang = t * f * 1.9;
      scl = vec2(1.0 + t * 0.28 * sin(f * 3.14159));
    } else if (zi == 1) {
      // AI Studio: four layers resting on each other, each offset like a stack of trays.
      float g = floor(f * 3.999);
      off = vec3(sin(g * 2.1) * 0.16 * t, 0.0, cos(g * 1.3) * 0.13 * t);
      scl = vec2(1.0 + t * (mod(g, 2.0) * 0.22 - 0.06));
      ang = t * g * 0.18;
    } else if (zi == 2) {
      // AI Foundry: a solid faceted crystal, wide at the waist, alternate floors turned 45°.
      float prof = 0.45 + 0.85 * pow(sin(f * 3.14159), 0.7);
      scl = vec2(mix(1.0, prof, t));
      ang = t * mod(floor(f * 14.0 + 0.5), 2.0) * 0.785;
    } else {
      // NeuralOrg: a tower that winds as it rises, like a nerve fibre.
      float a = f * 6.0;
      float r = t * f * 0.24;
      off = vec3(cos(a) * r, 0.0, sin(a) * r);
      scl = vec2(1.0 - t * 0.22 * f);
      ang = t * f * 2.2;
    }
  }
  vec3 vxApply(vec3 p, float ang, vec3 off, vec2 scl, float cy) {
    vec3 l = p - vec3(0.0, cy, 0.0);
    l.xz *= scl;
    float c = cos(ang); float s = sin(ang);
    l.xz = vec2(c * l.x - s * l.z, s * l.x + c * l.z);
    return l + vec3(0.0, cy, 0.0) + off;
  }
`;

const SPREAD_COMMON = /* glsl */ `
  uniform vec3 uSpreadCenter;
  uniform float uSpreadRadius;
  uniform vec3 uSpreadLive;
  varying vec3 vSpreadW;
  float spreadHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  // Signed distance to the wave front, with blocky "digital" noise so the edge dissolves.
  float spreadDist() {
    float n = spreadHash(floor(vSpreadW * 14.0));
    return length(vSpreadW.xz - uSpreadCenter.xz) - uSpreadRadius + (n - 0.5) * 0.32;
  }
`;

export function withSpread<T extends THREE.Material>(m: T, side: "abstract" | "real", key: string) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    prev?.call(m, shader, renderer);
    Object.assign(shader.uniforms, spreadUniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vSpreadW;`)
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>\nvSpreadW = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    const keep = side === "abstract" ? "sd < 0.0" : "sd >= 0.0";
    const band = side === "abstract" ? "1.0 - smoothstep(0.0, 0.07, sd)" : "1.0 - smoothstep(0.0, 0.07, -sd)";
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${SPREAD_COMMON}`)
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>\nfloat sd = spreadDist();\nif (${keep}) discard;\nfloat spreadEdge = (${band}) * step(0.001, uSpreadRadius);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance += uSpreadLive * spreadEdge;`,
      );
  };
  m.customProgramCacheKey = () => `spread-${side}-${key}`;
  return m;
}

/**
 * Realistic facade: curtain-wall glass with mullions and floor spandrels, lit offices, a
 * glowing lobby and, on zone landmarks, a lit crown. All in the scene palette.
 * Geometry carries aSeed (tower index + 1), aKind (1 for landmarks) and aTop (roof height).
 */
function makeFacade(outskirts = false) {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 0.8, roughness: 0.2, envMapIntensity: 2.2 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, windowUniforms, spreadUniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <beginnormal_vertex>",
        outskirts
          ? "#include <beginnormal_vertex>"
          : `#include <beginnormal_vertex>
        if (aSlab.x >= 0.0 && aZone >= 0.0) {
          int nzi = int(aZone + 0.5);
          float nt = uMorph[nzi];
          float ndrawer = uBand.z * (1.0 - smoothstep(uBand.y * 0.75, uBand.y, abs(aSlab.y - uBand.x)));
          if (nt > 0.0005 || ndrawer > 0.001) {
            float nang; vec3 noff; vec2 nscl;
            vxSlab(nzi, nt, aSlab, nang, noff, nscl);
            float nk = floor(aSlab.y * 24.0 + 0.5);
            nang += 0.05 * ndrawer * (mod(nk, 2.0) * 2.0 - 1.0);
            float nc = cos(nang); float ns = sin(nang);
            objectNormal.xz = vec2(nc * objectNormal.x - ns * objectNormal.z, ns * objectNormal.x + nc * objectNormal.z);
          }
        }`,
      )
      .replace(
        "#include <common>",
        `#include <common>
        attribute float aSeed;
        attribute float aKind;
        attribute float aTop;
        attribute float aShape;
        ${outskirts ? "attribute vec3 aOffset;" : "attribute vec2 aSlab;\n        attribute float aZone;"}
        ${outskirts ? "" : SLAB_GLSL}
        varying float vMorph;
        varying float vSlabF;
        varying float vShape;
        varying vec3 vLocalPos;
        varying vec3 vLocalNormal;
        varying float vSeed;
        varying float vKind;
        varying float vTop;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vLocalPos = position; vLocalNormal = normal; vSeed = aSeed; vKind = aKind; vTop = aTop; vShape = aShape;
        ${outskirts ? "transformed += aOffset; vMorph = 0.0; vSlabF = 0.0;" : `
        vMorph = 0.0;
        vSlabF = aSlab.y;
        if (aSlab.x >= 0.0 && aZone >= 0.0) {
          int zi = int(aZone + 0.5);
          float t = uMorph[zi];
          // Zone pages: the floors being read slide out a little, each its own way, like drawers.
          float drawer = uBand.z * (1.0 - smoothstep(uBand.y * 0.75, uBand.y, abs(aSlab.y - uBand.x)));
          if (t > 0.0005 || drawer > 0.001) {
            float ang; vec3 off; vec2 scl;
            vxSlab(zi, t, aSlab, ang, off, scl);
            float k = floor(aSlab.y * 24.0 + 0.5);
            // The floors being read swell slightly and turn a touch; they stay attached.
            scl *= 1.0 + 0.06 * drawer;
            ang += 0.05 * drawer * (mod(k, 2.0) * 2.0 - 1.0);
            transformed = vxApply(position, ang, off, scl, aSlab.x);
            vMorph = max(t, drawer);
          }
        }`}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;
        uniform vec3 uWindowColor;
        uniform float uTowerDim[${TOWER_COUNT}];
        uniform float uTowerFocus[${TOWER_COUNT}];
        uniform float uOuterDim;
        uniform vec3 uBand;
        varying float vSlabF;
        varying float vMorph;
        varying float vShape;
        varying vec3 vLocalPos;
        varying vec3 vLocalNormal;
        varying float vSeed;
        varying float vKind;
        varying float vTop;
        float fzHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        int fzI = clamp(int(vSeed + 0.5) - 1, 0, ${TOWER_COUNT - 1});
        bool fzOuter = vSeed > ${TOWER_COUNT}.5;
        float fzDim = fzOuter ? uOuterDim : uTowerDim[fzI];
        float fzFocus = fzOuter ? 0.0 : uTowerFocus[fzI];
        vec3 fzAn = abs(vLocalNormal);
        float fzRoof = step(0.5, fzAn.y);
        bool fzX = fzAn.x > fzAn.z;
        vec2 fzCell = fzX ? vec2(vLocalPos.z, vLocalPos.y) : vec2(vLocalPos.x, vLocalPos.y);
        // Round and octagonal towers: windows run around the facade by arc length.
        if (vShape > 0.5) fzCell = vec2(atan(vLocalPos.z, vLocalPos.x) * length(vLocalPos.xz), vLocalPos.y);
        // Two kinds of building: glass curtain wall, or stone with punched windows.
        float fzType = step(0.58, fzHash(vec2(vSeed * 1.7, 3.1)));
        vec2 fzG = fzCell / vec2(mix(0.03, 0.04, fzType), 0.046);
        vec2 fzF = fract(fzG);
        float fzMw = mix(0.07, 0.24, fzType);
        float fzMull = 1.0 - step(fzMw, fzF.x) * step(fzF.x, 1.0 - fzMw);
        float fzSpand = step(mix(0.8, 0.64, fzType), fzF.y);
        float fzGlass = (1.0 - fzMull) * (1.0 - fzSpand) * (1.0 - fzRoof);
        float fzWall = 1.0 - fzGlass;
        float fzCrown = vKind * (1.0 - fzRoof) * smoothstep(vTop - 0.32, vTop - 0.3, vLocalPos.y) * (1.0 - step(vTop + 0.17, vLocalPos.y));
        float fzSpire = step(vTop + 0.17, vLocalPos.y);
        vec3 fzWallCol = mix(vec3(0.06, 0.07, 0.085), vec3(0.11, 0.12, 0.13), fzType);
        vec3 fzCol = mix(fzWallCol, vec3(0.05, 0.07, 0.095), fzGlass);
        fzCol = mix(fzCol, vec3(0.022, 0.026, 0.032), fzRoof);
        // A little variation per building, like different cladding batches.
        fzCol *= 0.85 + 0.3 * fzHash(vec2(vSeed, 9.0));
        float fzAo = 0.5 + 0.5 * smoothstep(0.0, 0.6, vLocalPos.y);
        diffuseColor.rgb = fzCol * fzAo * mix(1.0, 0.45, fzDim);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(mix(0.4, 0.82, fzType), 0.06, fzGlass), 0.9, fzRoof);`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(mix(0.7, 0.05, fzType), 0.95, fzGlass) * (1.0 - fzRoof);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        {
          vec2 room = floor(fzG / vec2(4.0, 1.0)) + vec2(vSeed * 13.0, fzX ? 7.0 : 0.0) + (vShape > 0.5 ? 0.0 : sign(fzX ? vLocalNormal.x : vLocalNormal.z) * 29.0);
          float h = fzHash(room);
          float floorLit = step(0.93, fzHash(vec2(floor(fzG.y), vSeed)));
          float lit = max(step(fzOuter ? 0.84 : 0.7, h), fzOuter ? 0.0 : floorLit);
          float flick = 0.85 + 0.15 * sin(uTime * (0.3 + h) + h * 30.0);
          float lobby = (1.0 - step(0.1, vLocalPos.y)) * (1.0 - fzRoof);
          vec3 e = uWindowColor * fzGlass * lit * flick * (0.07 + h * 0.2);
          e += uWindowColor * lobby * fzGlass * (fzOuter ? 0.0 : 0.15);
          e += uWindowColor * fzCrown * (fzMull + fzSpand) * 0.32;
          e += uWindowColor * fzSpire * smoothstep(vTop + 0.6, vTop + 0.78, vLocalPos.y) * 1.5;
          e *= mix(1.0, 0.18, fzDim);
          // The building in focus lights up floor by floor, from the street to the crown.
          float rise = step(vLocalPos.y, fzFocus * vTop * 1.05);
          e += uWindowColor * fzFocus * rise * (fzGlass * (0.06 + h * 0.18) + fzCrown * 0.2);
          // Shapeshifting landmarks: the floor plates glow between the separated slabs.
          e += uWindowColor * fzRoof * vMorph * 0.22;
          // Zone pages: the floors for the capability being read light up, with live seams.
          if (vKind > 0.5 && uBand.z > 0.001) {
            float b = uBand.z * (1.0 - smoothstep(uBand.y * 0.75, uBand.y, abs(vSlabF - uBand.x)));
            e += uSpreadLive * 0.12 * b * (fzMull + fzSpand) + uSpreadLive * 0.08 * b * fzRoof;
            e += uWindowColor * fzGlass * b * 0.1;
          }
          totalEmissiveRadiance += e;
        }`,
      );
  };
  return withSpread(m, "real", outskirts ? "outskirts" : "facade");
}

export type CityMaterials = {
  metal: THREE.MeshPhysicalMaterial;
  stone: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  platform: THREE.MeshPhysicalMaterial;
  facade: THREE.MeshStandardMaterial;
  outskirts: THREE.MeshStandardMaterial;
};

export function createCityMaterials(tier: Tier): CityMaterials {
  const { brushed, grain } = prepareCityTextures();

  const metal = withSpread(withWindows(
    new THREE.MeshPhysicalMaterial({
      color: "#7f8b97",
      metalness: 1,
      roughness: 0.32,
      roughnessMap: brushed,
      anisotropy: 0.7,
      envMapIntensity: 1.3,
      emissive: "#000000",
    }),
    [7, 9],
  ), "abstract", "metal");

  const stone = withSpread(withWindows(
    new THREE.MeshStandardMaterial({
      color: "#4e575f",
      metalness: 0,
      roughness: 0.94,
      roughnessMap: grain,
      bumpMap: grain,
      bumpScale: 0.5,
      emissive: "#000000",
    }),
    [5, 7],
  ), "abstract", "stone");

  const glass = withSpread(
    tier === "high"
      ? new THREE.MeshPhysicalMaterial({
          color: "#c9d6df",
          metalness: 0,
          roughness: 0.12,
          transmission: 1,
          thickness: 0.6,
          ior: 1.5,
          attenuationColor: new THREE.Color("#2a3a47"),
          attenuationDistance: 1.4,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.6,
        })
      : new THREE.MeshPhysicalMaterial({
          color: "#22323e",
          metalness: 0.2,
          roughness: 0.12,
          transparent: true,
          opacity: 0.78,
          clearcoat: 1,
          envMapIntensity: 1.6,
        }),
    "abstract",
    `glass-${tier}`,
  );

  // Dark, satin base: it should hold the city, not compete with it.
  const platform = new THREE.MeshPhysicalMaterial({
    color: "#111b24",
    metalness: 0.25,
    roughness: 0.62,
    envMapIntensity: 0.3,
  });

  return { metal, stone, glass, platform, facade: makeFacade(), outskirts: makeFacade(true) };
}
