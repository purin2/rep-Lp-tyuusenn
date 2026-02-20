"use client";

import Image from "next/image";
import { ChevronDown } from "lucide-react";

export function HeroSection() {
  const scrollToForm = () => {
    document.getElementById("apply")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative min-h-screen overflow-hidden px-6 pb-12 pt-20 sm:pt-24">
      {/* Background neon glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute right-[-10%] top-[10%] h-[500px] w-[500px] rounded-full bg-[#CCFF00] opacity-[0.06] blur-[150px] sm:right-[5%]" />
        <div className="absolute bottom-[20%] left-[-5%] h-[300px] w-[300px] rounded-full bg-[#CCFF00] opacity-[0.03] blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center gap-12 lg:flex-row lg:items-center lg:gap-16">
        {/* Left: Text content */}
        <div className="flex flex-1 flex-col items-center text-center lg:items-start lg:text-left">
          {/* Logo */}
          <div className="mb-10">
            <Image
              src="/rep-logo.png"
              alt="Rep"
              width={120}
              height={32}
              className="h-8 w-auto"
              priority
            />
          </div>

          {/* Heading */}
          <h1 className="mb-6 text-4xl font-black leading-[1.2] tracking-tight sm:text-5xl md:text-6xl">
            経営者だけの、
            <br />
            <span className="text-[#CCFF00]">本物</span>の
            <br />
            ネットワーク
          </h1>

          {/* Sub copy */}
          <p className="mb-10 max-w-md text-base leading-relaxed tracking-wide text-[#94A3B8]">
            本人認証 × 完全招待制。
            <br className="sm:hidden" />
            毎週10名限定で抽選中。
          </p>

          {/* Odds counter */}
          <div className="mb-10">
            <p className="mb-2 text-xs font-medium tracking-widest text-[#94A3B8] uppercase">
              現在の応募倍率
            </p>
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-7xl font-black leading-none tracking-tighter text-[#CCFF00] sm:text-8xl">
                12.5
              </span>
              <span className="text-2xl font-bold text-[#CCFF00] sm:text-3xl">
                倍
              </span>
            </div>
          </div>

          {/* CTA */}
          <button
            onClick={scrollToForm}
            className="rounded-full bg-[#CCFF00] px-10 py-4 text-base font-bold tracking-wide text-black transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_50px_rgba(204,255,0,0.25)]"
          >
            抽選に応募する
          </button>

          <p className="mt-4 text-xs tracking-wide text-white/20">
            Founding Members 限定・無料
          </p>
        </div>

        {/* Right: Phone mockup */}
        <div className="relative flex flex-1 items-center justify-center lg:justify-end">
          {/* Neon glow behind phones */}
          <div className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#CCFF00] opacity-[0.08] blur-[120px]" />

          {/* Phone image */}
          <div className="-rotate-3 transition-transform duration-700 hover:rotate-0">
            <Image
              src="/founding-mockup.png"
              alt="Rep アプリ画面"
              width={520}
              height={600}
              className="drop-shadow-[0_20px_60px_rgba(0,0,0,0.8)]"
              priority
            />
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
        <ChevronDown className="h-5 w-5 animate-bounce text-white/15" />
      </div>
    </section>
  );
}
