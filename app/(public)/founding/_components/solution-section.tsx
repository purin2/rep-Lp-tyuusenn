import { ShieldCheck, Lock, GitBranch } from "lucide-react";
import { ScrollReveal } from "./scroll-reveal";

const features = [
  {
    icon: ShieldCheck,
    title: "本人認証で全員が本物の経営者",
    points: [
      "法人登記情報と本人確認を照合",
      "なりすまし・営業目的の人を排除",
      "安心して繋がれる",
    ],
  },
  {
    icon: Lock,
    title: "完全招待制で質を担保",
    points: [
      "既存メンバーの推薦がないと参加できない",
      "推薦者の信頼が新メンバーの信頼に",
      "コミュニティの質が自然と高まる",
    ],
  },
  {
    icon: GitBranch,
    title: "共通コネクションが見える",
    points: [
      "「○○さんも知り合い」が分かる",
      "信頼できる人からの紹介が自然に生まれる",
      "質の高いビジネスマッチング",
    ],
  },
];

function AppMockupCard({
  className,
  name,
  role,
  text,
}: {
  className?: string;
  name: string;
  role: string;
  text: string;
}) {
  return (
    <div
      className={`w-56 rounded-2xl border border-white/[0.06] bg-[#1A1A1A] p-4 shadow-2xl sm:w-64 ${className}`}
    >
      <div className="mb-3 flex items-center gap-2.5">
        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-white/10 to-white/5" />
        <div>
          <p className="text-xs font-medium text-white/80">{name}</p>
          <p className="text-[10px] text-white/25">{role} · 2時間前</p>
        </div>
      </div>
      <div className="mb-3 h-24 rounded-xl bg-white/[0.03]" />
      <p className="mb-3 text-[11px] leading-relaxed text-white/40 line-clamp-2">
        {text}
      </p>
      <span className="inline-block rounded-full bg-[#CCFF00] px-3 py-1 text-[10px] font-bold text-black">
        詳細を見る &gt;
      </span>
    </div>
  );
}

export function SolutionSection() {
  return (
    <section className="relative overflow-hidden px-6 py-24 sm:py-32">
      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[600px] -translate-x-1/2 rounded-full bg-[#CCFF00] opacity-[0.03] blur-[150px]" />

      <div className="relative z-10 mx-auto max-w-6xl">
        <ScrollReveal>
          <h2 className="mb-4 text-center text-2xl font-bold tracking-tight sm:text-3xl">
            Repは、経営者だけの
            <br className="sm:hidden" />
            ビジネスネットワーク
          </h2>
          <p className="mb-20 text-center text-sm tracking-wide text-[#94A3B8]">
            3つの仕組みで、本物の経営者コミュニティを実現
          </p>
        </ScrollReveal>

        {/* App mockup cards */}
        <ScrollReveal>
          <div className="relative mx-auto mb-20 flex h-64 items-center justify-center sm:h-72">
            <AppMockupCard
              className="absolute -rotate-6 translate-x-[-60%] translate-y-2 opacity-60 sm:translate-x-[-70%]"
              name="鈴木 一郎"
              role="代表取締役"
              text="新規事業のマーケティング戦略についてお手伝いいたします..."
            />
            <AppMockupCard
              className="relative z-10 rotate-1"
              name="田中 太郎"
              role="CEO"
              text="不動産経営者の方で新年会しませんか？気軽にDMください。"
            />
            <AppMockupCard
              className="absolute rotate-6 translate-x-[60%] -translate-y-2 opacity-60 sm:translate-x-[70%]"
              name="山田 花子"
              role="オーナー"
              text="当社の不動産管理SaaSを不動産オーナー向けに展開しています..."
            />
          </div>
        </ScrollReveal>

        {/* Feature cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {features.map((feature, i) => (
            <ScrollReveal key={i} delay={i * 100}>
              <div className="group relative h-full rounded-2xl border border-white/[0.06] bg-white/[0.02] p-7 backdrop-blur-md transition-all duration-300 hover:border-[#CCFF00]/10 hover:bg-white/[0.04]">
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full border border-[#CCFF00]/10 bg-[#CCFF00]/[0.04]">
                  <feature.icon
                    className="h-5 w-5 text-[#CCFF00]/70"
                    strokeWidth={1.5}
                  />
                </div>

                <h3 className="mb-4 text-base font-bold tracking-tight">
                  {feature.title}
                </h3>

                <ul className="space-y-2.5">
                  {feature.points.map((point, j) => (
                    <li
                      key={j}
                      className="flex items-start gap-2 text-[13px] leading-relaxed tracking-wide text-[#94A3B8]"
                    >
                      <span className="mt-1.5 block h-1 w-1 shrink-0 rounded-full bg-[#CCFF00]/30" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
