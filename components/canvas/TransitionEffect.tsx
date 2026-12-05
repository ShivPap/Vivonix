"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import * as THREE from "three";
import { frame } from "@/lib/store";

/**
 * The single post pass (CLAUDE.md 6.5), driven by one 0..1 transition value: chromatic
 * aberration and a light horizontal band displacement, used for the intro only. The client
 * did not want the frame to black out, so there is no dissolve.
 *
 * It also carries a soft photographic vignette where the page's text sits (lower left on wide
 * screens, the bottom on phones), so copy stays readable over the lit city without opaque
 * panels covering the scene.
 */
const fragment = /* glsl */ `
  uniform float uT;
  uniform float uTime;
  uniform float uCA;
  uniform float uVignette;
  uniform float uNarrow;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void mainImage(const in vec4 inputColor, const in vec2 uvIn, out vec4 outputColor) {
    vec3 col = inputColor.rgb;
    vec2 uv = uvIn;

    if (uT > 0.001) {
      float step_t = floor(uTime * 24.0);
      float band = floor(uvIn.y * (18.0 + 30.0 * hash(vec2(step_t, 1.0))));
      float rb = hash(vec2(band, step_t));
      float slice = step(1.0 - uT * 0.35, rb);
      uv = uvIn + vec2((rb - 0.5) * 0.08 * uT * slice, 0.0);
      vec2 dir = uv - 0.5;
      float ca = uT * 0.012 * uCA;
      col = vec3(
        texture2D(inputBuffer, uv + dir * ca).r,
        texture2D(inputBuffer, uv).g,
        texture2D(inputBuffer, uv - dir * ca).b
      );
    }

    if (uVignette > 0.001) {
      // Where the text sits: a broad, soft falloff, never a hard edge.
      vec2 q = uNarrow > 0.5 ? vec2((uvIn.x - 0.5) * 0.4, uvIn.y * 1.25) : vec2(uvIn.x * 1.05, uvIn.y * 0.9);
      float text = 1.0 - smoothstep(0.05, 0.85, length(q));
      // And a gentle cinematic falloff at every edge.
      vec2 e = uvIn - 0.5;
      float edge = smoothstep(0.35, 0.85, length(e * vec2(1.0, 1.25)));
      col *= 1.0 - uVignette * (text * 0.62 + edge * 0.35);
    }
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
        ["uVignette", new THREE.Uniform(0)],
        ["uNarrow", new THREE.Uniform(0)],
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
    effect.uniforms.get("uVignette")!.value = frame.vignette;
    effect.uniforms.get("uNarrow")!.value = state.size.width / state.size.height < 0.9 ? 1 : 0;
  });
  return <primitive object={effect} dispose={null} />;
}
