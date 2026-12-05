import { HeroSection } from "@/components/sections/hero-section";
import { BenefitsSection } from "@/components/sections/benefits-section";
import { DestinationsSection } from "@/components/sections/destinations-section";
import { LiveDeparturesSection } from "@/components/sections/live-departures-section";
import { PaymentSection } from "@/components/sections/payment-section";
import { FaqSection } from "@/components/sections/faq-section";
import { CtaSection } from "@/components/sections/cta-section";

export default function Home() {
  return (
    <>
      
      <main className="flex-1">
        <HeroSection />
        <BenefitsSection />
        <DestinationsSection />
        <LiveDeparturesSection />
        <PaymentSection />
        <FaqSection />
        <CtaSection />
      </main>
    
    </>
  );
}
