/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Play, Pause, Film, Sparkles, ExternalLink, Volume2, VolumeX, Layers, ChevronRight } from 'lucide-react';

const R2 = 'https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/';
const WORK: [string, string, string, string][] = [
  ['Cyberpunk Velocity', 'designs/roadster-3d-car-landing.mp4', 'AMV & Motion', '2M+ Views'],
  ['Ethereal Anime Edit', 'aaaf/living-portrait-hero.mp4', 'Character VFX', '850K Views'],
  ['Valorant Cinematic', 'aaaf/oraciteslArea.mp4', 'Gaming Montage', '1.4M Views'],
  ['Neon Odyssey', 'aaaf/medusa-jellyfish-hero.mp4', 'Visual Effects', '920K Views'],
  ['Dark Echoes Trailer', 'designs/ink-reveal-hover.mp4', 'Commercial Teaser', '450K Views'],
  ['Apex Legends Fragmovie', 'designs/space-voyage-video.mp4', 'High-Octane Edit', '1.1M Views'],
  ['Hypnotic Motion', 'designs/helion-dispatch-landing.mp4', 'Typography & 3D', '620K Views'],
  ['Phantom State Showreel', 'designs/honey-bee-melli-landing.mp4', 'Director Reel 2026', '3.5M Views'],
];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const l1Ref = useRef<HTMLDivElement>(null);
  const l2Ref = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const pagerRef = useRef<HTMLDivElement>(null);
  const crossRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);

  const [activeModalVideo, setActiveModalVideo] = useState<[string, string, string, string] | null>(null);
  const [isPlayingModalAudio, setIsPlayingModalAudio] = useState(false);
  const modalVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!canvas || !stage || !track) return;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    const scene = new THREE.Scene();
    const FOV = 35;
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

    // Ribbon path
    let path: THREE.CatmullRomCurve3;
    let PATH_L = 1;
    const SAMPLES = 1200;
    const pathP: THREE.Vector3[] = [];
    const pathT: THREE.Vector3[] = [];
    const PH0 = -1.5;
    const PH1 = Math.PI * 2 + 1.35;

    function buildPath() {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 160; i++) {
        const t = i / 160;
        const ph = mix(PH0, PH1, t);
        const cs = Math.cos(ph);
        const u = 2 * t - 1;
        const depth = cs > 0 ? 7.6 + 16.4 * (cs ** 0.9) : 7.6 + 2.2 * cs;
        const edge = 0.84 + 0.5 * span(0.14 - t, 0, 0.14) + 0.8 * span(t, 0.84, 1);
        pts.push(new THREE.Vector3(
          edge * Math.sin(ph) * depth * 0.561,
          0.5 * Math.sign(u) * Math.abs(u) ** 1.4 * depth * 0.63,
          -depth
        ));
      }
      path = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      path.arcLengthDivisions = 1500;
      PATH_L = path.getLength();
      pathP.length = 0;
      pathT.length = 0;
      for (let i = 0; i <= SAMPLES; i++) {
        const u = i / SAMPLES;
        pathP.push(path.getPointAt(u));
        pathT.push(path.getTangentAt(u));
      }
    }

    const at = (s: number, op: THREE.Vector3, ot: THREE.Vector3) => {
      const f = clamp(s / PATH_L) * SAMPLES;
      const i = Math.min(SAMPLES - 1, Math.floor(f));
      const k = f - i;
      op.lerpVectors(pathP[i], pathP[i + 1], k);
      ot.lerpVectors(pathT[i], pathT[i + 1], k).normalize();
    };

    // Cards
    const CARD_W = 2.1;
    const CARD_H = 1.32;
    const GAP = 0.03;
    const STEP = CARD_W + GAP;
    const NX = 28;
    const NY = 3;

    const vs = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
    const fs = `uniform sampler2D map;uniform vec2 cover;uniform float aspect,ready,radius;varying vec2 vUv;
    void main(){
      vec2 q=(abs(vUv-.5)-.5)*vec2(aspect,1.)+radius;
      float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
      float px=fwidth(d),a=1.-smoothstep(-px,px,d);
      if(a<.01)discard;
      vec2 uv=vUv;if(!gl_FrontFacing)uv.x=1.-uv.x;
      vec3 c=mix(vec3(.075),texture2D(map,(uv-.5)*cover+.5).rgb,ready);
      float edge=smoothstep(-.012-px,-.012,d);
      gl_FragColor=vec4(mix(c,vec3(1.),edge*.1),a);
    }`;

    interface CardObj {
      i: number;
      title: string;
      category: string;
      views: string;
      v: HTMLVideoElement;
      tex: THREE.VideoTexture;
      geo: THREE.PlaneGeometry;
      mat: THREE.ShaderMaterial;
      mesh: THREE.Mesh;
      rect: { x: number; y: number; w: number; h: number; vw: number; vh: number; c: number; r: number } | null;
    }

    const cards: CardObj[] = WORK.map(([title, src, category, views], i) => {
      const v = document.createElement('video');
      Object.assign(v, {
        crossOrigin: 'anonymous',
        muted: true,
        loop: true,
        playsInline: true,
        preload: 'auto',
        src: R2 + src,
      });
      v.setAttribute('playsinline', '');
      const tex = new THREE.VideoTexture(v);
      tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;

      const geo = new THREE.PlaneGeometry(1, 1, NX, NY);
      const mat = new THREE.ShaderMaterial({
        vertexShader: vs,
        fragmentShader: fs,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          map: { value: tex },
          cover: { value: new THREE.Vector2(1, 1) },
          aspect: { value: CARD_W / CARD_H },
          ready: { value: 0 },
          radius: { value: 0.018 },
        },
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);

      const c: CardObj = { i, title, category, views, v, tex, geo, mat, mesh, rect: null };
      v.addEventListener('loadeddata', () => {
        const va = v.videoWidth / v.videoHeight;
        const ca = CARD_W / CARD_H;
        mat.uniforms.cover.value.set(va > ca ? ca / va : 1, va > ca ? 1 : va / ca);
        mat.uniforms.ready.value = 1;
      });
      return c;
    });

    // Layout
    const GZ = 8;
    let W = innerWidth;
    let H = innerHeight;
    let asp = W / H;
    let cols = 3;
    let rows = 2;
    let tanH = Math.tan((FOV * Math.PI) / 360);

    function resize() {
      if (!stage) return;
      W = window.innerWidth;
      H = window.innerHeight;
      asp = W / H;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H, false);
      camera.aspect = asp;
      camera.fov = asp < 16 / 9 ? Math.atan(0.561 / asp) * 360 / Math.PI : FOV;
      camera.updateProjectionMatrix();
      tanH = Math.tan((camera.fov * Math.PI) / 360);
      cols = asp < 0.9 ? 2 : 3;
      rows = asp < 0.9 ? 3 : 2;
    }
    window.addEventListener('resize', resize);
    resize();
    buildPath();

    function grid(i: number) {
      const vh = 2 * GZ * tanH;
      const vw = vh * asp;
      const gw = vw * (cols === 3 ? 0.74 : 0.88);
      const gap = gw * 0.017;
      const cw = (gw - gap * (cols - 1)) / cols;
      const ch = cw / (CARD_W / CARD_H);
      const gh = ch * rows + gap * 1.6 * (rows - 1);
      const c = i % cols;
      const r = Math.floor(i / cols);
      return {
        x: -gw / 2 + cw / 2 + c * (cw + gap),
        y: gh / 2 - ch / 2 - r * (ch + gap * 1.6),
        w: cw,
        h: ch,
        vw,
        vh,
        c,
        r,
      };
    }

    // Scroll
    let target = 0;
    let p = 0;
    const readScroll = () => {
      if (!track) return;
      target = clamp(window.scrollY / (track.offsetHeight - window.innerHeight));
    };
    window.addEventListener('scroll', readScroll, { passive: true });
    readScroll();

    // Pose
    const op = new THREE.Vector3();
    const ot = new THREE.Vector3();
    const up = new THREE.Vector3();
    const Y = new THREE.Vector3(0, 1, 0);
    const vp = new THREE.Vector3();

    function poseRibbon(c: CardObj, head: number) {
      const pos = c.geo.attributes.position;
      const centre = head - c.i * STEP;
      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const lu = ix / NX - 0.5;
          const lv = 0.5 - iy / NY;
          at(centre + lu * CARD_W, op, ot);
          up.copy(Y).addScaledVector(ot, -Y.dot(ot)).normalize();
          vp.copy(op).addScaledVector(up, lv * CARD_H);
          pos.setXYZ(k, vp.x, vp.y, vp.z);
        }
      }
      pos.needsUpdate = true;
    }

    function poseGrid(c: CardObj, q: number) {
      const g = grid(c.i);
      const pos = c.geo.attributes.position;
      const dx = g.c - (cols - 1) / 2;
      const dy = g.r < rows / 2 ? 1 : -1;
      const ox = dx * g.vw * 0.62 * (1 - q);
      const oy = dy * g.vh * (g.c === 1 ? 0.95 : 0.34) * (1 - q);
      const tilt = (1 - q) * 0.22 * (g.c - 1 || 0.5) * dy;
      const cs = Math.cos(tilt);
      const sn = Math.sin(tilt);
      for (let iy = 0; iy <= NY; iy++) {
        for (let ix = 0; ix <= NX; ix++) {
          const k = iy * (NX + 1) + ix;
          const x = (ix / NX - 0.5) * g.w;
          const y = (0.5 - iy / NY) * g.h;
          pos.setXYZ(k, g.x + ox + x * cs - y * sn, g.y + oy + x * sn + y * cs, -GZ - (1 - q) * 0.6 * Math.sin((ix / NX) * Math.PI));
        }
      }
      pos.needsUpdate = true;
      c.rect = g;
    }

    const RIB_A = 0.14;
    const RIB_B = 0.63;

    function render() {
      const pp = p;
      const rise = 1 - out(span(pp, 0, 0.12));
      const run = mix(-50, 76, span(pp, 0, 0.58));

      if (l1Ref.current) l1Ref.current.style.transform = `translate3d(${run}vw,${rise * 34}vh,0)`;
      if (l2Ref.current) l2Ref.current.style.transform = `translate3d(${-run}vw,${rise * 34}vh,0)`;

      const capA = 1 - span(pp, 0.52, 0.57);
      if (capRef.current) {
        capRef.current.style.opacity = String(capA);
        capRef.current.style.transform = `translate(-50%,calc(-50% + ${rise * 34}vh))`;
      }

      const intro = 1 - span(pp, 0, 0.05);
      [hintRef, pagerRef, crossRef, glowRef].forEach((el) => {
        if (el.current) el.current.style.opacity = String(intro);
      });

      if (ruleRef.current) {
        ruleRef.current.style.transform = `scaleX(${ease(span(pp, 0.72, 0.86))})`;
        ruleRef.current.style.top = '50%';
      }

      const pr = span(pp, RIB_A, RIB_B);
      const head = mix(0, PATH_L + cards.length * STEP, pr);

      for (const c of cards) {
        const s = head - c.i * STEP;
        const end = PATH_L - CARD_W;
        if (s < end) {
          c.mesh.visible = s > CARD_W;
          c.rect = null;
          if (c.mesh.visible) poseRibbon(c, head);
        } else if (c.i < cols * rows) {
          const st = mix(RIB_A, RIB_B, (end + c.i * STEP) / (PATH_L + cards.length * STEP));
          const q = out(span(pp, st, st + 0.13));
          c.mesh.visible = q > 0.001;
          if (c.mesh.visible) poseGrid(c, q);
        } else {
          c.mesh.visible = false;
          c.rect = null;
        }
      }
      renderer.render(scene, camera);
    }

    // Hover detection for grid items & click to open modal
    const handlePointerMove = (e: PointerEvent) => {
      let hit: CardObj | null = null;
      if (p > 0.86) {
        const nx = e.clientX / W - 0.5;
        const ny = 0.5 - e.clientY / H;
        for (const c of cards) {
          const g = c.rect;
          if (!g) continue;
          const x = nx * g.vw;
          const y = ny * g.vh;
          if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) {
            hit = c;
          }
        }
      }
      if (nameRef.current) {
        nameRef.current.style.opacity = hit ? '1' : '0';
        if (hit) {
          nameRef.current.textContent = `${hit.title} — Click to Play`;
          nameRef.current.style.transform = `translate(${e.clientX + 14}px,${e.clientY + 16}px)`;
        }
      }
    };
    stage.addEventListener('pointermove', handlePointerMove);

    const handleClick = (e: MouseEvent) => {
      if (p > 0.86) {
        const nx = e.clientX / W - 0.5;
        const ny = 0.5 - e.clientY / H;
        for (const c of cards) {
          const g = c.rect;
          if (!g) continue;
          const x = nx * g.vw;
          const y = ny * g.vh;
          if (Math.abs(x - g.x) < g.w / 2 && Math.abs(y - g.y) < g.h / 2) {
            setActiveModalVideo([c.title, R2 + WORK[c.i][1], c.category, c.views]);
          }
        }
      }
    };
    stage.addEventListener('click', handleClick);

    // Loop
    let animId = 0;
    function loop() {
      p += (target - p) * 0.09;
      if (Math.abs(target - p) < 0.00005) p = target;
      for (const c of cards) {
        if (c.mesh.visible && c.v.paused) {
          c.v.play().catch(() => {});
        } else if (!c.mesh.visible && !c.v.paused) {
          c.v.pause();
        }
      }
      render();
      animId = requestAnimationFrame(loop);
    }
    loop();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', readScroll);
      stage.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('click', handleClick);
      renderer.dispose();
      cards.forEach(c => {
        c.v.pause();
        c.geo.dispose();
        c.mat.dispose();
        scene.remove(c.mesh);
      });
    };
  }, []);

  return (
    <div id="track" ref={trackRef} className="relative h-[950vh] bg-[#0a0a0b] text-[#f4f1ea] font-['Inter_Tight',system-ui,sans-serif] selection:bg-[#f4f1ea] selection:text-[#0a0a0b]">
      <main className="stage sticky top-0 h-screen h-[100svh] overflow-hidden bg-[#0a0a0b]" ref={stageRef}>
        <h1 aria-label="darkoeditz - Swarup Video Portfolio" className="sr-only">
          darkoeditz // Swarup - Cinematic Video Editor Portfolio
        </h1>
        <div className="hl absolute left-0 right-0 font-normal text-[clamp(36px,6vw,120px)] leading-none tracking-[-0.055em] whitespace-nowrap text-center will-change-transform top-[calc(50%-0.98em)] text-[#f4f1ea]" id="l1" ref={l1Ref} aria-hidden="true">
          <span className="inline-block mr-[15vw]">DARK<span className="text-[#a1a1aa]">OEDITZ</span></span>
        </div>
        <div className="hl absolute left-0 right-0 font-normal text-[clamp(36px,6vw,120px)] leading-none tracking-[-0.055em] whitespace-nowrap text-center will-change-transform top-[calc(50%+0.03em)] text-[#f4f1ea]" id="l2" ref={l2Ref} aria-hidden="true">
          <span className="inline-block ml-[15vw]">SWARUP PORTFOLIO</span>
        </div>

        <div id="cap" ref={capRef} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[18em] text-center text-[clamp(9px,.74vw,13px)] font-medium leading-[1.3] tracking-[0.03em] uppercase text-[#a1a1aa]">
          Elite Cinematic Edits, AMVs & VFX Portfolios by Swarup. Scroll to explore work in motion.
        </div>

        <div id="glow" ref={glowRef} className="absolute left-0 right-0 top-0 h-[42%] bg-gradient-to-b from-[rgba(244,241,234,0.1)] to-transparent pointer-events-none"></div>
        <div id="cross" ref={crossRef} className="absolute left-8 right-8 top-[37.5%] h-[1px] bg-[rgba(244,241,234,0.14)] pointer-events-none">
          <i className="absolute left-1/2 -top-[0.62em] -ml-[0.3em] font-['IBM_Plex_Mono',monospace] font-normal text-[13px] text-[#8d8b86] bg-[#0a0a0b] px-[0.3em] leading-[1.2]">+</i>
        </div>
        <div id="rule" ref={ruleRef} className="absolute left-[3.5vw] right-[3.5vw] top-1/2 h-[1px] bg-[rgba(244,241,234,0.14)] origin-left scale-x-0 pointer-events-none"></div>

        <canvas id="gl" ref={canvasRef} className="absolute inset-0 w-full h-full block cursor-pointer"></canvas>

        <div id="hint" ref={hintRef} className="absolute left-1/2 top-[33px] -translate-x-1/2 font-['IBM_Plex_Mono',monospace] font-normal text-[11.5px] tracking-[0.06em] text-[#f4f1ea] pb-[6px] border-b border-[rgba(244,241,234,0.14)] pointer-events-none">
          SCROLL TO UNLOCK VIDEO GRID &nbsp;↓
        </div>

        <header className="top absolute left-8 right-8 top-[26px] flex items-center justify-between pointer-events-none z-20">
          <div className="logo flex items-center gap-[9px] text-[19px] font-semibold tracking-[0.09em] pointer-events-auto cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <svg viewBox="0 0 22 18" className="w-[22px] h-[18px] fill-[#f4f1ea]">
              <path d="M11 0l11 18h-6.200L11 9.600 6.200 18H0z" />
            </svg>
            DARKOEDITZ <span className="text-xs font-normal text-[#8d8b86]">/ SWARUP</span>
          </div>
          <div id="pager" ref={pagerRef} className="hidden md:flex ml-[28px] pointer-events-auto">
            <span className="grid place-items-center w-[44px] h-[50px] border border-[rgba(244,241,234,0.14)] border-t-0 font-['IBM_Plex_Mono',monospace] text-[11px] text-[#8d8b86]">←</span>
            <span className="grid place-items-center w-[44px] h-[50px] border border-[rgba(244,241,234,0.14)] border-t-0 -ml-[1px] font-['IBM_Plex_Mono',monospace] text-[11px] text-[#8d8b86]">→</span>
          </div>
          <nav className="acts ml-auto flex items-center gap-[7px] pointer-events-auto">
            <a href="#gallery" onClick={(e) => { e.preventDefault(); setActiveModalVideo([WORK[0][0], R2 + WORK[0][1], WORK[0][2], WORK[0][3]]); }} className="flex items-center gap-[9px] h-[32px] px-[15px] border border-[rgba(244,241,234,0.55)] rounded-full text-[#f4f1ea] no-underline text-[12px] font-medium tracking-[0.06em] transition-colors hover:bg-[#f4f1ea] hover:text-[#0a0a0b]">
              <i className="w-[6px] h-[6px] rounded-full bg-current"></i>WATCH SHOWREEL
            </a>
            <a href="#contact" onClick={(e) => { e.preventDefault(); alert("Bookings & Collabs: contact@darkoeditz.com | Instagram @darkoeditz"); }} className="flex items-center gap-[9px] h-[32px] px-[15px] border border-[rgba(244,241,234,0.55)] rounded-full text-[#f4f1ea] no-underline text-[12px] font-medium tracking-[0.06em] transition-colors hover:bg-[#f4f1ea] hover:text-[#0a0a0b]">
              BOOKINGS<b className="block w-[13px] h-[7px] border-t border-b border-current"></b>
            </a>
          </nav>
        </header>

        <footer className="bot absolute left-8 right-8 bottom-[26px] grid grid-cols-[1fr_auto_1fr] items-end text-[12.5px] leading-[1.35] pointer-events-none z-20">
          <p className="text-[#f4f1ea] max-w-[21em]">Cinematic edits, AMVs, gaming montages and motion design crafted by Swarup (@darkoeditz).</p>
          <div className="mid hidden lg:block font-['IBM_Plex_Mono',monospace] text-[11.5px] tracking-[0.06em] text-center">
            AMV<s className="no-underline text-[#8d8b86] mx-[0.9em]">/</s>
            VFX<s className="no-underline text-[#8d8b86] mx-[0.9em]">/</s>
            GAMING<s className="no-underline text-[#8d8b86] mx-[0.9em]">/</s>
            MOTION
          </div>
          <div className="r justify-self-end flex gap-[12px] items-center font-['IBM_Plex_Mono',monospace] text-[11.5px] tracking-[0.06em] pointer-events-auto cursor-pointer hover:opacity-75 transition-opacity" onClick={() => window.scrollTo({ top: document.body.scrollHeight * 0.75, behavior: 'smooth' })}>
            EXPLORE GRID
            <span className="w-[22px] h-[1px] bg-[#f4f1ea] inline-block"></span>
          </div>
        </footer>

        <div id="name" ref={nameRef} className="absolute left-0 top-0 px-[11px] py-[6px] bg-[#f4f1ea] text-[#0a0a0b] rounded-full text-[11.5px] font-semibold tracking-[0.04em] pointer-events-none opacity-0 transition-opacity duration-150 whitespace-nowrap z-30 shadow-xl"></div>
      </main>

      {/* Video Preview Modal */}
      {activeModalVideo && (
        <div className="fixed inset-0 z-50 bg-black/9oid flex items-center justify-center p-4 md:p-8 backdrop-blur-md" style={{ background: 'rgba(5,5,6,0.92)' }}>
          <div className="relative w-full max-w-5xl bg-[#121214] border border-[rgba(244,241,234,0.15)] rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(244,241,234,0.1)]">
              <div>
                <span className="text-xs font-['IBM_Plex_Mono',monospace] text-[#8d8b86] uppercase tracking-wider">{activeModalVideo[2]}</span>
                <h3 className="text-lg font-semibold text-[#f4f1ea]">{activeModalVideo[0]}</h3>
              </div>
              <button onClick={() => setActiveModalVideo(null)} className="px-4 py-2 text-xs font-['IBM_Plex_Mono',monospace] bg-[rgba(244,241,234,0.1)] hover:bg-[#f4f1ea] hover:text-[#0a0a0b] text-[#f4f1ea] rounded-lg transition-colors">
                CLOSE [ ESC ]
              </button>
            </div>

            {/* Modal Video Player */}
            <div className="relative aspect-video bg-black flex items-center justify-center group">
              <video
                ref={modalVideoRef}
                src={activeModalVideo[1]}
                className="w-full h-full object-contain"
                autoPlay
                loop
                playsInline
                muted={!isPlayingModalAudio}
              />
              <div className="absolute bottom-4 right-4 flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
                <button onClick={() => setIsPlayingModalAudio(!isPlayingModalAudio)} className="text-xs font-['IBM_Plex_Mono',monospace] text-white flex items-center gap-2">
                  {isPlayingModalAudio ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  {isPlayingModalAudio ? 'MUTE AUDIO' : 'UNMUTE AUDIO'}
                </button>
              </div>
            </div>

            {/* Modal Footer info */}
            <div className="px-6 py-4 bg-[#18181b] flex items-center justify-between text-xs font-['IBM_Plex_Mono',monospace] text-[#8d8b86]">
              <span>EDITOR: SWARUP (@DARKOEDITZ)</span>
              <span>ENGAGEMENT: {activeModalVideo[3]}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
