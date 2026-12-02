"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { NIGHT } from "./colors";

/**
 * The sky the city wakes up under (client request: a real sky and sun, same theme).
 * At dawn 0 it is the flat night of the rest of the site; as the spread turns the city real it
 * becomes a cold blue-hour sky: deep blue overhead, steel haze on the horizon, thin clouds,
 * and a pale low sun behind the city. Values are linear (they pass through the tone mapper).
 */
export const skyUniforms = {
  uDawn: { value: 0 },
  uSunDir: { value: new THREE.Vector3(-0.62, 0.075, -0.78).normalize() },
  uNight: { value: new THREE.Color(NIGHT) },
  uTime: { value: 0 },
};

/** Horizon haze colour at full dawn (linear); fog and the far ground fade into it. */
export const HORIZON = new THREE.Color(0.06, 0.085, 0.115);

export const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  depthTest: false,
  fog: false,
  toneMapped: false,
  uniforms: { ...skyUniforms, uHorizon: { value: HORIZON } },
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = position;
      vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_Position = p.xyww;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uDawn;
    uniform vec3 uSunDir;
    uniform vec3 uNight;
    uniform vec3 uHorizon;
    uniform float uTime;
    varying vec3 vDir;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0; float a = 0.5;
      for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
      return v;
    }
    void main() {
      vec3 d = normalize(vDir);
      float h = d.y;
      vec3 zenith = vec3(0.012, 0.022, 0.038);
      vec3 sky = mix(uHorizon, zenith, pow(smoothstep(-0.02, 0.6, h), 0.55));
      float s = max(dot(d, normalize(uSunDir)), 0.0);
      // Thin stratus near the horizon, lit on the sun side.
      vec2 uv = d.xz / max(h + 0.08, 0.04);
      float c = fbm(uv * vec2(0.35, 1.2) + vec2(uTime * 0.004, 0.0));
      float band = smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.18, 0.45, h));
      float cloud = smoothstep(0.55, 0.8, c) * band;
      vec3 cloudCol = mix(vec3(0.03, 0.04, 0.055), vec3(0.2, 0.22, 0.24), pow(s, 4.0));
      sky = mix(sky, cloudCol, cloud * 0.7);
      // Below the horizon the sky fades softly into the haze over the land.
      sky = mix(sky, uHorizon, smoothstep(0.03, -0.08, h));
      // The sun's glow sits over everything, horizon included, so there is no seam.
      // Fades out just above the horizon, where the haze over the land takes over.
      float lift = smoothstep(-0.01, 0.12, h);
      sky += vec3(0.22, 0.235, 0.25) * pow(s, 7.0) * 0.45 * lift;
      sky += vec3(0.8) * pow(s, 160.0) * 0.35 * lift;
      sky += vec3(1.6) * smoothstep(0.99985, 0.99992, s);
      // Night: the flat background of the rest of the site, with faint stars.
      vec3 night = uNight;
      vec2 sp = floor(d.xz / max(abs(h), 0.2) * 220.0);
      night += vec3(0.5) * step(0.9985, hash(sp)) * smoothstep(0.05, 0.4, h);
      gl_FragColor = vec4(mix(night, sky, uDawn), 1.0);
    }
  `,
});

const skyGeometry = new THREE.SphereGeometry(50, 48, 24);

/** The sky dome, kept centred on the camera so it always reads as infinitely far away. */
export function SkyDome() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    skyUniforms.uTime.value = s.clock.elapsedTime;
    ref.current?.position.copy(s.camera.position);
  });
  return <mesh ref={ref} geometry={skyGeometry} material={skyMaterial} renderOrder={-100} frustumCulled={false} raycast={() => null} />;
}

/** The same sky inside the environment map, so glass and metal reflect it. */
export function EnvSky() {
  return <mesh geometry={skyGeometry} material={skyMaterial} />;
}
