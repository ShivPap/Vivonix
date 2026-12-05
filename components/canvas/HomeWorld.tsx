"use client";
/*
 * three.js objects (materials, uniforms) are created once and mutated every frame inside
 * useFrame. That is the intended React Three Fiber pattern, outside React's render, so the
 * compiler's immutability rule does not apply here.
 */
/* eslint-disable react-hooks/immutability */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CITY_RADIUS, ZONE_CAMERA_DIST, city, closeUpDirections, journeyPaths, landmarks, type Tower } from "@/lib/city";
import { LAST_STOP, arrivedAt, stops } from "@/lib/tour";
import { zoneStories } from "@/content/story";
import { flags } from "@/content/flags";
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from "three-mesh-bvh";
import { frame, useStore } from "@/lib/store";
import { easeInOutCubic, easeOutCubic, range, rng, smoothstep } from "@/lib/random";
import { createCityMaterials, spreadUniforms, windowUniforms } from "./cityMaterials";
import { CityGround, GROUND_RADIUS } from "./CityGround";
import { HORIZON, SkyDome, skyUniforms } from "./Sky";
import { ZoneDiagrams } from "./ZoneDiagrams";
import { LIVE, MIST, NIGHT, STEEL } from "./colors";

/**
 * The home page world: one continuous scene the camera travels through, stop by stop.
 *
 * Hero (stop 0 to stop 1, about 7.5 seconds):
 *   0.00-0.14  a platform draws itself and rises under the floating fragments
 *   0.04-0.40  the towers fly in and drop onto the platform, centre first
 *   0.36-0.50  windows come alive; light bridges ignite between towers
 *   0.44-0.95  the spread: a wave from the centre turns every fragment into a real building,
 *              then runs on across the land to the horizon while the sky wakes and the sun rises
 *   0.88-1.00  a mist route traces across the city to the tallest tower and holds
 * Then the four zones (each with a diagram rising from its landmark), the platform map and the end.
 */

const INTRO_CAMERA = new THREE.Vector3(0, 0, 30);
const CITY_Y = -0.7;

// Hero camera keyframes, evenly spaced over scroll progress.
const heroPath = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(0, 1.0, 14.5),
    new THREE.Vector3(3.2, 2.4, 12.2),
    new THREE.Vector3(8.2, 4.4, 7.4),
    new THREE.Vector3(-3.2, 7.4, 7.6),
    new THREE.Vector3(8.4, 3.1, 11.6),
  ],
  false,
  "centripetal",
);
const heroLook = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.4, 0),
  new THREE.Vector3(0, 0.4, 0),
  new THREE.Vector3(0, 0.2, 0),
  new THREE.Vector3(0, 0.0, 0),
  new THREE.Vector3(0, 1.25, 0),
]);

// Fast pointer raycasting against towers (CLAUDE.md 2).
Object.assign(THREE.BufferGeometry.prototype, { computeBoundsTree, disposeBoundsTree });
THREE.Mesh.prototype.raycast = acceleratedRaycast;

/** Which journey path (0..2) each bridge belongs to, if any. */
const bridgePath = new Map<number, number>();
journeyPaths.forEach((path, k) => path.forEach(({ bridge }) => bridgePath.set(bridge, k)));
/** Spread: the city is covered by the first part of the wave; the rest crosses the land. */
const SPREAD_CITY = CITY_RADIUS + 0.9;
const SPREAD_MAX = GROUND_RADIUS + 2;
function spreadRadius(s: number) {
  if (s <= 0.62) return (s / 0.62) * SPREAD_CITY;
  const t = (s - 0.62) / 0.38;
  return SPREAD_CITY + t * t * (SPREAD_MAX - SPREAD_CITY);
}
const SUN_DIST = 14;
const nightColor = new THREE.Color(NIGHT);
/** Stop index by id. */
const STOP: Record<string, number> = Object.fromEntries(stops.map((s, i) => [s.id, i]));

const NO_RAYCAST = () => null;

const IDENTITY = new THREE.Quaternion();
const tmpQ = new THREE.Quaternion();
const tmpAxis = new THREE.Vector3();
const v1 = new THREE.Vector3();

const camPos = new THREE.Vector3();
const camLook = new THREE.Vector3();

export function HomeWorld() {
  const tier = useStore((s) => s.tier) ?? "medium";
  const materials = useMemo(() => createCityMaterials(tier), [tier]);
  useEffect(
    () => () => Object.values(materials).forEach((m) => m.dispose()),
    [materials],
  );

  const { camera, size, scene } = useThree();
  const tilt = useRef<THREE.Group>(null);
  const cityGroup = useRef<THREE.Group>(null);
  const platform = useRef<THREE.Mesh>(null);
  const towerRefs = useRef<(THREE.Group | null)[]>([]);
  const bridgeRefs = useRef<(THREE.Mesh | null)[]>([]);
  const routeRefs = useRef<(THREE.Mesh | null)[]>([]);
  const beacon = useRef<THREE.Group>(null);
  const scan = useRef<THREE.Mesh>(null);
  const scanMat = useRef<THREE.MeshBasicMaterial>(null);
  const state = useRef({ pos: 0, tiltX: 0, tiltY: 0 });
  const sun = useRef<THREE.DirectionalLight>(null);
  const realRefs = useRef<(THREE.Mesh | null)[]>([]);
  const edgeRefs = useRef<(THREE.LineSegments | null)[]>([]);
  const coreRefs = useRef<(THREE.Mesh | null)[]>([]);
  const focusRing = useRef<THREE.Mesh>(null);
  const focusRingMat = useRef<THREE.MeshBasicMaterial>(null);

  const towerGeoms = useMemo(
    () =>
      city.towers.map((t, i) => {
        const g = buildTowerGeometry(t, i);
        g.computeBoundsTree();
        return g;
      }),
    [],
  );
  const realGeoms = useMemo(() => city.towers.map((t, i) => buildRealGeometry(t, i)), []);
  const realEdgeGeoms = useMemo(() => realGeoms.map((g) => new THREE.EdgesGeometry(g, 30)), [realGeoms]);
  const hoverMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: new THREE.Color(LIVE).multiplyScalar(2),
        toneMapped: false,
        transparent: true,
        opacity: 0,
      }),
    [],
  );
  const hoverLines = useRef<THREE.LineSegments>(null);
  // Hover reaction per tower (0..1), eased, and an extra spin for floating fragments.
  const hoverAmt = useMemo(() => new Float32Array(city.towers.length), []);
  const hoverSpin = useMemo(() => new Float32Array(city.towers.length), []);
  // Close-ups: buildings between the camera and the landmark sink into the platform.
  const sinkAmt = useMemo(() => new Float32Array(city.towers.length), []);
  const lastHovered = useRef(-1);
  // Rings of light that climb a tower's facade: one for hover, two for the zone landmark in focus.
  const scanGeom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5], 3),
    );
    return g;
  }, []);
  const scanMats = useMemo(
    () =>
      [0, 1, 2].map(
        () =>
          new THREE.LineBasicMaterial({
            color: new THREE.Color(LIVE).multiplyScalar(2.4),
            toneMapped: false,
            transparent: true,
            opacity: 0,
          }),
      ),
    [],
  );
  const scanRefs = useRef<(THREE.LineLoop | null)[]>([]);
  const edgeGeoms = useMemo(() => towerGeoms.map((g) => new THREE.EdgesGeometry(g, 30)), [towerGeoms]);
  const edgeMat = useMemo(
    () => new THREE.LineBasicMaterial({ color: STEEL, transparent: true, opacity: 0.4 }),
    [],
  );
  const coreMats = useMemo(
    () =>
      city.towers.map(() => new THREE.MeshBasicMaterial({ color: MIST, toneMapped: false })),
    [],
  );

  const bridgeGeoms = useMemo(
    () =>
      city.bridges.map(
        (b) =>
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(b.points.map((p) => new THREE.Vector3(...p))),
            40,
            0.011,
            5,
          ),
      ),
    [],
  );
  const bridgeMats = useMemo(() => city.bridges.map((_, i) => makeFlowMaterial(LIVE, i, false)), []);

  const routeGeoms = useMemo(
    () =>
      city.route.map(
        ({ bridge }) =>
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(city.bridges[bridge].points.map((p) => new THREE.Vector3(...p))),
            40,
            0.02,
            6,
          ),
      ),
    [],
  );
  const routeMats = useMemo(
    () => city.route.map(({ reverse }, i) => makeFlowMaterial(MIST, i, reverse, true)),
    [],
  );

  const gridGeom = useMemo(() => buildPlatformGrid(), []);
  const gridMat = useMemo(() => makeGridMaterial(), []);

  useEffect(
    () => () => {
      [...towerGeoms, ...realGeoms, ...realEdgeGeoms, ...edgeGeoms, ...bridgeGeoms, ...routeGeoms, gridGeom, scanGeom].forEach((g) => g.dispose());
      [edgeMat, hoverMat, ...scanMats, gridMat, ...coreMats, ...bridgeMats, ...routeMats].forEach((m) => m.dispose());
    },
    [towerGeoms, realGeoms, realEdgeGeoms, edgeGeoms, bridgeGeoms, routeGeoms, gridGeom, scanGeom, edgeMat, hoverMat, scanMats, gridMat, coreMats, bridgeMats, routeMats],
  );

  const dest = city.towers[city.destination];

  // Runs before other frame callbacks so the scene reads one consistent state.
  useFrame((three, dt) => {
    const delta = Math.min(dt, 0.05);
    const time = three.clock.elapsedTime;
    const s = state.current;
    const introDone = useStore.getState().introPhase === "done";
    const d = introDone ? 1 : frame.introDisperse;

    // Story position: the stepper tweens the target; the scene follows it closely.
    const target = introDone ? frame.storyTarget : 0;
    const mv = frame.move;
    const jumping = introDone && mv.active;
    if (jumping) {
      // A jump across several stops: leave the old stop in the first half, settle into the new
      // one in the second, so nothing in between flashes past.
      const dir = Math.sign(mv.to - mv.from);
      s.pos = mv.t < 0.5 ? mv.from + dir * mv.t : mv.to - dir * (1 - mv.t);
    } else if (frame.snap || frame.jump) {
      s.pos = target;
      frame.jump = false;
    } else {
      s.pos = THREE.MathUtils.damp(s.pos, target, 7, delta);
      if (Math.abs(s.pos - target) < 1e-4) s.pos = target;
    }
    frame.storyEased = s.pos;
    const pos = s.pos;
    // The city build follows the jump's own progress when a jump starts or ends in the hero.
    const p = jumping
      ? THREE.MathUtils.lerp(THREE.MathUtils.clamp(mv.from, 0, 1), THREE.MathUtils.clamp(mv.to, 0, 1), mv.t)
      : THREE.MathUtils.clamp(pos, 0, 1);
    const after = pos > 1;
    const aspect = size.width / size.height;
    const narrow = aspect < 0.9;

    // How present each stop is (1 when the camera is there).
    const at = (id: string) => arrivedAt(pos, STOP[id]);
    const zoneAt = zoneStories.map((z) => at(z.slug));
    const archAt = at("platform");
    const outroAt = at("begin");
    const overviewAt = at("zones");

    windowUniforms.uTime.value = time;
    windowUniforms.uWindows.value = 0.14 + 0.86 * smoothstep(0.36, 0.5, p);

    // Pointer: gentle tilt of the whole city at every stage.
    // Only a hint of response to the pointer: the city should feel solid, never wobble.
    s.tiltX = THREE.MathUtils.damp(s.tiltX, frame.pointer.y * 0.012, 1.5, delta);
    s.tiltY = THREE.MathUtils.damp(s.tiltY, frame.pointer.x * 0.025, 1.5, delta);
    tilt.current?.rotation.set(s.tiltX, s.tiltY, 0);

    const cityRot = -0.55 + p * 0.95 + Math.sin(time * 0.12) * 0.03;
    if (cityGroup.current) {
      cityGroup.current.rotation.y = cityRot;
      cityGroup.current.position.y = CITY_Y;
      cityGroup.current.updateMatrixWorld();
      cityGroup.current.localToWorld(spreadUniforms.uSpreadCenter.value.set(0, 0, 0));
    }

    // The spread: once the city has landed, a wave runs out from its centre and turns every
    // fragment into a real building, with streets and traffic behind it.
    const spread = range(p, 0.44, 0.95);
    const radius = spread > 0 ? spreadRadius(smoothstep(0, 1, spread) * 0.35 + spread * 0.65) : 0;
    spreadUniforms.uSpreadRadius.value = radius;

    // The sky wakes as the wave crosses the land: night, then a cold blue-hour dawn.
    const dawn = smoothstep(0.5, 0.97, p);
    skyUniforms.uDawn.value = dawn;
    const fogCol = scene.fog as THREE.Fog | null;
    if (fogCol) {
      fogCol.color.copy(nightColor).lerp(HORIZON, dawn);
      // near/far are set after the camera, so the fog follows the camera's distance.
    }
    if (scene.background instanceof THREE.Color) scene.background.copy(fogCol?.color ?? nightColor);
    if (sun.current && cityGroup.current) {
      const L = sun.current;
      L.intensity = dawn * 1.5;
      L.position.copy(skyUniforms.uSunDir.value).multiplyScalar(SUN_DIST);
      L.target.position.set(0, CITY_Y, 0);
      L.target.updateMatrixWorld();
    }

    // Platform: grid draws outward, then the solid base rises into place.
    gridMat.uniforms.uReveal.value = easeOutCubic(range(p, 0, 0.12));
    gridMat.uniforms.uTime.value = time;
    gridMat.uniforms.uLive.value = smoothstep(0.36, 0.46, p);
    if (platform.current) {
      const rise = easeOutCubic(range(p, 0.03, 0.15));
      // Once the land is real all round, the platform's rim is no longer needed.
      platform.current.visible = rise > 0.001 && radius < CITY_RADIUS + 1.6;
      platform.current.position.y = -0.08 - (1 - rise) * 1.2;
    }

    // Zone in focus (if any) and the building the camera is looking at.
    let closeZone = -1;
    let closeAmt = 0;
    zoneAt.forEach((a, z) => {
      if (a > closeAmt) {
        closeAmt = a;
        closeZone = z;
      }
    });
    if (closeAmt < 0.05) closeZone = -1;

    // Landmark shapeshift: each zone's building turns into its sculpture as the camera
    // arrives, and back into a tower as it leaves. All four hold their forms over the map.
    const morphs = spreadUniforms.uMorph.value;
    const shapeshift = flags.zoneVisual === "models";
    zoneAt.forEach((a, z) => {
      const goal = shapeshift ? Math.max(a, archAt * 0.9) : 0;
      morphs[z] = THREE.MathUtils.damp(morphs[z], goal, goal > morphs[z] ? 1.5 : 2.5, delta);
    });

    const built = after || p > 0.4;
    const hv = frame.hovered;
    if (hv >= 0) lastHovered.current = hv;
    const H = hv >= 0 ? city.towers[hv] : null;
    const dims = spreadUniforms.uTowerDim.value;
    const focuses = spreadUniforms.uTowerFocus.value;

    city.towers.forEach((tower, i) => {
      const g = towerRefs.current[i];
      if (!g) return;
      placeTower(g, tower, p, time, d);

      // Make way for the zone camera, then rise again once it moves on.
      const sinkTarget = closeZone >= 0 && closeAmt > 0.3 && blocksView(i, closeZone, narrow) ? 1 : 0;
      sinkAmt[i] = THREE.MathUtils.damp(sinkAmt[i], sinkTarget, 3.2, delta);
      // Retract into the street rather than slide through the platform.
      if (sinkAmt[i] > 0.001) g.scale.y = Math.max(0.001, g.scale.y * (1 - easeInOutCubic(sinkAmt[i]) * 0.97));

      // Hover: lift and ripple once built; spin up while floating.
      const dist = H ? Math.hypot(tower.x - H.x, tower.z - H.z) : 99;
      const target = !H ? 0 : i === hv ? 1 : built ? Math.exp(-dist * 1.5) * 0.7 : 0;
      const k = THREE.MathUtils.damp(hoverAmt[i], target, 9 / (1 + dist * 1.8), delta);
      hoverAmt[i] = k;
      if (k > 0.001) {
        if (built) g.position.y += k * 0.2;
        else hoverSpin[i] += k * delta * 2.2;
      }
      if (hoverSpin[i] !== 0 && !built) {
        tmpAxis.set(...tower.spinAxis);
        g.rotateOnAxis(tmpAxis, hoverSpin[i]);
      }

      // District focus: everything outside the zone in view steps back; its landmark lights up.
      let dim = 0;
      zoneAt.forEach((a, z) => {
        if (tower.district !== z) dim = Math.max(dim, a);
      });
      let focus = 0;
      if (tower.landmark >= 0) focus = Math.max(zoneAt[tower.landmark], archAt * 0.8, overviewAt * 0.5);
      if (i === city.destination) focus = Math.max(focus, outroAt * 0.6);
      dims[i] = THREE.MathUtils.damp(dims[i], dim * 0.9, 4, delta);
      focuses[i] = THREE.MathUtils.damp(focuses[i], focus, focus > focuses[i] ? 1.6 : 4, delta);

      // Abstract-only details disappear once the wave has passed the tower.
      const real = Math.hypot(tower.x, tower.z) < radius - 0.45;
      const edges = edgeRefs.current[i];
      if (edges) edges.visible = !real;
      const core = coreRefs.current[i];
      if (core) core.visible = !real;
      const rm = realRefs.current[i];
      // A shapeshifting landmark's shadow would show its tower shape, so it casts none then.
      if (rm) rm.castShadow = real && !(tower.landmark >= 0 && spreadUniforms.uMorph.value[tower.landmark] > 0.05);
      if (tower.material === "glass") {
        const lit = 0.2 + smoothstep(0.36, 0.5, p) * 0.45;
        coreMats[i].color.set(MIST).multiplyScalar(lit + Math.sin(time * 1.3 + i) * 0.08);
      }
    });

    // Hover highlight: a live outline and a climbing ring on the tower under the pointer.
    const hi = lastHovered.current;
    const hg = hi >= 0 ? towerRefs.current[hi] : null;
    // Outlines follow the tower shape, so they skip a landmark mid-shapeshift.
    const hMorph = hi >= 0 && city.towers[hi].landmark >= 0 ? spreadUniforms.uMorph.value[city.towers[hi].landmark] : 0;
    const hk = hi >= 0 ? hoverAmt[hi] * (1 - Math.min(1, hMorph * 4)) : 0;
    if (hoverLines.current) {
      hoverLines.current.visible = !!hg && hk > 0.01;
      hoverMat.opacity = hk;
      if (hg) {
        const H2 = city.towers[hi];
        const eg = Math.hypot(H2.x, H2.z) < radius - 0.45 ? realEdgeGeoms[hi] : edgeGeoms[hi];
        if (hoverLines.current.geometry !== eg) hoverLines.current.geometry = eg;
        hoverLines.current.position.copy(hg.position);
        hoverLines.current.quaternion.copy(hg.quaternion);
        hoverLines.current.scale.copy(hg.scale).multiplyScalar(1.015);
      }
    }
    placeScan(scanRefs.current[0], scanMats[0], hg, hi, (time * 0.9) % 1, hk);

    // The zone landmark in view: two rings climb it and a marker pulses at its base, so it is
    // always clear which building the camera is on.
    const lm = closeZone >= 0 ? landmarks[closeZone] : -1;
    const lg = lm >= 0 ? towerRefs.current[lm] : null;
    // Rings follow the tower's outline, so they only show while it has not shapeshifted.
    const ringAmt = closeAmt * (lm >= 0 && flags.zoneVisual === "models" ? 0 : 1);
    placeScan(scanRefs.current[1], scanMats[1], lg, lm, (time * 0.35) % 1, ringAmt);
    placeScan(scanRefs.current[2], scanMats[2], lg, lm, (time * 0.35 + 0.5) % 1, ringAmt);
    if (focusRing.current && focusRingMat.current) {
      const fr = focusRing.current;
      fr.visible = !!lg && closeAmt > 0.02;
      if (lg && lm >= 0) {
        const L = city.towers[lm];
        const t = (time * 0.6) % 1;
        const base = Math.max(L.tiers[0].w, L.tiers[0].d) * 0.75;
        fr.position.set(lg.position.x, 0.03, lg.position.z);
        fr.scale.setScalar(base + t * 0.9);
        focusRingMat.current.opacity = closeAmt * (1 - t) * 0.9;
      }
    }

    // Bridges: ignite from the centre outward in the hero, then each stop sets the network's mood.
    const settle = smoothstep(0.5, 0.6, p);
    const cur = Math.round(pos);
    city.bridges.forEach((b, i) => {
      const mesh = bridgeRefs.current[i];
      if (!mesh) return;
      const s0 = 0.38 + b.delay * 0.08;
      const ignite = range(p, s0, s0 + 0.06);
      const sunk = Math.max(sinkAmt[b.a], sinkAmt[b.b]) > 0.25;
      mesh.visible = ignite > 0.001 && !sunk;
      const u = bridgeMats[i].uniforms;
      u.uTime.value = time;
      let steady = settle;
      let boost = 0;
      let dimTo = 1;
      const lit = ignite;
      if (after) {
        const path = bridgePath.get(i);
        const stopId = stops[cur].id;
        const z = zoneStories.findIndex((zs) => zs.slug === stopId);
        if (z >= 0) {
          const inZone = b.district === z;
          steady = inZone ? 0 : 1;
          boost = inZone ? 1.2 : 0;
          dimTo = inZone ? 1 : 0.3;
        } else if (stopId === "platform") {
          // Every zone feeds the next: the paths between them carry the flow.
          steady = path === undefined ? 1 : 0;
          boost = path === undefined ? 0 : 1.3;
          dimTo = path === undefined ? 0.35 : 1;
        } else if (stopId === "begin") {
          boost = 0.6;
        }
      }
      u.uIgnite.value = lit;
      u.uSteady.value = THREE.MathUtils.damp(u.uSteady.value, steady, 4, delta);
      u.uBoost.value = THREE.MathUtils.damp(u.uBoost.value, boost, 4, delta);
      u.uDim.value = THREE.MathUtils.damp(u.uDim.value, dimTo, 4, delta);
    });

    // Completion route: traces to the tallest tower at the end of the build, then rests.
    const trace = easeInOutCubic(range(p, 0.88, 0.97)) * city.route.length;
    const routeDim = after ? Math.max(0.22, outroAt) : 1;
    city.route.forEach((_, i) => {
      const mesh = routeRefs.current[i];
      if (!mesh) return;
      const draw = THREE.MathUtils.clamp(trace - i, 0, 1);
      const rb = city.bridges[city.route[i].bridge];
      mesh.visible = draw > 0.001 && Math.max(sinkAmt[rb.a], sinkAmt[rb.b]) < 0.25;
      routeMats[i].uniforms.uIgnite.value = draw;
      routeMats[i].uniforms.uTime.value = time;
      routeMats[i].uniforms.uDim.value = routeDim;
    });
    if (beacon.current) {
      const b = after ? outroAt : easeOutCubic(range(p, 0.95, 1));
      beacon.current.visible = b > 0.001;
      beacon.current.scale.set(1, Math.max(0.001, b), 1);
    }

    // A ring of live data sweeps across the city once the network is up.
    if (scan.current && scanMat.current) {
      const on = smoothstep(0.38, 0.45, p) * (1 - smoothstep(0.5, 0.7, p)) ;
      const t = (time % 3.4) / 3.4;
      scan.current.visible = on > 0.01;
      scan.current.scale.setScalar(0.15 + t * (CITY_RADIUS + 0.3));
      scanMat.current.opacity = (1 - t) * (1 - t) * 0.7 * on;
    }

    // Camera: glide from stop to stop, arcing over the city on longer moves.
    const grp = cityGroup.current;
    if (jumping && grp) {
      // One arc straight from the start station to the destination, rising with the distance.
      stationCamera(mv.from, grp, narrow, tA, lA, p);
      stationCamera(mv.to, grp, narrow, tB, lB, p);
      camPos.lerpVectors(tA, tB, mv.t);
      camLook.lerpVectors(lA, lB, mv.t);
      camPos.y += Math.sin(Math.PI * mv.t) * Math.min(3.5, 1 + tA.distanceTo(tB) * 0.18);
    } else if (pos <= 1 || !grp) {
      heroCamera(p, narrow, camPos, camLook);
    } else {
      const seg = Math.min(LAST_STOP - 1, Math.floor(pos));
      const f = pos - seg;
      stationCamera(seg, grp, narrow, tA, lA);
      stationCamera(seg + 1, grp, narrow, tB, lB);
      camPos.lerpVectors(tA, tB, f);
      camLook.lerpVectors(lA, lB, f);
      if (tA.distanceTo(tB) > 2) camPos.y += Math.sin(Math.PI * f) * 1.2;
      // A slow sway while you read, so the world never freezes.
      const sway = Math.sin(time * 0.08) * 0.025;
      const dx = camPos.x - camLook.x;
      const dz = camPos.z - camLook.z;
      camPos.x = camLook.x + dx * Math.cos(sway) - dz * Math.sin(sway);
      camPos.z = camLook.z + dx * Math.sin(sway) + dz * Math.cos(sway);
    }
    if (!introDone) {
      const k = easeInOutCubic(range(d, 0.05, 1));
      camPos.lerpVectors(INTRO_CAMERA, camPos, k);
      camLook.multiplyScalar(k);
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    // Fog starts beyond the city whatever the camera's distance, so high or distant views never
    // lose the buildings, while the far land still fades into the horizon.
    if (fogCol) {
      const toCity = camPos.distanceTo(spreadUniforms.uSpreadCenter.value);
      fogCol.near = Math.max(12, toCity - 2) - dawn * 2;
      fogCol.far = Math.max(36, toCity + 22) - dawn * 8;
    }

    // Composition: the scene sits beside the text (right on wide screens, above on narrow ones).
    const compose = Math.max(easeInOutCubic(range(p, 0.85, 0.97)), after ? 1 : 0);
    const cam = camera as THREE.PerspectiveCamera;
    if (compose > 0.001) {
      const w = size.width;
      const h = size.height;
      const ox = narrow ? 0 : -w * 0.2 * compose;
      const oy = narrow ? h * (after ? 0.27 : 0.31) * compose : 0;
      cam.setViewOffset(w, h, ox, oy, w, h);
    } else if (cam.view) {
      cam.clearViewOffset();
    }
    cam.updateMatrixWorld();

    writeAnchors(cam, size.width, size.height);

    // Darken the scene behind the text once there is text on screen.
    frame.vignette = compose * (pos < 0.5 ? 0 : 1);

    // Transition pass: a glitch while the camera travels into a chapter.
    const seg = Math.floor(pos);
    const into = Math.min(LAST_STOP, seg + 1);
    const glitch = after || pos > 1 - 1e-6 ? (stops[into].glitch && seg >= 1 ? Math.sin(Math.PI * (pos - seg)) * 0.85 : 0) : 0;
    frame.transition = Math.max(frame.introTransition, glitch);
  }, -1);

  function writeAnchors(cam: THREE.Camera, w: number, h: number) {
    const put = (id: string, v: THREE.Vector3) => {
      v.project(cam);
      const a = (frame.anchors[id] ??= { x: 0, y: 0, on: false });
      a.x = ((v.x + 1) / 2) * w;
      a.y = ((1 - v.y) / 2) * h;
      a.on = v.z < 1 && v.z > -1;
    };
    city.towers.forEach((t, i) => {
      const g = towerRefs.current[i];
      if (!g) return;
      const lift = t.landmark >= 0 ? spreadUniforms.uMorph.value[t.landmark] * 0.15 : 0;
      put(`t${i}`, g.localToWorld(v1.set(0, t.height + 0.04 + lift, 0)));
    });
    const grp = cityGroup.current;
    if (!grp) return;
    put("platform", grp.localToWorld(v1.set(CITY_RADIUS * 0.15, 0.02, CITY_RADIUS * 0.95)));
    const central = city.bridges.reduce((best, b, i) => (b.delay < city.bridges[best].delay ? i : best), 0);
    const mid = city.bridges[central].points[12];
    put("bridge", grp.localToWorld(v1.set(mid[0], mid[1], mid[2])));
    put("dest", grp.localToWorld(v1.set(dest.x, dest.height + 1.8, dest.z)));
  }

  useEffect(
    () => () => {
      const cam = camera as THREE.PerspectiveCamera;
      cam.clearViewOffset();
      frame.transition = 0;
      frame.vignette = 0;
      spreadUniforms.uMorph.value.fill(0);
      const f = scene.fog as THREE.Fog | null;
      if (f) {
        f.color.copy(nightColor);
        f.near = 14;
        f.far = 36;
      }
      if (scene.background instanceof THREE.Color) scene.background.copy(nightColor);
      skyUniforms.uDawn.value = 0;
    },
    [camera, scene],
  );

  return (
    <>
    <SkyDome />
    <directionalLight
      ref={sun}
      intensity={0}
      castShadow
      shadow-mapSize={[tier === "high" ? 2048 : 1024, tier === "high" ? 2048 : 1024]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.02}
      shadow-camera-left={-7}
      shadow-camera-right={7}
      shadow-camera-top={7}
      shadow-camera-bottom={-7}
      shadow-camera-near={1}
      shadow-camera-far={34}
    />
    <group ref={tilt}>
      <group ref={cityGroup} position-y={CITY_Y}>
        <mesh ref={platform} material={materials.platform} visible={false} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[CITY_RADIUS + 0.2, CITY_RADIUS + 0.35, 0.16, 96, 1]} />
        </mesh>
        <lineSegments geometry={gridGeom} material={gridMat} position-y={0.012} raycast={NO_RAYCAST} />
        <CityGround materials={materials} />
        {flags.zoneVisual === "particles" ? <ZoneDiagrams /> : null}
        <mesh ref={focusRing} rotation-x={-Math.PI / 2} visible={false} raycast={NO_RAYCAST}>
          <ringGeometry args={[0.96, 1, 96]} />
          <meshBasicMaterial
            ref={focusRingMat}
            color={new THREE.Color(LIVE).multiplyScalar(2.2)}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <lineSegments ref={hoverLines} material={hoverMat} visible={false} raycast={NO_RAYCAST} />
        {scanMats.map((m, k) => (
          <lineLoop
            key={`scan${k}`}
            ref={(el) => {
              scanRefs.current[k] = el;
            }}
            geometry={scanGeom}
            material={m}
            visible={false}
            raycast={NO_RAYCAST}
          />
        ))}

        {city.towers.map((tower, i) => (
          <group
            key={i}
            ref={(g) => {
              towerRefs.current[i] = g;
            }}
          >
            <mesh
              geometry={towerGeoms[i]}
              material={materials[tower.material]}
              onPointerOver={(e) => {
                e.stopPropagation();
                frame.hovered = i;
              }}
              onPointerOut={() => {
                if (frame.hovered === i) frame.hovered = -1;
              }}
            />
            <mesh
              ref={(el) => {
                realRefs.current[i] = el;
              }}
              geometry={realGeoms[i]}
              material={materials.facade}
              receiveShadow
              raycast={NO_RAYCAST}
            />
            <lineSegments
              ref={(el) => {
                edgeRefs.current[i] = el;
              }}
              geometry={edgeGeoms[i]}
              material={edgeMat}
              raycast={NO_RAYCAST}
            />
            {tower.material === "glass" ? (
              <mesh
                ref={(el) => {
                  coreRefs.current[i] = el;
                }}
                position-y={tower.height * 0.47}
                material={coreMats[i]}
                raycast={NO_RAYCAST}
              >
                <boxGeometry
                  args={[tower.tiers[0].w * 0.16, tower.height * 0.9, tower.tiers[0].d * 0.16]}
                />
              </mesh>
            ) : null}
          </group>
        ))}

        {city.bridges.map((_, i) => (
          <mesh
            key={`b${i}`}
            ref={(m) => {
              bridgeRefs.current[i] = m;
            }}
            geometry={bridgeGeoms[i]}
            material={bridgeMats[i]}
            visible={false}
            raycast={NO_RAYCAST}
          />
        ))}
        {city.route.map((_, i) => (
          <mesh
            key={`r${i}`}
            ref={(m) => {
              routeRefs.current[i] = m;
            }}
            geometry={routeGeoms[i]}
            material={routeMats[i]}
            visible={false}
            raycast={NO_RAYCAST}
          />
        ))}

        {/* Beacon: grows upward from the destination tower's roof once the work arrives. */}
        <group ref={beacon} position={[dest.x, dest.height, dest.z]} visible={false}>
          <mesh position-y={0.9}>
            <boxGeometry args={[0.022, 1.8, 0.022]} />
            <meshBasicMaterial color={new THREE.Color(MIST).multiplyScalar(3)} toneMapped={false} />
          </mesh>
        </group>

        <mesh ref={scan} rotation-x={-Math.PI / 2} position-y={0.02} visible={false} raycast={NO_RAYCAST}>
          <ringGeometry args={[0.97, 1, 128]} />
          <meshBasicMaterial
            ref={scanMat}
            color={new THREE.Color(LIVE).multiplyScalar(2.2)}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
      <Dust />
    </group>
    </>
  );
}

/**
 * Whether tower `i` hides the lower half of the zone landmark from the zone camera: it stands
 * in the corridor between them and rises above the line of sight.
 */
function blocksView(i: number, zone: number, narrow: boolean) {
  const li = landmarks[zone];
  if (i === li) return false;
  const L = city.towers[li];
  const t = city.towers[i];
  const [dx, dz] = closeUpDirections[zone];
  const dist = zoneDist(narrow);
  const camY = zoneCamY(L.height, narrow);
  const cx = L.x + dx * dist;
  const cz = L.z + dz * dist;
  const vx = t.x - cx;
  const vz = t.z - cz;
  const depth = -(vx * dx + vz * dz);
  const side = vx * dz - vz * dx;
  if (depth < 0.2 || depth > dist - 0.35 || Math.abs(side) > 0.62) return false;
  const sight = THREE.MathUtils.lerp(camY, L.height * 0.2, depth / dist);
  return t.height + 0.05 > sight;
}

const zoneDist = (narrow: boolean) => (narrow ? 14 : ZONE_CAMERA_DIST);
const zoneCamY = (h: number, narrow: boolean) => (narrow ? h * 0.9 + 3 : h * 0.62 + 1.4);

/** Puts a ring of light around tower `i` at height fraction `t`, following its transform. */
function placeScan(
  ring: THREE.LineLoop | null | undefined,
  mat: THREE.LineBasicMaterial,
  g: THREE.Object3D | null,
  i: number,
  t: number,
  strength: number,
) {
  if (!ring) return;
  if (!g || i < 0 || strength < 0.01) {
    ring.visible = false;
    return;
  }
  const tower = city.towers[i];
  const y = t * tower.height;
  const tier = tower.tiers.find((tr) => y >= tr.y && y <= tr.y + tr.h) ?? tower.tiers[0];
  ring.visible = true;
  ring.position.set(0, y, 0).applyQuaternion(g.quaternion).multiply(g.scale).add(g.position);
  ring.quaternion.copy(g.quaternion);
  ring.scale.set(tier.w * 1.06 * g.scale.x, 1, tier.d * 1.06 * g.scale.z);
  // Fade in at the base and out at the top, so the ring reads as light moving up.
  mat.opacity = strength * Math.sin(Math.PI * t);
}

function heroCamera(p: number, narrow: boolean, pos: THREE.Vector3, look: THREE.Vector3) {
  const t = THREE.MathUtils.clamp(p, 0, 1);
  heroPath.getPoint(t, pos);
  heroLook.getPoint(t, look);
  if (narrow) pos.multiplyScalar(1.75);
}

const tA = new THREE.Vector3();
const tB = new THREE.Vector3();
const lA = new THREE.Vector3();
const lB = new THREE.Vector3();

/** Camera position and target for a stop, in world space. */
function stationCamera(
  index: number,
  group: THREE.Object3D,
  narrow: boolean,
  pos: THREE.Vector3,
  look: THREE.Vector3,
  heroP?: number,
) {
  const station = stops[index].station;
  const far = narrow ? 2.1 : 1;
  switch (station.kind) {
    case "hero":
      heroCamera(heroP ?? (index === 0 ? 0 : 1), narrow, pos, look);
      return; // already in world space
    case "overview":
      pos.set(0, 10.5 * far, 12.5 * far);
      look.set(0, 0.4, 0);
      break;
    case "zone": {
      // A medium shot: the whole landmark and its street, from the side with a clear view.
      const t = city.towers[landmarks[station.zone]];
      const [dx, dz] = closeUpDirections[station.zone];
      const dist = zoneDist(narrow);
      // Framed for the sculpture the tower becomes, which stands taller than the tower.
      const hs = t.height + 0.4;
      pos.set(t.x + dx * dist * 1.08, zoneCamY(hs, narrow), t.z + dz * dist * 1.08);
      look.set(t.x, hs * (narrow ? 0.66 : 0.52), t.z);
      break;
    }
    case "architecture":
      // High above: the four districts read like a map.
      pos.set(0.6, 14.5 * far, 6.5 * far);
      look.set(0, 0, 0.4);
      break;
    case "outro":
      pos.set(0.4, 17 * far, 3.2 * far);
      look.set(0, 0, 0);
      break;
  }
  group.localToWorld(pos);
  group.localToWorld(look);
}

function placeTower(g: THREE.Group, tower: Tower, p: number, time: number, d: number) {
  const start = 0.26 + tower.delay * 0.17;
  const a = range(p, start, start + 0.2);
  const travel = easeInOutCubic(range(a, 0, 0.72));
  const drop = range(a, 0.66, 1);

  // Intro: the fragments burst out from where the mark was.
  const burst = easeOutCubic(range(d, 0.3, 1));
  const bob = Math.sin(time * 0.6 + tower.phase) * 0.15 * (1 - travel);
  const fx = tower.scatter[0] * burst;
  const fy = (tower.scatter[1] + bob) * burst + 0.5 * (1 - burst);
  const fz = tower.scatter[2] * burst;

  // Hover above the slot, then drop in with a short, firm settle.
  const hover = 1.4 + tower.height * 0.4;
  const settle = drop < 1 ? easeOutBack(drop) : 1;
  const tx = tower.x;
  const ty = hover * (1 - settle);
  const tz = tower.z;

  // Scatter positions are in world-like space; cancel the city group offset while floating.
  g.position.set(
    THREE.MathUtils.lerp(fx, tx, travel),
    THREE.MathUtils.lerp(fy - CITY_Y - tower.height / 2, ty, travel),
    THREE.MathUtils.lerp(fz, tz, travel),
  );

  tmpAxis.set(...tower.spinAxis);
  tmpQ.setFromAxisAngle(tmpAxis, tower.phase + time * tower.spinSpeed);
  g.quaternion.copy(tmpQ).slerp(IDENTITY, easeInOutCubic(range(a, 0, 0.7)));
  g.scale.setScalar(Math.max(0.0001, easeOutCubic(range(d, 0.25, 0.75))));
}

function easeOutBack(t: number) {
  const c1 = 1.2;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function buildTowerGeometry(tower: Tower, index: number) {
  const parts = tower.tiers.map((tier) => {
    const g = new RoundedBoxGeometry(tier.w, tier.h, tier.d, 2, 0.018);
    g.translate(0, tier.y + tier.h / 2, 0);
    return g;
  });
  const merged = parts.length === 1 ? parts[0] : mergeGeometries(parts)!;
  if (parts.length > 1) parts.forEach((g) => g.dispose());
  const seeds = new Float32Array(merged.attributes.position.count).fill(index + 1);
  merged.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
  return merged;
}

/**
 * The realistic building revealed by the spread: sharp-edged tiers on a podium, rooftop plant,
 * and a crown and spire on zone landmarks. Facade detail comes from the facade shader.
 */
export function buildRealGeometry(tower: Tower, index: number) {
  type Part = { g: THREE.BufferGeometry; cy: number; f: number };
  const parts: Part[] = [];
  const r = rng(7000 + index);
  const isLandmark = tower.landmark >= 0;
  // Shape: most towers are boxes; some tall ones are round or octagonal, like real skylines.
  const pick = r();
  const shape = isLandmark || tower.height < 1.2 ? 0 : pick < 0.24 ? 1 : pick < 0.4 ? 2 : 0;
  const H = tower.height;
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, slab?: { cy: number; f: number }) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y + h / 2, z);
    parts.push({ g, cy: slab ? slab.cy : -1, f: slab ? slab.f : 0 });
  };
  const tierGeom = (w: number, h: number, d: number, y: number) => {
    if (isLandmark) {
      // Landmarks are stacked floor slabs, so they can shapeshift (see cityMaterials SLAB_GLSL).
      const n = Math.max(1, Math.round(h / 0.22));
      const sh = h / n;
      for (let k = 0; k < n; k++) {
        const y0 = y + k * sh;
        box(w, sh, d, 0, y0, 0, { cy: y0 + sh / 2, f: (y0 + sh / 2) / H });
      }
      return;
    }
    if (shape === 0) return box(w, h, d, 0, y, 0);
    const rad = Math.min(w, d) * 0.53;
    const g = new THREE.CylinderGeometry(rad, rad, h, shape === 1 ? 40 : 8, 1);
    if (shape === 2) g.rotateY(Math.PI / 8);
    g.translate(0, y + h / 2, 0);
    parts.push({ g, cy: -1, f: 0 });
  };
  const base = tower.tiers[0];
  if (H > 0.9) box(base.w * 1.08, 0.1, base.d * 1.08, 0, 0, 0, isLandmark ? { cy: 0.05, f: 0 } : undefined);
  tower.tiers.forEach((t) => tierGeom(t.w, t.h, t.d, t.y));
  const top = tower.tiers[tower.tiers.length - 1];
  const roof = top.y + top.h;
  const topSlab = isLandmark ? { cy: roof - 0.11, f: (roof - 0.11) / H } : undefined;
  const plantW = shape === 0 ? top.w * 0.42 : top.w * 0.34;
  box(plantW, 0.05, top.d * 0.32, shape === 0 ? top.w * 0.14 : 0, roof, shape === 0 ? -top.d * 0.12 : 0, topSlab);
  if (isLandmark) {
    box(top.w * 0.52, 0.16, top.d * 0.52, 0, roof, 0, topSlab);
    box(0.018, 0.62, 0.018, 0, roof + 0.16, 0, topSlab);
  } else if (H > 2) {
    box(0.012, 0.3, 0.012, -top.w * 0.2, roof, top.d * 0.16);
  }
  const flat = parts.map((p) => (p.g.index ? p.g.toNonIndexed() : p.g));
  // Per-vertex slab data, matching each part's vertex count.
  const slab: number[] = [];
  flat.forEach((g, i) => {
    for (let v = 0; v < g.attributes.position.count; v++) slab.push(parts[i].cy, parts[i].f);
  });
  const merged = mergeGeometries(flat)!;
  parts.forEach((p) => p.g.dispose());
  flat.forEach((g) => g.dispose());
  const n = merged.attributes.position.count;
  const fill = (v: number) => new THREE.BufferAttribute(new Float32Array(n).fill(v), 1);
  merged.setAttribute("aSeed", fill(index + 1));
  merged.setAttribute("aKind", fill(isLandmark ? 1 : 0));
  merged.setAttribute("aTop", fill(H));
  merged.setAttribute("aShape", fill(shape === 0 ? 0 : 1));
  merged.setAttribute("aZone", fill(isLandmark ? tower.landmark : -1));
  merged.setAttribute("aSlab", new THREE.BufferAttribute(new Float32Array(slab), 2));
  return merged;
}

function buildPlatformGrid() {
  const pts: number[] = [];
  const R = CITY_RADIUS + 0.15;
  for (let r = 0.6; r <= R + 0.001; r += 0.55) {
    const n = 128;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      pts.push(Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos(a1) * r, 0, Math.sin(a1) * r);
    }
  }
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    pts.push(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6, Math.cos(a) * R, 0, Math.sin(a) * R);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

function makeGridMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uReveal: { value: 0 },
      uTime: { value: 0 },
      uLive: { value: 0 },
      uRadius: spreadUniforms.uSpreadRadius,
      uSteel: { value: new THREE.Color(STEEL) },
      uLiveColor: { value: new THREE.Color(LIVE) },
    },
    vertexShader: /* glsl */ `
      varying float vR;
      void main() {
        vR = length(position.xz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uReveal;
      uniform float uTime;
      uniform float uLive;
      uniform float uRadius;
      uniform vec3 uSteel;
      uniform vec3 uLiveColor;
      varying float vR;
      void main() {
        if (vR < uRadius - 0.2) discard;
        float edge = uReveal * ${(CITY_RADIUS + 0.3).toFixed(2)};
        float shown = step(vR, edge);
        float front = smoothstep(edge - 0.25, edge, vR) * shown * (1.0 - step(0.999, uReveal));
        // Once live, faint rings of data travel outward through the grid.
        float wave = smoothstep(0.9, 1.0, sin(vR * 3.0 - uTime * 2.2)) * uLive;
        vec3 col = mix(uSteel, uLiveColor, max(front, wave));
        gl_FragColor = vec4(col * (1.0 + front * 2.0 + wave), shown * (0.28 + front * 0.7 + wave * 0.5));
      }
    `,
  });
}

/** Light flowing along a tube: bridges (live) and the completion route (mist). */
function makeFlowMaterial(color: string, index: number, reverse: boolean, isRoute = false) {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uIgnite: { value: 0 },
      uSteady: { value: 0 },
      uTime: { value: 0 },
      uBoost: { value: 0 },
      uDim: { value: 1 },
      uOffset: { value: (index * 0.37) % 1 },
      uReverse: { value: reverse ? 1 : 0 },
      uRoute: { value: isRoute ? 1 : 0 },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: /* glsl */ `
      uniform float uReverse;
      varying float vAlong;
      void main() {
        vAlong = uReverse > 0.5 ? 1.0 - uv.x : uv.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIgnite;
      uniform float uSteady;
      uniform float uTime;
      uniform float uBoost;
      uniform float uDim;
      uniform float uOffset;
      uniform float uRoute;
      uniform vec3 uColor;
      varying float vAlong;

      float pulse(float x) {
        float f = fract(x);
        return smoothstep(0.0, 0.06, f) * smoothstep(0.22, 0.06, f);
      }

      void main() {
        if (uRoute > 0.5) {
          // The route is drawn like a precise stroke: a bright head, then a steady line that holds.
          if (vAlong > uIgnite) discard;
          float head = smoothstep(uIgnite - 0.15, uIgnite, vAlong) * (1.0 - step(0.999, uIgnite));
          gl_FragColor = vec4(uColor * (2.2 + head * 3.0) * uDim, 1.0);
          return;
        }
        float lit = smoothstep(vAlong - 0.15, vAlong + 0.02, uIgnite * 1.17);
        float flow = pulse(vAlong * 1.2 - uTime * 0.5 + uOffset) + pulse(vAlong * 1.2 - uTime * 0.5 + uOffset + 0.5);
        float level = mix(0.6 + flow * 2.6, 1.1 + flow * 0.5, uSteady);
        float flash = (1.0 - smoothstep(0.0, 0.4, uIgnite)) * 1.6 * lit;
        gl_FragColor = vec4(uColor * lit * (level + flash + uBoost * (1.0 + flow * 2.0)) * 1.7 * uDim, 1.0);
      }
    `,
  });
}

/** Fine drifting particles give the space depth and constant, quiet motion. */
function Dust() {
  const tier = useStore((s) => s.tier);
  const count = tier === "high" ? 900 : 450;
  const ref = useRef<THREE.ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const r = rng(77);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (r() - 0.5) * 22;
      pos[i * 3 + 1] = (r() - 0.5) * 12;
      pos[i * 3 + 2] = (r() - 0.5) * 18;
      seed[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((s) => {
    if (ref.current) ref.current.uniforms.uTime.value = s.clock.elapsedTime;
  });

  return (
    <points geometry={geometry} frustumCulled={false} raycast={NO_RAYCAST}>
      <shaderMaterial
        ref={ref}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={{ uTime: { value: 0 }, uColor: { value: new THREE.Color(STEEL) } }}
        vertexShader={/* glsl */ `
          attribute float aSeed;
          uniform float uTime;
          varying float vA;
          void main() {
            vec3 p = position;
            p.y = mod(p.y + uTime * (0.05 + aSeed * 0.12) + 6.0, 12.0) - 6.0;
            p.x += sin(uTime * 0.2 + aSeed * 30.0) * 0.3;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = (1.0 + aSeed * 2.0) * (22.0 / -mv.z);
            vA = 0.25 + aSeed * 0.45;
          }
        `}
        fragmentShader={/* glsl */ `
          uniform vec3 uColor;
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.0, d) * vA;
            gl_FragColor = vec4(uColor, a);
          }
        `}
      />
    </points>
  );
}
