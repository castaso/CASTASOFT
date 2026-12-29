'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import HeroCanvasStage, { HeroStageController } from './HeroCanvasStage';
import AtmosphericOptics from './AtmosphericOptics';

// Matches next.config.mjs: set by the GitHub Pages workflow (e.g. "/CASTASOFT"),
// empty on Cloudflare Pages / root domains. Inlined at build time.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export default function HeroSection() {
  const stageControllerRef = useRef<HeroStageController | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [labEntered, setLabEntered] = useState(false);

  // Choreographed GSAP entrance animation
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '.hero-eyebrow',
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.8 },
        0.15
      )
        .fromTo(
          '.hero-title-line',
          { opacity: 0, y: 26 },
          { opacity: 1, y: 0, duration: 1.0, stagger: 0.1 },
          0.22
        )
        .fromTo(
          '.hero-chrome',
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.85, stagger: 0.08 },
          0.42
        );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const handleEnterLab = useCallback(() => {
    stageControllerRef.current?.triggerLabPulse();
    setLabEntered(true);
    window.setTimeout(() => setLabEntered(false), 1600);
  }, []);

  return (
    <main
      ref={rootRef}
      className="relative h-screen w-screen select-none overflow-hidden bg-[#e3e7ec]"
    >
      {/* Independent Layered 3D Stage (Layer 1: 3D Lab, Layer 2: Typography, Layer 3: GPGPU Liquid-Metal Figure) */}
      <HeroCanvasStage controllerRef={stageControllerRef}>
        {/* LAYER 2: HERO ARCHITECTURAL TYPOGRAPHY (Framed cleanly inside the upper-center lab bay behind the head) */}
        <div className="flex h-full w-full flex-col items-center pt-[12.2vh] sm:pt-[12.5vh]">
          <p className="hero-eyebrow font-sans text-[clamp(13px,1.42vw,23px)] font-normal tracking-[-0.01em] text-[#171b24]">
            Architecting the future
          </p>

          <h1 className="mt-[0.18em] flex flex-col items-center text-center uppercase leading-[0.87]">
            <span className="hero-title-line block font-display text-[clamp(50px,7.85vw,126px)] font-bold tracking-[0.014em] text-[#242982]">
              ENTERPRISE
            </span>
            <span className="hero-title-line mt-[0.055em] block font-display text-[clamp(50px,7.85vw,126px)] font-bold tracking-[0.012em] text-[#f59b1a]">
              INTELLIGENCE
            </span>
          </h1>
        </div>
      </HeroCanvasStage>

      {/* LAYER 4: Corner Blending, Peripheral Optical Blur, Soft Vignette & Upper-Left Diffused Daylight */}
      <AtmosphericOptics />

      {/* LAYER 5: Minimalist Editorial UI Chrome */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-center justify-between px-[3.8vw] pt-[3.9vh]">
        <a
          href={`${basePath}/booklet.html`}
          aria-label="CASTASOFT"
          className="hero-chrome pointer-events-auto text-[#161920] transition-opacity duration-300 hover:opacity-70"
        >
          <img
            src={`${basePath}/assets/wordmark.svg`}
            alt="CASTASOFT"
            width={689.31104}
            height={107.61072}
            className="h-auto w-[clamp(120px,16vw,230px)]"
          />
        </a>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
          className="hero-chrome pointer-events-auto font-serif text-[clamp(17px,1.52vw,24px)] italic tracking-[0.01em] text-[#161920] transition-opacity duration-300 hover:opacity-60"
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>
      </header>

      {/* Bottom Editorial Footer Chrome */}
      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-50 flex items-end justify-between px-[5.4vw] pb-[6.4vh]">
        {/* Bottom-Left Editorial Tagline */}
        <p className="hero-chrome font-serif text-[clamp(17px,1.88vw,30px)] italic leading-[1.22] tracking-[-0.005em] text-[#11141a]">
          Navigate the systems
          <br />
          of tomorrow.
        </p>

        {/* Bottom-Center CTA Overlaid Directly Across Figure Lower Chest */}
        <div className="hero-chrome pointer-events-auto absolute bottom-[6.2vh] left-1/2 -translate-x-1/2">
          <button
            type="button"
            onClick={handleEnterLab}
            className="group relative flex flex-col items-center px-3 py-1 focus:outline-none"
          >
            <span className="font-serif text-[clamp(18px,1.82vw,29px)] italic tracking-[0.01em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:-translate-y-0.5">
              {labEntered ? 'Entering lab…' : 'Enter the lab'}
            </span>
            <span className="mt-[6px] block h-[1px] w-[112%] bg-white/90 transition-all duration-300 group-hover:w-[126%] group-hover:bg-white" />
          </button>
        </div>

        {/* Bottom-Right Scroll Cue + Vertical Hairline Divider */}
        <div className="hero-chrome flex items-center gap-[1.35vw]">
          <span className="font-serif text-[clamp(14px,1.25vw,20px)] italic tracking-[0.01em] text-[#161920]">
            Scroll to enter
          </span>
          <span className="inline-block h-[clamp(30px,4.2vh,46px)] w-[1px] bg-[#161920]/75" />
        </div>
      </footer>

      {/* Minimalist Frosted Glass Overlay Menu (only visible if user clicks Menu) */}
      {menuOpen && (
        <nav
          aria-label="Primary navigation"
          className="absolute right-[3.8vw] top-[10.5vh] z-50 w-64 rounded-sm border border-white/60 bg-white/75 p-6 shadow-[0_20px_50px_rgba(18,24,38,0.12)] backdrop-blur-xl"
        >
          <ul className="space-y-3 font-serif text-lg italic text-[#161920]">
            {['Research Lab', 'Systems Architecture', 'Neural Models', 'Publications', 'Contact'].map(
              (item) => (
                <li key={item}>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      stageControllerRef.current?.triggerLabPulse();
                    }}
                    className="w-full text-left transition-colors duration-200 hover:text-[#242982]"
                  >
                    {item}
                  </button>
                </li>
              )
            )}
          </ul>
        </nav>
      )}
    </main>
  );
}
