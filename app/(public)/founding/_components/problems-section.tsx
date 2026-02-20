"use client";

import { ScrollReveal } from "./scroll-reveal";

const problems = [
  {
    title: "営業DMの嵐",
    text: "知らない人からの営業DMが、毎日あなたの受信箱を埋めていく。",
    align: "left" as const,
  },
  {
    title: "名刺交換で終わる交流会",
    text: "名刺は増えても、本当のつながりは何も生まれない。",
    align: "right" as const,
  },
  {
    title: "孤独な意思決定",
    text: "経営の重圧を、本音で分かち合える仲間がいない。",
    align: "left" as const,
  },
  {
    title: "見えない壁",
    text: "異業種の経営者と出会う手段が、そもそも存在しない。",
    align: "right" as const,
  },
];

export function ProblemsSection() {
  return (
    <section className="relative px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-4xl">
        {/* Heading */}
        <ScrollReveal>
          <h2 className="mb-20 text-center text-3xl font-bold tracking-tight sm:mb-24 sm:text-4xl">
            こんな経験、ありませんか？
          </h2>
        </ScrollReveal>

        {/* Problems — pure typography */}
        <div className="space-y-16 sm:space-y-20">
          {problems.map((problem, i) => (
            <ScrollReveal key={i}>
              <div
                className={`${
                  problem.align === "right" ? "text-right" : "text-left"
                }`}
              >
                {/* Neon dot + number */}
                <div
                  className={`mb-4 inline-flex items-center gap-2.5 ${
                    problem.align === "right"
                      ? "flex-row-reverse"
                      : "flex-row"
                  }`}
                >
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[#CCFF00] opacity-40 blur-sm" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#CCFF00]/60" />
                  </span>
                  <span className="font-mono text-[11px] tracking-widest text-[#CCFF00]/30">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>

                {/* Title */}
                <h3 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">
                  {problem.title}
                </h3>

                {/* Description */}
                <p
                  className={`max-w-sm text-sm leading-relaxed tracking-wide text-[#94A3B8] ${
                    problem.align === "right" ? "ml-auto" : "mr-auto"
                  }`}
                >
                  {problem.text}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
