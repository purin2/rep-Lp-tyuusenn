import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ScrollReveal } from "./scroll-reveal";

const faqs = [
  {
    question: "抽選の当選確率はどのくらいですか？",
    answer:
      "応募数によって変動しますが、現在の倍率は12.5倍程度です。毎週金曜に10名を抽選しています。",
  },
  {
    question: "落選した場合はどうなりますか？",
    answer:
      "ウェイトリストに登録され、次回以降の抽選対象になります。また、既存メンバーから推薦されると、抽選なしで参加できます。",
  },
  {
    question: "経営者以外は参加できませんか？",
    answer:
      "はい、現在は経営者（代表取締役、CEO、オーナー等）限定です。参加時に本人認証（本人確認）を実施します。",
  },
  {
    question: "費用はかかりますか？",
    answer:
      "Founding Members期間中は無料です。正式リリース後の料金体系は別途ご案内します。",
  },
  {
    question: "推薦枠とは何ですか？",
    answer:
      "参加後2週間の体験期間を経て、あなたも3名まで推薦できる「推薦枠」を獲得できます。推薦された方は抽選なしで参加できます。",
  },
  {
    question: "どんな人が参加していますか？",
    answer:
      "IT、製造、飲食、コンサルなど、多様な業種の経営者が参加しています。全員が本人認証済みの本物の経営者です。",
  },
];

export function FAQSection() {
  return (
    <section className="relative px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-2xl">
        <ScrollReveal>
          <h2 className="mb-4 text-center text-2xl font-bold tracking-tight sm:text-3xl">
            よくある質問
          </h2>
          <p className="mb-14 text-center text-sm tracking-wide text-[#94A3B8]">
            応募前の疑問にお答えします
          </p>
        </ScrollReveal>

        <ScrollReveal delay={100}>
          <Accordion type="single" collapsible>
            {faqs.map((faq, i) => (
              <AccordionItem
                key={i}
                value={`faq-${i}`}
                className="border-white/[0.06]"
              >
                <AccordionTrigger className="text-left text-[15px] font-medium tracking-tight text-white/80 hover:text-[#CCFF00] hover:no-underline [&>svg]:text-[#CCFF00]/40">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-[13px] leading-relaxed tracking-wide text-[#94A3B8]">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </ScrollReveal>
      </div>
    </section>
  );
}
