import type { Metadata } from "next";
import { Noto_Sans_JP } from "next/font/google";

const notoSansJP = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  variable: "--font-noto-sans-jp",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rep Founding Members | 経営者だけの、本物のネットワーク",
  description:
    "本人認証 × 完全招待制。毎週10名限定で抽選中。選ばれし経営者だけが参加できる招待制ビジネスネットワーク。",
  openGraph: {
    title: "Rep Founding Members | 経営者だけの、本物のネットワーク",
    description:
      "本人認証 × 完全招待制。毎週10名限定で抽選中。選ばれし経営者だけが参加できる招待制ビジネスネットワーク。",
    type: "website",
  },
};

export default function FoundingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`dark ${notoSansJP.variable} min-h-screen bg-black text-white`}
      style={{ fontFamily: "var(--font-noto-sans-jp), sans-serif" }}
    >
      {children}
    </div>
  );
}
