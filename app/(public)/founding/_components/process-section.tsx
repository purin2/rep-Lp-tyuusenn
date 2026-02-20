import { ScrollReveal } from "./scroll-reveal";

const steps = [
  {
    number: "01",
    title: "応募する",
    description: "経営者なら誰でも応募可能。簡単なフォームを記入。",
  },
  {
    number: "02",
    title: "抽選を待つ",
    description: "毎週金曜に抽選。当選者にのみ連絡。",
  },
  {
    number: "03",
    title: "参加 & 体験",
    description: "当選したら招待リンクから登録 & アプリをダウンロード。",
  },
  {
    number: "04",
    title: "推薦する",
    description: "体験後、あなたも「推薦枠」を獲得。信頼できる経営者を招待。",
  },
];

export function ProcessSection() {
  return (
    <section className="relative px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-3xl">
        <ScrollReveal>
          <h2 className="mb-4 text-center text-2xl font-bold tracking-tight sm:text-3xl">
            参加までの流れ
          </h2>
          <p className="mb-16 text-center text-sm tracking-wide text-[#94A3B8]">
            4つのステップで、あなたもRepメンバーに
          </p>
        </ScrollReveal>

        {/* Timeline */}
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-6 top-0 h-full w-px bg-gradient-to-b from-[#CCFF00]/20 via-[#CCFF00]/10 to-transparent sm:left-8" />

          <div className="space-y-10">
            {steps.map((step, i) => (
              <ScrollReveal key={i} delay={i * 100}>
                <div className="relative flex items-start gap-6 sm:gap-8">
                  {/* Step number circle */}
                  <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#CCFF00]/30 bg-black sm:h-16 sm:w-16">
                    <span className="font-mono text-sm font-black tracking-tighter text-[#CCFF00] sm:text-base">
                      {step.number}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="pt-1 sm:pt-3">
                    <h3 className="mb-1.5 text-lg font-bold tracking-tight">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-relaxed tracking-wide text-[#94A3B8]">
                      {step.description}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>

        {/* Footnote */}
        <ScrollReveal delay={400}>
          <div className="mt-14 rounded-2xl border border-white/[0.06] bg-[#1A1A1A] px-6 py-5 text-center">
            <p className="text-[13px] leading-relaxed tracking-wide text-[#94A3B8]">
              抽選に外れても、ウェイトリストに登録されます。
              <br className="hidden sm:block" />
              また、既存メンバーから推薦されると、
              <span className="text-[#CCFF00]/80">抽選なしで参加</span>
              できます。
            </p>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
