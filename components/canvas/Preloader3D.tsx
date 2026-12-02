"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { MARK_Z, buildMarkGuides, buildMarkOutline, buildMarkPoints } from "@/lib/markPoints";
import { frame, useStore } from "@/lib/store";
import { completeTask } from "@/lib/loading";
import { range } from "@/lib/random";
import { LIVE, MIST, STEEL } from "./colors";

/** Shortest time the counter may take to reach 100, so the entrance can be read. */
const COUNTER_MIN_SECONDS = 1.4;
const HOLD_SECONDS = 0.5;
const DIVE_SECONDS = 2.0;
/** If startup work hangs (driver issue), finish loading rather than trap the visitor. */
const LOAD_TIMEOUT_SECONDS = 8;

/** Drives the intro timeline. The counter follows real progress and never runs ahead of it. */
export function IntroDirector() {
  const t = useRef({ phaseTime: 0, elapsed: 0, counter: 0 });

  useFrame((_, dt) => {
    const s = useStore.getState();
    if (s.introPhase === "done") return;
    const st = t.current;
    const delta = Math.min(dt, 0.05);
    st.elapsed += delta;
    st.phaseTime += delta;

    if (st.elapsed > LOAD_TIMEOUT_SECONDS) {
      for (const id of ["fonts", "textures", "environment", "shaders", "assets"]) completeTask(id);
    }

    if (s.introPhase === "loading") {
      const gap = s.loadProgress - st.counter;
      if (gap > 0) st.counter += Math.min(gap, delta / COUNTER_MIN_SECONDS);
      const shown = Math.floor(st.counter * 100) / 100;
      if (shown !== s.counter) s.setCounter(shown);
      if (st.counter >= 0.9999 && s.loadProgress >= 1) {
        s.setCounter(1);
        s.setIntroPhase("forming");
        st.phaseTime = 0;
      }
    } else if (s.introPhase === "forming") {
      if (st.phaseTime > HOLD_SECONDS) {
        s.setIntroPhase("dispersing");
        st.phaseTime = 0;
      }
    } else if (s.introPhase === "dispersing") {
      const d = Math.min(1, st.phaseTime / DIVE_SECONDS);
      frame.introDisperse = d;
      // The glitch peaks as the camera passes through the mark.
      frame.introTransition = Math.sin(Math.PI * range(d, 0.22, 0.62)) * 0.9;
      if (d >= 1) {
        frame.introTransition = 0;
        s.setIntroPhase("done");
      }
    }
    if (!s.scenes.home) frame.transition = frame.introTransition;
  }, -2);
  return null;
}

/**
 * Loader (client direction: build-up and fly-through). Construction guides draw in,
 * a fine line traces the V as loading progresses, points of light fill it, it flashes at 100,
 * then the camera dives through it into the city while the light bursts past.
 */
export function PreloaderMark() {
  const tier = useStore((s) => s.tier);
  const count = tier === "high" ? 4200 : 2200;
  const { gl } = useThree();
  const pointsMat = useRef<THREE.ShaderMaterial>(null);
  const lineMat = useRef<THREE.ShaderMaterial>(null);
  const guideMat = useRef<THREE.ShaderMaterial>(null);
  const bracketMat = useRef<THREE.ShaderMaterial>(null);
  const clock = useRef({ start: -1, flash: 0, lastPhase: "loading" });

  const geoms = useMemo(() => {
    const p = buildMarkPoints(count);
    const points = new THREE.BufferGeometry();
    points.setAttribute("position", new THREE.BufferAttribute(p.mark, 3));
    points.setAttribute("aRand", new THREE.BufferAttribute(p.rand, 1));
    points.setAttribute("aSize", new THREE.BufferAttribute(p.size, 1));
    points.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);

    const o = buildMarkOutline();
    const outline = new THREE.BufferGeometry();
    outline.setAttribute("position", new THREE.BufferAttribute(o.pos, 3));
    outline.setAttribute("aDist", new THREE.BufferAttribute(o.dist, 1));

    const g = buildMarkGuides();
    const guide = new THREE.BufferGeometry();
    guide.setAttribute("position", new THREE.BufferAttribute(g.guide, 3));
    const bracket = new THREE.BufferGeometry();
    bracket.setAttribute("position", new THREE.BufferAttribute(g.bracket, 3));
    return { points, outline, guide, bracket };
  }, [count]);
  useEffect(() => () => Object.values(geoms).forEach((g) => g.dispose()), [geoms]);

  const uniforms = useMemo(
    () => ({
      points: {
        uForm: { value: 0 },
        uDive: { value: 0 },
        uFlash: { value: 0 },
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uRest: { value: new THREE.Color(MIST) },
        uLive: { value: new THREE.Color(LIVE) },
      },
      line: { uDraw: { value: 0 }, uFade: { value: 1 }, uFlash: { value: 0 }, uColor: { value: new THREE.Color(MIST) } },
      guide: { uDraw: { value: 0 }, uFade: { value: 1 }, uColor: { value: new THREE.Color(STEEL) }, uAlpha: { value: 0.42 } },
      bracket: { uDraw: { value: 0 }, uFade: { value: 1 }, uColor: { value: new THREE.Color(MIST) }, uAlpha: { value: 0.7 } },
    }),
    [],
  );

  useFrame((state, dt) => {
    const s = useStore.getState();
    const c = clock.current;
    if (c.start < 0) c.start = state.clock.elapsedTime;
    const since = state.clock.elapsedTime - c.start;
    if (s.introPhase === "forming" && c.lastPhase === "loading") c.flash = 1;
    c.lastPhase = s.introPhase;
    c.flash = Math.max(0, c.flash - dt * 1.6);
    const d = frame.introDisperse;
    const fade = 1 - range(d, 0, 0.3);

    if (pointsMat.current) {
      const u = pointsMat.current.uniforms;
      u.uForm.value = s.counter;
      u.uDive.value = d;
      u.uFlash.value = c.flash;
      u.uTime.value = state.clock.elapsedTime;
      u.uPixelRatio.value = gl.getPixelRatio();
    }
    if (lineMat.current) {
      const u = lineMat.current.uniforms;
      u.uDraw.value = Math.min(1, s.counter * 1.1);
      u.uFade.value = fade;
      u.uFlash.value = c.flash;
    }
    const guideDraw = range(since, 0.05, 0.9);
    if (guideMat.current) {
      guideMat.current.uniforms.uDraw.value = guideDraw;
      guideMat.current.uniforms.uFade.value = fade;
    }
    if (bracketMat.current) {
      bracketMat.current.uniforms.uDraw.value = range(since, 0.3, 0.9);
      bracketMat.current.uniforms.uFade.value = fade;
    }
  });

  return (
    <group position-z={MARK_Z}>
      <lineSegments geometry={geoms.guide} frustumCulled={false}>
        <shaderMaterial
          ref={guideMat}
          uniforms={uniforms.guide}
          vertexShader={radialLineVertex}
          fragmentShader={radialLineFragment}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </lineSegments>
      <lineSegments geometry={geoms.bracket} frustumCulled={false}>
        <shaderMaterial
          ref={bracketMat}
          uniforms={uniforms.bracket}
          vertexShader={radialLineVertex}
          fragmentShader={radialLineFragment}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </lineSegments>
      <lineSegments geometry={geoms.outline} frustumCulled={false}>
        <shaderMaterial
          ref={lineMat}
          uniforms={uniforms.line}
          vertexShader={outlineVertex}
          fragmentShader={outlineFragment}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </lineSegments>
      <points geometry={geoms.points} frustumCulled={false} renderOrder={10}>
        <shaderMaterial
          ref={pointsMat}
          uniforms={uniforms.points}
          vertexShader={pointsVertex}
          fragmentShader={pointsFragment}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
}

const radialLineVertex = /* glsl */ `
  varying float vD;
  void main() {
    // Guides draw outward from the centre of the mark.
    vD = max(abs(position.x) / 9.0, abs(position.y) / 5.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const radialLineFragment = /* glsl */ `
  uniform float uDraw;
  uniform float uFade;
  uniform float uAlpha;
  uniform vec3 uColor;
  varying float vD;
  void main() {
    if (vD > uDraw) discard;
    float tail = 1.0 - smoothstep(0.55, 1.0, vD);
    gl_FragColor = vec4(uColor, uAlpha * uFade * (0.35 + 0.65 * tail));
  }
`;

const outlineVertex = /* glsl */ `
  attribute float aDist;
  varying float vDist;
  void main() {
    vDist = aDist;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const outlineFragment = /* glsl */ `
  uniform float uDraw;
  uniform float uFade;
  uniform float uFlash;
  uniform vec3 uColor;
  varying float vDist;
  void main() {
    if (vDist > uDraw) discard;
    // A bright pen head leads the stroke.
    float head = smoothstep(uDraw - 0.04, uDraw, vDist) * (1.0 - step(0.999, uDraw));
    gl_FragColor = vec4(uColor * (2.2 + head * 4.0 + uFlash * 3.0), uFade);
  }
`;

const pointsVertex = /* glsl */ `
  attribute float aRand;
  attribute float aSize;
  uniform float uForm;
  uniform float uDive;
  uniform float uFlash;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uRest;
  uniform vec3 uLive;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Each point arrives when real progress passes its own threshold, settling in from the front.
    // Points lag the outline, so the line drawing reads first and the light fills in behind it.
    float start = 0.18 + aRand * 0.7;
    float f = smoothstep(start, start + 0.12, uForm);
    vec3 p = position;
    p.z += (1.0 - f) * 1.4;
    p.xy += vec2(sin(uTime * 1.6 + aRand * 80.0), cos(uTime * 1.3 + aRand * 60.0)) * 0.004;

    // Dive: the camera passes through; light bursts outward and past it.
    float de = smoothstep(aRand * 0.2, 0.75 + aRand * 0.25, uDive);
    vec2 dir = normalize(p.xy + vec2(0.0001, 0.0002));
    p.xy += dir * de * (2.5 + aRand * 7.0);
    p.z += de * (6.0 + aRand * 10.0);

    float moving = clamp(f * (1.0 - f) * 4.0 + de * (1.0 - de) * 3.0, 0.0, 1.0);
    vColor = mix(uRest, uLive, moving) * (1.0 + uFlash * 2.5 + moving * 0.8);
    vAlpha = f * (1.0 - smoothstep(0.55, 1.0, uDive));

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(48.0, aSize * uPixelRatio * (30.0 / max(0.5, -mv.z)) * (1.0 + moving * 0.8));
  }
`;
const pointsFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = pow(smoothstep(0.5, 0.0, r), 1.6) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * 1.3, a);
  }
`;
