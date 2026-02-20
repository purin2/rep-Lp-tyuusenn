import Image from "next/image";

export function FooterSection() {
  return (
    <footer className="border-t border-white/[0.04] px-6 py-14">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col items-center gap-7">
          {/* Logo */}
          <Image
            src="/rep-logo.png"
            alt="Rep"
            width={80}
            height={20}
            className="h-5 w-auto opacity-30"
          />

          {/* Links */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs tracking-wide text-white/20">
            <a
              href="#"
              className="transition-colors duration-200 hover:text-white/40"
            >
              運営会社
            </a>
            <a
              href="#"
              className="transition-colors duration-200 hover:text-white/40"
            >
              プライバシーポリシー
            </a>
            <a
              href="#"
              className="transition-colors duration-200 hover:text-white/40"
            >
              利用規約
            </a>
            <a
              href="#"
              className="transition-colors duration-200 hover:text-white/40"
            >
              お問い合わせ
            </a>
          </div>

          {/* Copyright */}
          <p className="text-[11px] text-white/10">&copy; 2026 Rep</p>
        </div>
      </div>
    </footer>
  );
}
