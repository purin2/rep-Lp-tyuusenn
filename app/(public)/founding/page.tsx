import { HeroSection } from "./_components/hero-section";
import { ProblemsSection } from "./_components/problems-section";
import { SolutionSection } from "./_components/solution-section";
import { ProcessSection } from "./_components/process-section";
import { ApplicationForm } from "./_components/application-form";
import { FAQSection } from "./_components/faq-section";
import { FooterSection } from "./_components/footer-section";

export default function FoundingMembersPage() {
  return (
    <main>
      <HeroSection />
      <ProblemsSection />
      <SolutionSection />
      <ProcessSection />
      <ApplicationForm />
      <FAQSection />
      <FooterSection />
    </main>
  );
}
