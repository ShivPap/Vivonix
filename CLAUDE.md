# Vixonix website: build spec

This file is the source of truth for the Vixonix website rebuild. Read it fully before writing code, and re-read the relevant section before building each page.

## 1. What we are building

Vixonix Consulting Inc. (Toronto, Ontario; info@vixonix.ca) is replacing its current WordPress site at https://vixonix.ca with a custom-built site.

The content and structure are based on Velogic (https://velogic-demo.vercel.app), which is the company's original plan. Reuse Velogic's zones, journey, services and assessment. Change two things:

- **Partners.** Palantir and ServiceNow are the only partners. Velogic's partners, NetoAI and Zirrus 1, are removed and must not appear anywhere on the site.
- **Look and feel.** Entirely new, modeled on the type of experience Igloo Inc (https://www.igloo.inc, Awwwards Site of the Year 2024) delivers: a real-time 3D world you move through as you scroll, a loading sequence that feels like an entrance, distinct 3D objects that represent each offering, interactive particles, glitch and scramble text, and polished transitions. No sound. The theme is Vixonix's own, not Igloo's ice theme. Section 6 explains how to build it.

### Ecosystem context (for accurate copy)

- **Palantir Foundry** integrates data from many systems (ERP, CRM, mainframe, files, APIs). The **Ontology** models the business as objects, relationships and actions. **AIP** runs governed AI agents and logic on that model. **Workshop** builds applications on the Ontology, including consumer-facing apps for external users with restricted, permissioned access.
- **MongoDB Atlas** serves as the live operational data layer: fast reads and writes, real-time data, vector search. MongoDB's modernization tooling moves legacy systems over in stages rather than in a big-bang migration.
- **ServiceNow** runs enterprise workflows: IT, Employee, Customer and Creator (low-code App Engine).
- **The Vixonix story:** Palantir connects the data and decides what to do. MongoDB keeps that data live. ServiceNow turns decisions into assigned, tracked work. Vixonix designs, builds and runs the whole path.
- **Wording rule:** describe the Palantir–ServiceNow handoff as something Vixonix builds, never as a native product integration. Do not claim any formal partnership between MongoDB and Palantir.

## 2. Tech stack

- Next.js (App Router) with TypeScript, deployed on Vercel.
- three.js through React Three Fiber, with drei helpers. One persistent canvas, mounted in the root layout (see section 6).
- `postprocessing` (pmndrs) for bloom, chromatic aberration and the transition pass.
- `three-mesh-bvh` for fast pointer raycasting against 3D objects.
- `troika-three-text` for SDF text rendered in WebGL (scramble and glitch effects).
- GSAP + ScrollTrigger for scroll-driven timelines. Keep native scrolling: no scroll hijacking.
- `detect-gpu` for choosing a quality tier at load.
- Asset pipeline: glTF models compressed with Draco or Meshopt (`gltf-transform`), KTX2 textures.
- Tailwind CSS for the DOM interface layer, driven by the tokens in section 3.
- Content lives in typed data files (`/content/*.ts`), not hard-coded in components, so copy is easy to edit.

## 3. Design direction

### Concept

The site is one continuous 3D world the visitor travels through, in the manner of Igloo Inc. The visual language is Vixonix's own: smoked glass, light and precise geometry, representing enterprise systems becoming connected, live and actionable. It stays professional because the content is always clear: navigation is always visible, every section can be read without interacting, and effects settle down while the visitor reads.

### Color tokens

| Token | Hex | Use |
|---|---|---|
| `night` | `#0F1A24` | Page and scene background (match fog and clear color to it) |
| `depth` | `#16232F` | Raised surfaces, panels, scene fog falloff |
| `mist` | `#E6EBEF` | Primary text |
| `steel` | `#7A8794` | Secondary text, rules, inactive states, resting particles |
| `live` | `#45C4D6` | Live data: moving particles, pulses, active states |

`live` is the only accent color, and it carries meaning: live data and active states. Never use it as decoration or in gradients, and do not introduce other accent colors. Where the story needs to show a task or completed work, use form and motion (a sharper line, a crisper shape, light that settles and holds), not a new color. Primary buttons are `mist` on `night`.

### Typography

- One grotesk family for display and body. Default: Schibsted Grotesk (Google Fonts). A licensed grotesk is fine if the client provides one.
- Large, tightly tracked display headlines. Key headings use the scramble and glitch effects in section 6.
- A monospace face is allowed only for system readouts: the preloader counter and scene coordinates. Nowhere else.
- Body line length under 80 characters. Sentence case everywhere.

### Avoid (these make the site read as AI-generated)

- All-caps eyebrow labels above headings.
- A highlighted single word in a headline (different color, italic or bold).
- `→` appended to buttons and links.
- Middle-dot meta strings (`A · B · C`).
- Grids of identical rounded cards with the same soft shadow.
- Gradient washes.
- Fade-and-slide-up animation on every section. Motion comes from the 3D world and its transitions, not from DOM elements.
- Numbered markers on content that is not a real sequence. The journey is a sequence, so it may be numbered.
- Letter avatars standing in for logos.

## 4. Sitemap

```
/                    Home
/zones               All four zones
/zones/ideaforge
/zones/ai-studio
/zones/ai-foundry    (name under review, see section 10)
/zones/neuralorg
/services            Capability blocks
/industries
/partners            Overview
/partners/palantir
/partners/servicenow
/assessment          AI readiness assessment
/about
/contact
```

## 5. Hero scroll sequence

> **Client decision (2026-11-29):** the first build's abstract block monolith read as plain. The client replaced it with a **connected city**: the hero builds a recognizable object. The client also chose the "build-up and fly-through" loader, asked for the whole home page to be scroll-driven like the hero, and declined the stage captions. The table below is the current hero.

The hero is a real-time 3D scene, built in code inside the persistent canvas (section 6). It tells the Vixonix story in one continuous sequence driven by scroll progress, with the camera moving along a path through the world:

| Progress | Scene |
|---|---|
| 0–0.28 | Tower fragments float and tumble in the dark, in mismatched materials (dark brushed metal, matte stone, smoked glass), with faint flickering windows. They stand for disconnected legacy systems. |
| 0.2–0.62 | A circular platform draws itself as a grid and rises. The towers fly in and drop onto it, centre first, settling into a city. |
| 0.58–0.8 | The city comes alive: windows light up, and `live` light bridges ignite between towers from the centre outward, with pulses travelling through them and a data ring sweeping the platform. |
| 0.8–1.0 | The light settles. A bright `mist` route traces hop by hop across the bridges to the tallest tower, and a beacon rises from its roof and holds: a decision becoming completed work. The headline, subheadline and CTAs decode into place. |

- The section pins for about 460vh. The city tilts toward the pointer at every stage.
- **Callouts (client request):** while fragments float, labels name them as legacy systems (ERP, CRM, Mainframe and so on). As the city assembles, callouts come up from the scene: Palantir Foundry at the platform, live operational data (MongoDB Atlas) at the bridges, ServiceNow at the destination tower. Hovering any tower outlines it in `live` and the cursor names it.
- **Client decisions (2026-11-29, round 3):** no custom cursor (overrides 6.7; keep the system cursor). Hover shows no text: the hovered tower lifts with a live outline and a ring of light climbing it, and once the city is built its neighbours follow in a short ripple. Each zone stop flies the camera in close to that zone's own glass landmark (buildings in the way sink into the platform), then pulls back over the district for the capabilities. Much more scroll between features, with proximity scroll snapping on each stop so a quick flick doesn't skip one.
- **Text reveal (client request):** large text is uncovered by a thin bar of light (a wipe), not the scramble, and only after any glitch transition has cleared.

> **Client decision (2026-11-29), home page structure:** less standard, more immersive. The home page is one continuous scroll through the city, with no standard header bar or footer:
> - HUD: logo top-left, consultation and a full-screen menu top-right, a chapter rail on the right (Systems, Zones, Journey, Begin), system readouts in the corners.
> - After the hero, a long scroll track (see `lib/tour.ts`): an overview with the four zone landmarks labelled; for each zone, an intro stop and a capabilities stop where the four capability blocks come up one by one from towers in that district; the 100-day journey, where the camera follows the work district to district and the path lights up; and an ending frame (the city from above) with the assessment call to action and the footer built in.
> - Copy is expanded with the client's original Velogic text (zone lines, capability blocks, platform flow).

> **Client decisions (2026-12-01, round 4). These replace the scroll track above, and the "no scroll hijacking" rule in section 2 for the home page:**
> - **One gesture, one stop.** The home page is 12 stops (`lib/tour.ts`, `components/home/useStepper.ts`). Any wheel gesture, swipe or arrow key, however big or small, moves exactly one stop, and the camera glides there. Input during a move is ignored, so nobody can skip a section. Home/End jump to the ends. The page does not scroll natively.
> - **Position indicator:** on desktop, a right-hand rail lists every chapter with one tick per stop (clickable), plus a running count and a "Next: …" cue. On phones, a segmented bar runs along the top edge, with the current stop's name and count under the header.
> - **Velogic order and content, nothing moved:** hero (with stats), four zones (one stop each: tagline, one sentence, link), how the platform connects, the 100-day journey (one stop, all five stages, with the light cycling through them), partners (Palantir, then ServiceNow), then the ending with the footer. Zone capability detail is no longer on the home page; it belongs on the zone pages.
> - **Realism with a spread:** the first scroll assembles the city, then a wave runs out from its centre and turns the abstract fragments into realistic buildings. They have curtain-wall or punched-stone facades, lit offices, lobbies, rooftop plant and lit landmark crowns. Streets, lane markings, street light and moving traffic appear too, all in the palette, with a dissolving `live` edge on the wave.
> - **Zone framing:** a medium shot of the whole landmark, neither close nor far. The rest of the city dims, the landmark lights up floor by floor, rings climb it, a marker pulses at its base, and a label names it.

> **Client decisions (2026-12-01, round 5). These update round 4:**
> - **Home page is 9 stops:** start, hero, four zones (overview), IdeaForge, AI Studio, AI Foundry, NeuralOrg, how it connects, get started. The journey moved to `/zones#journey` and the partners to `/partners` (overview), with `/partners/palantir` and `/partners/servicenow` as full pages. The floating fragments carry no text labels.
> - **Every scroll counts:** a gesture made during a move is queued, never dropped. A second scroll during the build speeds the build up. The listeners use document capture, so nothing on the page can swallow a scroll.
> - **Slower build:** stop 0 to 1 takes about 7.5 seconds. The spread runs for about half of that, covers the city, then crosses the land to the horizon.
> - **Real world:** realistic towers (box, round and octagonal, with podiums, crowns and spires); outskirts to the horizon; streets and traffic; a blue-hour sky with a low pale sun, haze and thin clouds that wakes as the spread passes; sun shadows; and the sky reflected in glass. It stays in the palette (no warm colours).
> - **Diagrams from the towers:** each zone landmark puts out a particle diagram (6.3 interiors), and the diagram shapeshifts into the next zone's as the camera moves. If the shapeshift ever looks wrong, set `SHAPESHIFT = false` in `components/canvas/ZoneDiagrams.tsx` for a plain retract-and-rise.
> - **Inner pages** use the particle forms of 6.4 (`components/canvas/FormsWorld.tsx`): the Vixonix mark, the Palantir graph, the MongoDB layers, the ServiceNow ribbon, the zone diagrams and the journey. Sections switch forms as they scroll into the middle of the screen.
> - Home text sits on smoked-glass panels for legibility over the full-frame city.

> **Client decisions (2026-12-02, round 6). These update round 5:**
> - **The build is slower still:** stop 0 to 1 takes about 13 seconds and always plays in full. Scrolling during it does nothing (it used to fast-forward).
> - **No panels behind the text:** the opaque glass panels are gone. Readability comes from a soft vignette in the post pass, darkening the scene where the text sits, plus a dark halo on the letters.
> - **No black-out glitch:** the transition pass no longer dissolves to black, and stops glide without the glitch. The pass keeps only light chromatic aberration and bands, used by the intro.
> - **Shapeshift = the buildings themselves:** each zone landmark is built from floor slabs that move into a sculpture as the camera arrives. IdeaForge twists and blooms, AI Studio splits into offset layers, AI Foundry becomes a faceted crystal, and NeuralOrg becomes a rising spiral. Glowing floor plates show in the gaps. All four hold their forms on the platform map. The particle diagrams remain as a checkpoint: set `flags.zoneVisual = "particles"`, or check out the git tag `checkpoint-particle-diagrams`.
> - Sun shadows run on the high tier only.

> **Client decisions (2026-12-02, round 7):** the hero stop ("Introduction") shows only the headline and subheadline. The buttons and stats are gone, because the invitation to act comes once, at the end. The build takes 9 seconds and moves between stops 1.3 seconds. Never put `inert` on story text: a block under the cursor that turns inert swallows the rest of the scroll gesture and freezes the stepper. Use `pointer-events: none` instead.

> **Round 8 (2026-12-02):**
> - The stepper resets every time the home page is shown. Next keeps hidden pages alive with their effects paused, and a move cut off by leaving used to leave the controller "busy" for ever, so scrolling died after coming back.
> - Coming back home in the same session lands on the Introduction (stop 1), not the unbuilt start.
> - Jumps from the section list fly straight to the destination in one arc (`frame.move`), rather than racing through every stop in between.
> - Fog distance follows the camera, so high and distant views never lose the city.

> **Round 9 (2026-12-02):** wheel gestures (`lib/gesture.ts`, tested by `npm run test:gesture`) now break on a 120 ms silence, or a 60 ms one once momentum has faded, and on any reversal (momentum never reverses), so a gentle new scroll after a swipe is never swallowed. All move timings come from one `moveDuration()` in `useStepper.ts`. One stop takes 1.3 s and the build 9 s. Un-building takes 3 s, a jump takes 2 to 2.8 s, a jump from the start takes 5 s and a jump back to the start 3.2 s. Measured: no frames over 50 ms through the whole page on high tier.

> **Round 10 (2026-12-02):**
> - The home stepper no longer uses GSAP. GSAP's clock sleeps when idle and sometimes failed to wake for a new move, leaving it parked at 0%: the "frozen until I move the mouse" bug. Moves now run on `lib/tween.ts` (plain requestAnimationFrame). Don't reintroduce GSAP there.
> - Jumps to or from the start go in two legs through the Introduction. The city builds (9 s) or comes apart (6 s) at its own pace, never squeezed into a flight.
> - A start cue at the bottom says "Scroll to begin", then "Keep scrolling" once the build starts. It fades out as the Introduction arrives and is not shown again that visit.

> **Zone pages (2026-12-03):**
> - The four zone pages are built from `content/zonePages.ts` (spec section 8 copy) by `components/zones/ZonePageView.tsx`.
> - The centrepiece is the zone's own landmark from the home city (`components/canvas/ZoneWorld.tsx`). Client direction: no repeating animation. It follows the continuous reading position (`frame.zoneProgress`). The page opens on the plain tower, and each capability read turns it a share further into the zone's sculpture while that capability's band of floors lights up (base first, climbing). The camera circles once over the page and rises with the band. Scrolling back plays it in reverse.
> - Zone pages have no "Start with seven questions" block (client: unnecessary). They end on "Built on" and the previous/next zone links.
> - Stats marked CONFIRM stay behind `showUnconfirmedStats`, so AI Studio's SLM-vs-LLM comparison only appears when it is on.
> - The step descriptions in the IdeaForge journey, the SLM pipeline and the AI Foundry teams are short explanations written for the site. Confirm them with the client.

> **Round 12 (2026-12-03):**
> - The "Start with seven questions" block is removed from the zone, Zones and Partners pages. The assessment invitation stays at the end of the home page.
> - Zone pages follow the Velogic zone page:
>   - the zone's headline line and call to action ("Start ideating" and so on), then a titled set of capabilities, each with a one-sentence summary and the detail list;
>   - the journey, pipeline, structure or architecture (NeuralOrg's four layers are new);
>   - a compact close: call to action, "Built on" and the four zones, with this one marked.
> - Zone scene extras, all tied to scrolling: a scan ring rides to the lit band; a data orbit circles it, speeding up while scrolling; the floors open a little while scrolling; the camera eases in on each capability.
> - Every page except home has the ambient background (`AmbientWorld`): a floor grid with live data pulses and dust, travelling with the scroll.
> - Page transition (`components/fx/PageEnter.tsx`, mounted in the layout): on every route change, a line of live light sweeps down and uncovers the page. The screen is never covered. It does not play on home or the first load.

> **Round 13 (2026-12-04):** the client found the motion too aggressive ("don't make the screen shake; make cool things happen with the buildings").
> - **Cameras are steady everywhere:**
>   - home: the city barely follows the pointer and the sway is halved;
>   - zone pages: no dolly in/out, no bobbing, only a slow turn over the whole page;
>   - partner forms and the ambient background: minimal pointer parallax.
> - **The buildings carry the motion:** on zone pages, the floors for the capability being read slide outward like drawers and light up (`uBand`, vertex shader), then settle back.
> - **The Zones page uses the four real sculptures together** (`ZonesWorld`), not particles, with Velogic's Zones page copy ("Where AI innovation comes together", "Enter IdeaForge" and so on). The zone being read is lit and the others dim. Home, the Zones page and the zone pages now share one visual language. Partner pages keep the spec 6.4 particle forms.

> **Round 14 (2026-12-04):**
> - **Sculptures are solid** (client: the separated floors "looked broken"). Floors only turn, shift a little and change width, never part vertically.
>   - Forms: IdeaForge twists; AI Studio is offset stacked trays; AI Foundry is a faceted crystal; NeuralOrg winds as it rises.
>   - On zone pages, the floors being read swell slightly and light up, staying attached.
> - **Zones page journey:** a vertical list in the text column. The sculptures dim and the background darkens behind it, so it reads cleanly.
> - **New pages:** Services, Industries and About (`content/company.ts`), Contact (`ContactForm`) and the readiness assessment (`components/assessment`, scored by `lib/assessmentScore.ts`).
> - **Copy to confirm with the client:** service and industry descriptions; About's "how we engage" steps; the assessment's advice lines and scoring weights.
> - **Submissions are still an open item (section 10, item 7):** the contact form and "Send this report to Vixonix" open the visitor's email app, addressed to info@vixonix.ca. Swap `deliver()` in `ContactForm.tsx`, and the mailto in `Assessment.tsx`, once a form service or CRM is chosen.

> **Round 15 (2026-12-04):**
> - **About page removed** (client), along with its menu and footer links. Sitemap: home, zones (4), services, industries, partners (2), assessment, contact.
> - **Partners overview:** the Palantir / Vixonix / ServiceNow rows before the partner panels are removed as redundant.
> - **Services and Industries now carry the Velogic content** (`content/company.ts`):
>   - **Services:** "AI capability blocks built to stack", six capabilities as tabs, then Vixonix's own platform services.
>   - **Industries:** "AI transformation across every industry", Velogic's nine industries with three use cases each and a filter, plus a line on insurance, the public sector and logistics.
> - **Adapted from Velogic:** the "zero platform licenses" and "no new infrastructure cost" claims are dropped. Velogic's use-case figures are behind `showUnconfirmedStats`.
- Leaving the hero, the camera flies into the zones tour (section 7, item 2), with the transition pass (6.5) marking the crossing. The four zones are four districts of the city, each with a glass landmark tower.
- Captions: not used (client decision).
- **Loader (replaces 6.2's point-assembly intro):** construction guides and corner brackets draw in, a fine line traces the V as real loading progresses, points of light fill it behind the line, it flashes at 100, then the camera dives through the V into the city while the light bursts past.
- Provide a "Skip intro" link that jumps past the pinned section.
- Show the client the hero for review before building anything after it, since it sets the visual quality bar for the whole site.

- **Headline:** Connect your data. Decide with AI. Get the work done.
- **Subheadline:** Vixonix builds on Palantir Foundry and ServiceNow to connect your systems, put governed AI on live operational data, and turn every decision into work your teams actually complete, without ripping out what already works.
- **Buttons:** "Book a consultation" (goes to /contact) and "Take the readiness assessment" (goes to /assessment).

## 6. Immersive layer: building the Igloo-style experience

Igloo Inc's source code is minified and not reproduced here. These techniques come from the studio's public case study (https://awwwards.com/igloo-inc-case-study.html) and are adapted to Vixonix. Their stack was Three.js, three-mesh-bvh, Svelte, GSAP and Vite; ours keeps the same core libraries inside Next.js.

### 6.1 Architecture

- One persistent `<Canvas>` fixed behind the DOM, mounted in the root layout so it survives route changes. Each page and home section registers a scene with the canvas rather than creating its own.
- The camera travels along a spline path through the scenes. Scroll progress drives position on the path (GSAP ScrollTrigger), eased so the camera glides rather than snaps.
- The DOM interface layer sits above the canvas. Only interactive DOM elements take pointer events; empty areas pass the pointer through to the 3D scene.
- At load, `detect-gpu` picks a tier: **high** (full effects), **medium** (fewer particles, lower DPR, no chromatic aberration) or **low** (pre-rendered stills of each object, no live 3D). An adaptive monitor (drei's `PerformanceMonitor`) steps quality down if the frame rate drops.

### 6.2 Preloader and intro

- A real-time intro: the Vixonix mark assembles from scattered points of light while a counter runs 0–100.
- The counter reflects real progress from the asset loading manager, not a fake timer.
- During loading, precompile shaders (`renderer.compile`) and upload textures, so nothing stutters once the experience starts.
- The intro flows directly into the hero: the points of light that formed the mark become the hero's floating fragments, with no cut or blank screen.

### 6.3 Zone artifacts (adapted from Igloo's ice blocks)

Igloo represented each project as an object encased in ice, each with a unique, procedurally grown interior so they didn't look alike while scrolling. Vixonix represents each zone the same way, in its own material: a block of smoked glass (`MeshPhysicalMaterial` with transmission, thickness, IOR around 1.5, slight roughness) holding a glowing internal structure. Each interior is generated by a different algorithm, so each object looks like what the zone does:

| Zone | Interior | Algorithm |
|---|---|---|
| IdeaForge | A drifting cloud of sparks clustering into bright seeds | Noise-driven point cloud with attractor clustering |
| AI Studio | Stacked layers of nodes and links, like a neural network | Layered instanced nodes with line segments between layers |
| AI Foundry | A dense, faceted crystalline core | Fractured polyhedron (Voronoi fracture) |
| NeuralOrg | A branching network spreading through the block like nerves | Space colonization or diffusion-limited aggregation |

- Generate the interiors with a seeded Node script at build time and export them as compressed geometry, so the shapes are identical on every visit and cost nothing at runtime.
- The objects rotate slowly. On hover (raycast with three-mesh-bvh), the object tilts toward the cursor and its interior brightens. On click, the transition pass (6.5) carries the visitor to that zone's page, where the same object stays on screen as the page's centerpiece.

### 6.4 Interactive particles (adapted from Igloo's links section)

Igloo used a particle simulation that swirled and re-formed into a different model for each link, with particles changing color with speed and glowing as they reshaped. Vixonix uses this for the Partners section:

- A GPU particle system (`GPUComputationRenderer`, or a custom ping-pong FBO): about 65k particles on high tier, 16k on medium.
- Target shapes are sampled from simple meshes with `MeshSurfaceSampler`. This is much lighter than Igloo's custom volume-data exporter and gives a similar result.
- One abstract form per partner, never logos:
  - **Palantir:** a connected graph of nodes and links (the Ontology).
  - **MongoDB:** stacked, flowing horizontal layers (the live data layer).
  - **ServiceNow:** a ribbon of discrete units moving in sequence (work moving through a workflow). The particles lock into crisp, evenly spaced units rather than flowing, which distinguishes it from the other forms without a new color.
- Hovering or selecting a partner sends the particles swirling through curl noise into that form. Color maps from `steel` at rest to `live` at speed, with bloom while particles are moving. The pointer gently repels nearby particles.
- Reuse the same system in the footer, where the particles form the Vixonix mark.

### 6.5 Scene transitions

Igloo's transitions mix chromatic aberration, a technical displacement and a frost effect. Vixonix uses one custom post-processing pass driven by a single `transition` value from 0 to 1, combining:

- chromatic aberration that peaks mid-transition;
- a displacement that slices the frame into horizontal bands;
- a "digital dissolve", which replaces Igloo's frost: a noise-threshold reveal of the next scene.

Use it between home sections, out of the hero, and on route changes. Keep each transition under 900ms.

### 6.6 Text effects

- **Scramble:** headings decode character by character into place. In WebGL, swap glyphs through `troika-three-text`, which is how Igloo kept it performant. On inner pages, a lightweight DOM scramble on headings is fine.
- **Glitch:** a brief shader glitch on a heading during transitions and on hover of key links. Use it sparingly, never on body text.
- **Accessibility:** real HTML text is always present for search engines and screen readers. WebGL text is a visual layer marked `aria-hidden`.

### 6.7 Micro-interactions

- A custom cursor that grows into a ring over interactive 3D objects and links. Hide it on touch devices.
- Subtle magnetic pull on primary buttons.
- 3D objects respond to the pointer with tilt and parallax.
- No sound anywhere.

### 6.8 Performance

- Compressed geometry (Draco or Meshopt) and KTX2 textures.
- Load scenes based on how close the visitor is to them; dispose of scenes that are far away.
- Cap the device pixel ratio at 2 on desktop and 1.5 on mobile.
- Pause rendering when the tab is hidden or the canvas is off screen.

### 6.9 Accessibility and fallbacks

- `prefers-reduced-motion`: no camera travel or transitions; pre-rendered stills of each artifact; the hero shows the assembled, glowing monolith as a still.
- No WebGL support: the low tier, a fully functional HTML site.
- Every page fully usable by keyboard, and all content indexable as HTML.

## 7. Home page sections (after the hero)

1. **Partner strip.** Palantir and ServiceNow, with labels per section 10. Use official logos only with permission; until then, use text wordmarks.
2. **Four zones.** The camera travels past the four zone artifacts (6.3) in order, one at a time. Each gets its tagline, one sentence and a link beside it. The path between them makes it clear that the zones feed each other.
3. **The 100-day journey.** The five stages from section 8, shown as a horizontal timeline on desktop and vertical on mobile.
4. **Partners.** The equation and the two partner panels from section 9, with the interactive particles (6.4) re-forming as the visitor moves between partners.
5. **Industries.** Short list linking to /industries.
6. **Proof.** Placeholder until case studies are supplied. Hide the section if it is empty.
7. **Assessment call to action.** "7 questions. Instant personalized report. No call needed."
8. **Contact.** info@vixonix.ca, Toronto, plus a consultation form.

### Headline stats (from Velogic, confirmation required)

- 100 days to AI launch
- 4 innovation zones
- 40% average operational cost reduction (CONFIRM: no figure was visible on Velogic)

Do not use the "0 platform licenses needed" claim. Palantir and ServiceNow are licensed platforms, so it would be inaccurate here.

## 8. Content: zones and journey

Reuse Velogic's copy, adapted as noted. Every statistic marked CONFIRM must be verified by Vixonix before launch; until then, render it behind a `showUnconfirmedStats` flag that defaults to `false`.

### Zone overview

- **IdeaForge.** Explore. Design. Experiment. Where AI concepts are generated, refined and turned into working prototypes.
- **AI Studio.** Build. Train. Deploy. The hands-on environment for data pipelines, model training and deployment.
- **AI Foundry.** Partner. Scale. Lead. Joint development, MLOps and enterprise-grade AI delivery.
- **NeuralOrg.** Connect. Govern. Evolve. The intelligent organizational nervous system connecting people, process, knowledge and AI.

### IdeaForge page

- **Intro:** Your creative engine: the structured environment where AI concepts are generated, refined, prototyped and evolved into solutions.
- **Explore & Ideate:** AI-assisted concept workshops; opportunity scoring against business priorities; feasibility mapping against your data and tech stack, including your Palantir, ServiceNow and MongoDB footprint; stakeholder alignment. *8–12 opportunities per session (CONFIRM).*
- **Design & Develop:** Collaborative design sprints; rapid prototyping in a sandbox; feedback loops with real users; handoff-ready specs for AI Studio. *4x faster concept to prototype (CONFIRM).*
- **Experiment & Innovate:** Isolated sandboxes; access to the latest models and APIs; A/B testing for AI concepts; fully logged experimentation. *91% POC success rate (CONFIRM).*
- **Foster Knowledge:** Shared knowledge base; innovation challenges and hackathons; AI literacy for non-technical staff; office hours. *+72% team AI literacy after 90 days (CONFIRM).*
- **Journey:** AI Concept Workshop, then Feasibility & Prioritization, then Rapid Prototype.

### AI Studio page

- **Intro:** The hands-on environment for building, training and deploying AI, from data preparation to SLM fine-tuning to production.
- **Model Development:** Data pipelines and preprocessing; SLM and LLM fine-tuning on domain data; evaluation dashboards for accuracy, latency and cost; built-in red-teaming. *94% task accuracy (CONFIRM).*
- **Pre-trained Models & APIs:** Unified API layer across major providers; routing by task and cost; prompt libraries and versioning; usage controls. *−87% inference cost (CONFIRM).*
- **Data & Integration (adapted):** Connect source systems through Palantir Foundry pipelines; model the business in the Ontology; serve live operational data from MongoDB Atlas; lineage from source to model; data quality scoring. *91% data quality improvement (CONFIRM).*
- **Deploy & Manage:** Deploy to AWS, Azure, GCP or on-prem; versioning and rollback; live monitoring; retraining on drift. Workshop applications, including consumer-facing apps with restricted access, ship from here. *99.4% uptime (CONFIRM).*
- **SLM pipeline:** Data Ingestion & Preparation, Model Selection & Architecture, Fine-tuning & Evaluation, Production Deployment.
- **SLM vs general LLM:** +28% domain accuracy, −87% cost, −74% latency, 100% data privacy compliance (all CONFIRM).

### AI Foundry page

- **Intro:** The partner-driven engine for co-developing, deploying and scaling AI solutions, with MLOps, talent development and research built in.
- **Joint Solution Development:** Embedded Vixonix engineers; first working demo in 2 weeks; custom enterprise integration; co-creation workshops. *93% POC to production (CONFIRM).*
- **AI Strategy & Consulting:** Maturity assessment; three-horizon roadmap; data strategy and governance; build vs buy vs partner framework. *96% executive buy-in (CONFIRM).*
- **MLOps & Deployment:** CI/CD for models; experiment tracking; drift detection; SLA-backed monitoring. *99.4% uptime SLA (CONFIRM).*
- **Talent Development:** Role-based learning paths; hands-on labs; mentorship; certification programs, including Palantir and ServiceNow certification paths. *85% upskill completion (CONFIRM).*
- **Research & Innovation:** Research pipeline; early access to new model architectures; quarterly roadmap reviews. *Partner NPS 89/100 (CONFIRM).*
- **Org structure:** Solution Engineering, MLOps & DevOps, and Talent & Research, supported by the Palantir and ServiceNow partnerships.

### NeuralOrg page

- **Intro:** NeuralOrg connects people, processes, knowledge and AI into one organizational intelligence, so your business doesn't just use AI, it thinks with it.
- **Organizational Intelligence:** Org mapping; decision flow and bottleneck analysis; expertise location; health scoring. *3.2x decision speed (CONFIRM).*
- **Knowledge Graph (adapted):** Built on the Palantir Ontology: business objects, relationships and actions that are queryable across the organization; automated knowledge capture; gap detection; expertise retention. *−65% knowledge loss (CONFIRM).*
- **AI Governance:** Policy enforcement across models and agents; a full audit trail for every AI-assisted decision; human approval on actions; bias monitoring; compliance mapping (GDPR, ISO 42001). *99% compliance (CONFIRM).*
- **Decision Support:** Context-aware briefings; scenario analysis; risk flagging with evidence; outcome tracking.
- **Workflow Execution (new, replaces Continuous Learning or sits alongside it):** Decisions become ServiceNow work items (incidents, cases, tasks and approvals), routed to the right team and tracked to completion.
- **Cross-Zone Integration:** Bi-directional flows between zones; unified identity and access; a shared ontology; cross-zone ROI dashboards.

### The 100-day journey

1. **Days 1–7, IdeaForge: AI Readiness Assessment.** Map AI maturity, the data landscape and the highest-impact opportunities. Leave week one with a roadmap.
2. **Days 8–30, AI Studio: Foundation & Data Pipeline.** Connect systems through Foundry, stand up the live data layer, and begin first model training.
3. **Days 31–60, AI Studio and AI Foundry: Model Training & Integration.** Fine-tune models, build enterprise integrations, and deploy the first agents with human approval.
4. **Days 61–85, AI Foundry: Production Deployment & MLOps.** Go live with monitoring, versioning and CI/CD, upskilling the team throughout.
5. **Days 86–100, NeuralOrg: Organizational AI Activation.** Connect AI to the org structure, governance and ServiceNow workflows.

## 9. Partners

### Equation

**Palantir** (data integration, Ontology and governed AI) + **Vixonix** (methodology, build and delivery) + **ServiceNow** (workflows across IT, employees, customers and app creation).

Together, clients get decisions made on trusted, connected data, carried out as real work in the systems their teams already use, without stitching the platforms together themselves.

### Palantir panel and page

- **Label:** [TIER, see section 10]
- **Summary:** Foundry and AIP are where we connect a client's scattered systems into one governed model of the business that agents and applications reason over.
- **Capabilities:**
  - Ontology design: business objects, relationships and actions.
  - Workshop applications, including consumer-facing apps for customers and partners with secure, restricted access.
  - AIP agents grounded in governed enterprise context, with a human approving each action.
  - Live operational data from MongoDB Atlas, connected alongside ERP, CRM and legacy systems.
- **Powers:** AI Studio (data and integration) and NeuralOrg (knowledge graph).
- **The full page adds:** How we engage (assess, build, deploy, operate); example solutions by industry; certifications (when supplied); a call to action.

### ServiceNow panel and page

- **Label:** [TIER, see section 10]
- **Summary:** ServiceNow is where decisions become assigned, tracked, accountable work. We build and modernize workflows on the Now Platform and connect them to the intelligence coming out of Foundry.
- **Capabilities:**
  - IT workflows: service management, operations and incident response.
  - Employee workflows: HR service delivery and onboarding.
  - Customer workflows: case management and service operations.
  - Creator workflows: low-code apps on App Engine.
- **Powers:** NeuralOrg (workflow execution and governance) and AI Foundry (delivery).
- **The full page follows the same structure as the Palantir page.**

## 10. Open items (ask the client; do not invent)

1. **Partner tier.** Is Vixonix formally enrolled in the Palantir and ServiceNow partner programs, and at what tier? This sets the labels and whether official logos can be used.
2. **"AI Foundry" name.** It will be confused with Palantir Foundry on a site that discusses both. Keep it until the client decides; possible alternatives include "AI Forge" or "Scale Lab."
3. **Statistics.** Every figure marked CONFIRM needs verification.
4. **Services and industries.** Velogic's pages rendered without content. Use Vixonix's existing services (IT, Customer, Creator and Employee Workflows; Enterprise Security Threat Management; Proactive Vulnerability Protection; Strategic Risk Management; AI-Powered Workflow Assistant; Smart Workflow Data Network; Customer Engagement Solutions) and these industries: Financial Services, Insurance, Telecom, Public Sector, Energy & Utilities, Manufacturing, Healthcare, Retail, Logistics. Confirm with the client.
5. **Case studies.** None supplied yet.
6. **Founding year.** The current site says both "Since 2022" and "Since 2024."
7. **Assessment results.** Score the answers in the browser and show a report instantly. Decide where submissions go (email to info@vixonix.ca through a form service, or a CRM).

## 11. Readiness assessment

Seven steps, using Velogic's questions verbatim:

1. Company name, your name, work email, your role.
2. Organization type.
3. AI journey stage.
4. Data infrastructure.
5. Legacy system impact.
6. Primary AI goal (12 months).
7. Biggest barrier to adoption.

The report maps the answers to a recommended starting zone and journey stage. Show a progress indicator and back and next controls. Every step must be keyboard accessible.

## 12. Build order

1. Scaffold the project, set up tokens and fonts, and build the layout shell (header, footer, nav) and the persistent canvas with quality tiers.
2. Preloader and intro, then the real-time hero (section 5). Review with the client before continuing.
3. Camera path and the transition pass (6.5).
4. The four zone artifacts (6.3). Review one with the client before building all four.
5. The partner particles (6.4).
6. Text effects and micro-interactions.
7. The rest of the home page, then zone pages, partner pages, services, industries, about and contact.
8. The assessment.
9. Pass on performance, accessibility, fallbacks and mobile; deploy a Vercel preview.

## 13. Quality bar

- 60fps on a mid-range laptop at high tier; 30fps or better on a recent mid-range phone at medium tier.
- First meaningful paint (the preloader) under 1.5s. The preloader should rarely run longer than 4s on broadband.
- Responsive down to 360px. Visible keyboard focus. WCAG AA contrast.
- The low-tier and reduced-motion versions are complete, attractive sites, not broken fallbacks.
- Review screenshots and screen recordings of each section against sections 3 and 6 before calling it done.
