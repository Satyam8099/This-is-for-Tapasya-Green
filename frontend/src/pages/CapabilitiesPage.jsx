import { motion } from "framer-motion";
import { Check } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { PageHero, Section, reveal } from "@/components/site/PageParts";
import EnquiryForm from "@/components/site/EnquiryForm";
import { useSiteData, usePageSeo } from "@/contexts/SiteDataContext";

const renderLines = (text) =>
  String(text || "")
    .split("\n")
    .map((line, i, arr) => (
      <span key={i}>
        {line}
        {i < arr.length - 1 && <br />}
      </span>
    ));

export default function CapabilitiesPage() {
  usePageSeo("capabilities");
  const { getPage, resolveImg } = useSiteData();
  const s = getPage("capabilities").sections || {};
  const hero = s.hero || {};
  const blocks = Array.isArray(s.blocks) ? s.blocks : [];

  return (
    <PageShell testid="capabilities-page">
      <PageHero
        kicker={hero.kicker || "Capabilities"}
        title={renderLines(hero.title || "Design, build,\ninstall, support.")}
        intro={hero.intro}
        testid="capabilities-hero"
      />

      {blocks.map((b, i) => (
        <Section
          key={`${b.kicker}-${i}`}
          index={i + 1}
          kicker={b.kicker}
          title={b.title}
          note={b.body}
          alt={i % 2 === 1}
          testid={`section-cap-${String(b.kicker || i).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-10 border-t border-black/10">
                {(b.items || []).map((it, j) => (
                  <li key={`${it}-${j}`} className="flex items-start gap-3 border-b border-black/10 py-4">
                    <Check size={18} className="text-prochem-red mt-1 shrink-0" />
                    <span className="text-ink/80 text-base md:text-lg">{it}</span>
                  </li>
                ))}
              </ul>
            </div>
            <motion.div
              variants={reveal}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true }}
              className="lg:col-span-5 aspect-[4/3] overflow-hidden border border-black/10"
            >
              <img src={resolveImg(b.img)} alt={b.title || ""} className="h-full w-full object-cover grayscale-[25%]" />
            </motion.div>
          </div>
        </Section>
      ))}

      <EnquiryForm
        testid="capabilities-enquiry"
        index={blocks.length + 1}
        kicker="Book Consultation"
        title="Talk to an engineer."
        description="Share your process brief — we'll respond with a scoped proposal or a technical call."
        subject="Capabilities / Technical Consultation"
        submitLabel="Request Consultation"
        fields={[
          { name: "name", label: "Full Name", placeholder: "Your name", required: true },
          { name: "company", label: "Company", placeholder: "Company name", required: true },
          { name: "email", label: "Email", placeholder: "you@company.com", type: "email", required: true },
          { name: "phone", label: "Phone", placeholder: "+91 ..." },
          { name: "application", label: "Application", type: "select", options: ["Pharmaceutical", "Nutraceutical", "Food", "Chemical", "Cosmetics", "Other"] },
          { name: "batch-size", label: "Target Batch Size", placeholder: "e.g. 400 L HSMG" },
          { name: "message", label: "Process Brief", placeholder: "Materials, current process, compliance level, timeline.", type: "textarea", required: true, colspan: 2 },
        ]}
      />
    </PageShell>
  );
}
