"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import * as THREE from "three";
import { frame } from "@/lib/store";
import { NIGHT } from "./colors";

/**
 * The single transition pass (CLAUDE.md 6.5), driven by one 0..1 value:
 * chromatic aberration that peaks mid-transition, horizontal band displacement,
 * and a blocky "digital dissolve" toward night.
 */
const fragment = /* glsl */ `
  uniform float uT;
  uniform float uTime;
  uniform float uCA;
  uniform vec3 uNight;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void mainImage(const in vec4 inputColor, const in vec2 uvIn, out vec4 outputColor) {
    if (uT <= 0.001) { outputColor = inputColor; return; }

    // Slice the frame into horizontal bands and shift some of them sideways.
    float step_t = floor(uTime * 24.0);
    float band = floor(uvIn.y * (18.0 + 30.0 * hash(vec2(step_t, 1.0))));
    float rb = hash(vec2(band, step_t));
    float slice = step(1.0 - uT * 0.55, rb);
    vec2 uv = uvIn + vec2((rb - 0.5) * 0.16 * uT * slice, 0.0);

    // Chromatic aberration, strongest mid-transition.
    vec2 dir = uv - 0.5;
    float ca = uT * 0.018 * uCA;
    float r = texture2D(inputBuffer, uv + dir * ca).r;
    float g = texture2D(inputBuffer, uv).g;
    float b = texture2D(inputBuffer, uv - dir * ca).b;
    vec3 col = vec3(r, g, b);

    vec2 block = floor(uv * resolution / 7.0);
    float n = hash(block + floor(uTime * 30.0));
    float dissolve = step(n, uT * uT * 0.55);
    col = mix(col, uNight, dissolve);
    outputColor = vec4(col, inputColor.a);
  }
`;

class TransitionPass extends Effect {
  constructor() {
    super("VixonixTransition", fragment, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, THREE.Uniform>([
        ["uT", new THREE.Uniform(0)],
        ["uTime", new THREE.Uniform(0)],
        ["uCA", new THREE.Uniform(1)],
        ["uNight", new THREE.Uniform(new THREE.Color(NIGHT))],
      ]),
    });
  }
}

export function Transition({ chromatic }: { chromatic: boolean }) {
  const effect = useMemo(() => new TransitionPass(), []);
  useFrame((state) => {
    effect.uniforms.get("uT")!.value = frame.transition;
    effect.uniforms.get("uTime")!.value = state.clock.elapsedTime;
    // Medium tier: no chromatic aberration (CLAUDE.md 6.1).
    effect.uniforms.get("uCA")!.value = chromatic ? 1 : 0;
  });
  return <primitive object={effect} dispose={null} />;
}
