"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { submitApplication } from "../_actions/submit-application";
import { ScrollReveal } from "./scroll-reveal";

const industries = [
  "IT/スタートアップ",
  "コンサル/士業",
  "製造/メーカー",
  "飲食/小売/サービス",
  "不動産/建設",
  "医療/福祉",
  "人材/教育",
  "金融/保険",
  "メディア/クリエイティブ",
  "農業/一次産業",
  "その他",
];

const employeeCounts = [
  "1-10人",
  "11-50人",
  "51-100人",
  "101-500人",
  "500人以上",
];

const formSchema = z.object({
  name: z.string().min(1, "氏名を入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください"),
  company: z.string().min(1, "会社名を入力してください"),
  position: z.string().min(1, "役職を入力してください"),
  industry: z.string().min(1, "業種を選択してください"),
  employeeCount: z.string().min(1, "従業員数を選択してください"),
  reason: z.string().max(100, "100字以内で入力してください"),
  referrer: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

const underlineInput =
  "w-full bg-transparent border-0 border-b border-white/10 rounded-none px-0 pb-3 pt-1 text-base text-white placeholder:text-white/15 outline-none transition-colors duration-200 focus:border-[#CCFF00] md:text-sm";

const selectStyle =
  "w-full appearance-none bg-transparent border-0 border-b border-white/10 rounded-none px-0 pb-3 pt-1 text-base text-white outline-none transition-colors duration-200 focus:border-[#CCFF00] md:text-sm cursor-pointer";

function AnimatedMicroCopy() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <p
      className={`text-sm tracking-wide text-[#94A3B8] transition-all duration-1000 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
      }`}
    >
      毎週金曜抽選。当選者にのみご連絡します。
    </p>
  );
}

export function ApplicationForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      company: "",
      position: "",
      industry: "",
      employeeCount: "",
      reason: "",
      referrer: "",
    },
  });

  const onSubmit = async (data: FormValues) => {
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await submitApplication(data);
      if (result.success) {
        setIsSubmitted(true);
      } else {
        setError(result.message);
      }
    } catch {
      setError("送信に失敗しました。時間をおいて再度お試しください。");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <section id="apply" className="relative px-6 py-24 sm:py-32">
        <div className="mx-auto max-w-lg text-center">
          <div className="mb-8 flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#CCFF00]/20 bg-[#CCFF00]/[0.06]">
              <CheckCircle2 className="h-7 w-7 text-[#CCFF00]" />
            </div>
          </div>
          <h2 className="mb-4 text-2xl font-bold tracking-tight">
            応募を受け付けました
          </h2>
          <p className="text-sm leading-relaxed tracking-wide text-[#94A3B8]">
            毎週金曜に抽選を実施しています。
            <br />
            当選された方にのみ、ご登録のメールアドレスへご連絡いたします。
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="apply" className="relative px-6 py-24 sm:py-32">
      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#CCFF00] opacity-[0.02] blur-[150px]" />

      <div className="relative z-10 mx-auto max-w-lg">
        <ScrollReveal>
          <div className="mb-12 text-center">
            <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">
              抽選に応募する
            </h2>
            <AnimatedMicroCopy />
          </div>
        </ScrollReveal>

        <ScrollReveal delay={100}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-7">
            {/* Name */}
            <div>
              <label className="mb-1 block text-xs font-medium tracking-wider text-white/30">
                氏名 <span className="text-[#CCFF00]/50">*</span>
              </label>
              <input
                {...register("name")}
                placeholder="山田 太郎"
                className={underlineInput}
              />
              {errors.name && (
                <p className="mt-1.5 text-xs text-red-400">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="mb-1 block text-xs font-medium tracking-wider text-white/30">
                メールアドレス <span className="text-[#CCFF00]/50">*</span>
              </label>
              <input
                {...register("email")}
                type="email"
                placeholder="taro@example.com"
                className={underlineInput}
              />
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-400">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Company + Position */}
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium tracking-wider text-white/30">
                  会社名 <span className="text-[#CCFF00]/50">*</span>
                </label>
                <input
                  {...register("company")}
                  placeholder="株式会社○○"
                  className={underlineInput}
                />
                {errors.company && (
                  <p className="mt-1.5 text-xs text-red-400">
                    {errors.company.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium tracking-wider text-white/30">
                  役職 <span className="text-[#CCFF00]/50">*</span>
                </label>
                <input
                  {...register("position")}
                  placeholder="代表取締役"
                  className={underlineInput}
                />
                {errors.position && (
                  <p className="mt-1.5 text-xs text-red-400">
                    {errors.position.message}
                  </p>
                )}
              </div>
            </div>

            {/* Industry + Employee Count */}
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium tracking-wider text-white/30">
                  業種 <span className="text-[#CCFF00]/50">*</span>
                </label>
                <select {...register("industry")} className={selectStyle}>
                  <option value="" className="bg-black text-white/30">
                    選択してください
                  </option>
                  {industries.map((industry) => (
                    <option
                      key={industry}
                      value={industry}
                      className="bg-black text-white"
                    >
                      {industry}
                    </option>
                  ))}
                </select>
                {errors.industry && (
                  <p className="mt-1.5 text-xs text-red-400">
                    {errors.industry.message}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium tracking-wider text-white/30">
                  従業員数 <span className="text-[#CCFF00]/50">*</span>
                </label>
                <select
                  {...register("employeeCount")}
                  className={selectStyle}
                >
                  <option value="" className="bg-black text-white/30">
                    選択してください
                  </option>
                  {employeeCounts.map((count) => (
                    <option
                      key={count}
                      value={count}
                      className="bg-black text-white"
                    >
                      {count}
                    </option>
                  ))}
                </select>
                {errors.employeeCount && (
                  <p className="mt-1.5 text-xs text-red-400">
                    {errors.employeeCount.message}
                  </p>
                )}
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="mb-1 block text-xs font-medium tracking-wider text-white/30">
                Repに期待すること
                <span className="ml-2 text-[10px] text-white/15">
                  任意・100字以内
                </span>
              </label>
              <textarea
                {...register("reason")}
                placeholder="例: 同業種の経営者との情報交換"
                maxLength={100}
                className={`${underlineInput} min-h-[60px] resize-none`}
              />
              {errors.reason && (
                <p className="mt-1.5 text-xs text-red-400">
                  {errors.reason.message}
                </p>
              )}
            </div>

            {/* Referrer */}
            <div>
              <label className="mb-1 block text-xs font-medium tracking-wider text-white/30">
                紹介者
                <span className="ml-2 text-[10px] text-white/15">任意</span>
              </label>
              <input
                {...register("referrer")}
                placeholder="どなたかの紹介で知りましたか？"
                className={underlineInput}
              />
            </div>

            {/* Error */}
            {error && <p className="text-sm text-red-400">{error}</p>}

            {/* Submit */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#CCFF00] py-4 text-base font-bold tracking-wide text-black transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_0_50px_rgba(204,255,0,0.2)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {isSubmitting ? "送信中..." : "応募する"}
              </button>
            </div>

            {/* Privacy */}
            <p className="text-center text-[11px] tracking-wide text-white/15">
              応募することで、
              <a
                href="#"
                className="underline transition-colors hover:text-white/30"
              >
                プライバシーポリシー
              </a>
              に同意したものとみなされます。
            </p>
          </form>
        </ScrollReveal>
      </div>
    </section>
  );
}
