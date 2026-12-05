"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useEffect, useRef, useState } from "react";
import { frame, useStore } from "@/lib/store";
import { detectQuality, dprFor } from "@/lib/quality";
import { completeTask, registerStartupTasks, trackAssetLoads } from "@/lib/loading";
import { IntroDirector, PreloaderMark } from "./Preloader3D";
import { HomeWorld } from "./HomeWorld";
import { FormsWorld } from "./FormsWorld";
import { ZoneWorld } from "./ZoneWorld";
import { ZonesWorld } from "./ZonesWorld";
import { AmbientWorld } from "./AmbientWorld";
import { Transition } from "./TransitionEffect";
import { NIGHT } from "./colors";
import { prepareCityTextures } from "./cityMaterials";
import { EnvSky } from "./Sky";

/**
 * The one persistent canvas (CLAUDE.md 6.1). Mounted in the root layout so it survives
 * route changes; pages register scenes with the store instead of creating canvases.
 */
export default function Experience() {
  const tier = useStore((s) => s.tier);
  const isMobile = useStore((s) => s.isMobile);
  const setQuality = useStore((s) => s.setQuality);
  const setIntroPhase = useStore((s) => s.setIntroPhase);
  const scenes = useStore((s) => s.scenes);
  const visibleScenes = useStore((s) => s.visibleScenes);
  const introPhase = useStore((s) => s.introPhase);
  const stepDown = useStore((s) => s.stepDown);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    let cancelled = false;
    detectQuality().then((q) => {
      if (cancelled) return;
      setQuality(q);
      if (q.tier === "low") setIntroPhase("done");
    });
    return () => {
      cancelled = true;
    };
  }, [setQuality, setIntroPhase]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      frame.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      frame.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onVis = () => setPageVisible(document.visibilityState === "visible");
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  if (!tier || tier === "low") return null;

  const introRunning = introPhase !== "done";
  const anyVisible = introRunning || Object.values(visibleScenes).some(Boolean);
  const active = pageVisible && anyVisible;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
      style={{ visibility: anyVisible ? "visible" : "hidden" }}
    >
      <Canvas
        flat
        shadows={tier === "high"}
        dpr={dprFor(tier, isMobile)}
        frameloop={active ? "always" : "never"}
        gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
        camera={{ fov: 35, near: 0.1, far: 80, position: [0, 0, 30] }}
        eventSource={typeof document !== "undefined" ? document.body : undefined}
        eventPrefix="client"
      >
        <color attach="background" args={[NIGHT]} />
        <fog attach="fog" args={[NIGHT, 14, 36]} />
        <PerformanceMonitor onDecline={stepDown} />
        <Lights />
        <Suspense fallback={null}>
          <SceneEnvironment />
          {scenes.home ? <HomeWorld /> : null}
          {scenes.forms && !scenes.home && !scenes.zone && !scenes.zones ? <FormsWorld /> : null}
          {scenes.zone && !scenes.home ? <ZoneWorld /> : null}
          {scenes.zones && !scenes.home && !scenes.zone ? <ZonesWorld /> : null}
          {scenes.ambient && !scenes.home ? (
            <AmbientWorld ownCamera={!scenes.zone && !scenes.zones && !scenes.forms} floorY={scenes.zone || scenes.zones ? -0.11 : scenes.forms ? -2.6 : -1.4} />
          ) : null}
          {introRunning ? <PreloaderMark /> : null}
          <Startup />
        </Suspense>
        <IntroDirector />
        <Effects />
        {process.env.NODE_ENV === "development" ? <StillCapture /> : null}
      </Canvas>
    </div>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} />
      {/* Rim light from behind, so fragment edges separate from the night background. */}
      <directionalLight position={[-5, 3, -6]} intensity={1.3} />
      <directionalLight position={[6, -3, -2]} intensity={0.4} />
    </>
  );
}

/** Reflections built in code (no HDR download): soft studio panels plus the live sky. */
function SceneEnvironment() {
  return (
    // Re-rendered every frame (cheap: only these few meshes), so reflections follow the dawn.
    <Environment resolution={128} frames={Infinity} environmentIntensity={1.15}>
      <EnvSky />
      <Lightformer form="rect" intensity={2.2} position={[0, 5, 2]} scale={[10, 1.2, 1]} rotation-x={Math.PI / 2} />
      <Lightformer form="rect" intensity={1.4} position={[-6, 1, 1]} scale={[1, 6, 1]} rotation-y={Math.PI / 2} />
      <Lightformer form="rect" intensity={0.9} position={[6, -1, 2]} scale={[1.5, 5, 1]} rotation-y={-Math.PI / 2} />
      <Lightformer form="rect" intensity={0.5} position={[0, -4, -6]} scale={[12, 2, 1]} />
    </Environment>
  );
}

/** Real startup work: textures upload, environment renders, shaders precompile. */
function Startup() {
  const { gl, scene, camera } = useThree();
  const started = useRef(false);

  useEffect(() => {
    registerStartupTasks();
    trackAssetLoads();
  }, []);

  useFrame(() => {
    if (started.current) return;
    started.current = true;
    prepareCityTextures(gl);
    completeTask("textures");
    completeTask("environment");
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => completeTask("shaders"));
  });
  return null;
}

/**
 * Development only: `window.__captureStill(name)` saves the next rendered frame to
 * public/stills/<name>.webp. Runs after the composer (priority 2), while the frame is intact.
 */
function StillCapture() {
  const { gl } = useThree();
  const pending = useRef<{ name: string; resolve: (v: unknown) => void } | null>(null);
  useEffect(() => {
    const w = window as unknown as { __captureStill?: (name: string) => Promise<unknown> };
    w.__captureStill = (name) => new Promise((resolve) => (pending.current = { name, resolve }));
    return () => {
      delete w.__captureStill;
    };
  }, []);
  useFrame(() => {
    const job = pending.current;
    if (!job) return;
    pending.current = null;
    const dataUrl = gl.domElement.toDataURL("image/webp", 0.86);
    fetch("/api/dev/still", { method: "POST", body: JSON.stringify({ name: job.name, dataUrl }) })
      .then((r) => r.json())
      .then(job.resolve);
  }, 2);
  return null;
}

function Effects() {
  const tier = useStore((s) => s.tier);
  return (
    <EffectComposer multisampling={tier === "high" ? 4 : 0} enableNormalPass={false}>
      <Bloom
        mipmapBlur
        intensity={tier === "high" ? 0.9 : 0.7}
        luminanceThreshold={0.95}
        luminanceSmoothing={0.15}
        radius={0.72}
      />
      <Transition chromatic={tier === "high"} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}
