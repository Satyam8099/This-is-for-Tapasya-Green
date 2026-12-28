import { motion } from "framer-motion";
import { Wrench, Cog, Zap, ShieldCheck, Truck, Timer, ArrowUpRight, Download } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { PageHero, Section, reveal } from "@/components/site/PageParts";
import EnquiryForm from "@/components/site/EnquiryForm";
import { useSiteData, usePageSeo } from "@/contexts/SiteDataContext";

const SPARE_ICONS = [Cog, Wrench, ShieldCheck];
const SERVICE_ICONS = [Timer, Zap, Truck];

const renderLines = (text) =>
  String(text || "")
    .split("\n")
    .map((line, i, arr) => (
      <span key={i}>
        {line}
        {i < arr.length - 1 && <br />}
      </span>
    ));

export default function SparesPage() {
  usePageSeo("spares");
  const { getPage, contact, resolveAssetUrl } = useSiteData();
  const s = getPage("spares").sections || {};
  const hero = s.hero || {};
  const spareTypes = Array.isArray(s.spareTypes) ? s.spareTypes : [];
  const oemItems = Array.isArray(s.oemItems) ? s.oemItems : [];
  const wearItems = Array.isArray(s.wearItems) ? s.wearItems : [];
  const serviceTypes = Array.isArray(s.serviceTypes) ? s.serviceTypes : [];
  const upgradeItems = Array.isArray(s.upgradeItems) ? s.upgradeItems : [];
  const brochureUrl = resolveAssetUrl(s.brochurePdf || "");

  const enquiryHref = (subject) => `mailto:${contact.email}?subject=${encodeURIComponent(subject)}`;

  return (
    <PageShell testid="spares-page">
      <PageHero
        kicker={hero.kicker || "Spares & Service"}
        title={renderLines(hero.title || "Keep every machine\nrunning.")}
        intro={hero.intro}
        testid="spares-hero"
      />

      {brochureUrl && (
        <section className="bg-white border-b border-black/10">
          <div className="mx-auto max-w-[1600px] px-6 md:px-12 py-6 flex items-center justify-between flex-wrap gap-4">
            <span className="font-mono uppercase text-xs tracking-[0.25em] text-ink/60">Spares & AMC Catalogue</span>
            <a
              href={brochureUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="spares-brochure-pdf"
              className="inline-flex items-center gap-2 bg-ink text-white px-5 py-3 font-mono uppercase text-xs tracking-[0.15em] hover:bg-prochem-red transition-colors"
            >
              <Download size={14} /> Download Brochure (PDF)
            </a>
          </div>
        </section>
      )}

      <Section index={1} kicker="Spare Parts" title="Available for every machine we've built." testid="section-spare-parts"
        note="Send us the machine tag or GA number and we'll return an availability & delivery quote within one business day.">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {spareTypes.map((sp, i) => {
            const Icon = SPARE_ICONS[i % SPARE_ICONS.length];
            return (
              <motion.div key={`${sp.title}-${i}`} custom={i} variants={reveal} initial="hidden" whileInView="show" viewport={{ once: true }} className="bg-white border border-black/10 p-6">
                <Icon size={24} className="text-prochem-red" />
                <h3 className="mt-5 font-display uppercase tracking-tight text-2xl text-ink">{sp.title}</h3>
                <p className="mt-3 text-ink/70">{sp.body}</p>
              </motion.div>
            );
          })}
        </div>
      </Section>

      <Section alt index={2} kicker="OEM Parts" title="Genuine parts, unchanged specs." testid="section-oem"
        note="Every OEM part is manufactured against the original drawing with material traceability and inspection report.">
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-16">
          {oemItems.map((li, i) => (
            <li key={`${li}-${i}`} className="flex items-start gap-3 border-b border-black/10 py-4">
              <span className="font-mono text-xs text-prochem-red pt-1">•</span>
              <span className="text-ink/80 text-lg">{li}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section index={3} kicker="Wear & Replacement Parts" title="Fast movers, always stocked." testid="section-wear">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {wearItems.map((w, i) => (
            <span key={`${w}-${i}`} className="border border-black/15 bg-white px-4 py-3 font-mono uppercase text-xs tracking-[0.15em] text-ink/70">
              {w}
            </span>
          ))}
        </div>
      </Section>

      <Section dark index={4} kicker="Service" title="Preventive & responsive." testid="section-service">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {serviceTypes.map((sv, i) => {
            const Icon = SERVICE_ICONS[i % SERVICE_ICONS.length];
            return (
              <motion.div key={`${sv.title}-${i}`} custom={i} variants={reveal} initial="hidden" whileInView="show" viewport={{ once: true }} className="border border-white/15 p-6">
                <Icon size={24} className="text-prochem-red" />
                <h3 className="mt-5 font-display uppercase tracking-tight text-2xl text-white">{sv.title}</h3>
                <p className="mt-3 text-white/70">{sv.body}</p>
              </motion.div>
            );
          })}
        </div>
      </Section>

      <Section index={5} kicker="Machine Upgrades" title="Modernise, don't replace." testid="section-upgrades"
        note="Extend the life of your installed base with targeted upgrades.">
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-16">
          {upgradeItems.map((li, i) => (
            <li key={`${li}-${i}`} className="flex items-start gap-3 border-b border-black/10 py-4">
              <span className="font-mono text-xs text-prochem-red pt-1">→</span>
              <span className="text-ink/80 text-lg">{li}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section alt index={6} kicker="Spare Parts Enquiry" title="Send us a quick note." testid="section-spares-enquiry"
        note="Include machine tag, GA number and required part / quantity. We usually respond with availability & delivery within one business day.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl">
          <a
            data-testid="spares-email-cta"
            href={enquiryHref("Spare Parts Enquiry")}
            className="group flex items-center justify-between gap-4 bg-ink text-white pl-6 pr-5 py-5 hover:bg-prochem-red transition-colors"
          >
            <span className="font-mono uppercase text-xs tracking-[0.2em]">Email spare parts team</span>
            <ArrowUpRight size={18} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
          <a
            data-testid="service-email-cta"
            href={enquiryHref("Service / AMC Enquiry")}
            className="group flex items-center justify-between gap-4 border border-ink text-ink pl-6 pr-5 py-5 hover:bg-ink hover:text-white transition-colors"
          >
            <span className="font-mono uppercase text-xs tracking-[0.2em]">Email service team</span>
            <ArrowUpRight size={18} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>
      </Section>

      <EnquiryForm
        testid="spares-enquiry"
        index={7}
        kicker="Parts Enquiry Form"
        title="Get availability & delivery."
        description="Send us the machine tag / GA number and the required part — we'll respond with stock, price and delivery within one business day."
        subject="Spare Parts Enquiry"
        submitLabel="Send Parts Enquiry"
        fields={[
          { name: "name", label: "Full Name", placeholder: "Your name", required: true },
          { name: "company", label: "Company", placeholder: "Site / plant name", required: true },
          { name: "email", label: "Email", placeholder: "you@company.com", type: "email", required: true },
          { name: "phone", label: "Phone", placeholder: "+91 ..." },
          { name: "machine-model", label: "Machine Model", placeholder: "e.g. HSMG-400", required: true },
          { name: "tag-ga", label: "Machine Tag / GA No.", placeholder: "Nameplate tag or GA number" },
          { name: "part-required", label: "Part Required", placeholder: "e.g. FBD polyester bag filter, 5 nos.", required: true },
          { name: "quantity", label: "Quantity", placeholder: "e.g. 5" },
          { name: "urgency", label: "Urgency", type: "select", options: ["Breakdown (24 hr)", "Urgent (3-5 days)", "Standard (2-3 weeks)", "Planning / stock"] },
          { name: "message", label: "Additional Notes", placeholder: "Any drawing / photo references or alternative parts.", type: "textarea", colspan: 2 },
        ]}
      />
    </PageShell>
  );
}
