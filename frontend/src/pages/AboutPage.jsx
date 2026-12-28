import { motion } from "framer-motion";
import { Check, Download } from "lucide-react";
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

export default function AboutPage() {
  usePageSeo("about");
  const { getPage, resolveImg, resolveAssetUrl } = useSiteData();
  const s = getPage("about").sections || {};
  const hero = s.hero || {};
  const whoWeAre = s.whoWeAre || {};
  const whatWeDo = s.whatWeDo || {};
  const expertise = Array.isArray(s.expertise) ? s.expertise : [];
  const manufacturing = s.manufacturing || {};
  const certifications = s.certifications || {};
  const approach = Array.isArray(s.approach) ? s.approach : [];
  const profilePdfUrl = resolveAssetUrl(s.companyProfilePdf || "");

  return (
    <PageShell testid="about-page">
      <PageHero
        kicker={hero.kicker || "About"}
        title={renderLines(hero.title || "Six decades of\ngranulation engineering.")}
        intro={hero.intro}
        testid="about-hero"
      />

      {profilePdfUrl && (
        <section className="bg-white border-b border-black/10">
          <div className="mx-auto max-w-[1600px] px-6 md:px-12 py-6 flex items-center justify-between flex-wrap gap-4">
            <span className="font-mono uppercase text-xs tracking-[0.25em] text-ink/60">Company Profile Document</span>
            <a
              href={profilePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="about-profile-pdf"
              className="inline-flex items-center gap-2 bg-ink text-white px-5 py-3 font-mono uppercase text-xs tracking-[0.15em] hover:bg-prochem-red transition-colors"
            >
              <Download size={14} /> Download Company Profile (PDF)
            </a>
          </div>
        </section>
      )}

      <Section index={1} kicker="Who We Are" title={whoWeAre.title || "A single-stop solution provider."} testid="section-who-we-are"
        note={whoWeAre.note}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(whoWeAre.stats || []).map((st, i) => (
            <motion.div key={`${st.l}-${i}`} custom={i} variants={reveal} initial="hidden" whileInView="show" viewport={{ once: true }} className="border-t border-black/15 pt-4">
              <p className="font-display font-bold uppercase text-5xl md:text-6xl text-ink leading-none">{st.k}</p>
              <p className="mt-3 font-mono uppercase text-[0.65rem] tracking-[0.25em] text-ink/50">{st.l}</p>
            </motion.div>
          ))}
        </div>
      </Section>

      <Section index={2} kicker="What We Do" title={whatWeDo.title || "Solid formulation, end to end."} testid="section-what-we-do"
        note={whatWeDo.note}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16">
          {(whatWeDo.items || []).map((li, i) => (
            <div key={`${li}-${i}`} className="flex items-start gap-3 py-4 border-b border-black/10">
              <span className="font-mono text-xs text-prochem-red pt-1">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-ink/80 text-lg">{li}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section alt index={3} kicker="Our Expertise" title="Where our engineering runs deep." testid="section-expertise">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {expertise.map((c, i) => (
            <div key={`${c.title}-${i}`} className="bg-white border border-black/10 p-6">
              <h3 className="font-display uppercase tracking-tight text-2xl text-ink">{c.title}</h3>
              <p className="mt-3 text-ink/70">{c.body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section index={4} kicker="Manufacturing & Engineering" title={manufacturing.title || "Built in India, to global standard."} testid="section-manufacturing"
        note={manufacturing.note}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <img src={resolveImg(manufacturing.image || "about")} alt="Manufacturing facility" className="w-full aspect-[16/9] object-cover border border-black/10" />
          <ul className="space-y-4">
            {(manufacturing.items || []).map((li, i) => (
              <li key={`${li}-${i}`} className="flex items-start gap-3 border-b border-black/10 pb-3">
                <Check size={18} className="text-prochem-red mt-1 shrink-0" />
                <span className="text-ink/80 text-lg">{li}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section dark index={5} kicker="Quality & Certifications" title={certifications.title || "Regulatory-ready by default."} testid="section-certifications">
        <div className="flex flex-wrap gap-3">
          {(certifications.items || []).map((c, i) => (
            <span key={`${c}-${i}`} className="font-mono uppercase text-xs tracking-[0.2em] border border-white/25 px-4 py-2.5 text-white/85">{c}</span>
          ))}
        </div>
        {certifications.note && (
          <p className="mt-8 max-w-2xl text-white/60 text-lg">{certifications.note}</p>
        )}
      </Section>

      <Section index={7} kicker="Our Approach" title="How we work." testid="section-approach">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {approach.map((st, i) => (
            <motion.div key={`${st.n || i}-${st.title}`} custom={i} variants={reveal} initial="hidden" whileInView="show" viewport={{ once: true }} className="bg-white border border-black/10 p-5">
              <span className="font-mono text-xs text-prochem-red">{st.n || String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 font-display uppercase tracking-tight text-xl text-ink">{st.title}</h3>
              <p className="mt-2 text-ink/70 text-sm">{st.body}</p>
            </motion.div>
          ))}
        </div>
      </Section>

      <EnquiryForm
        testid="about-enquiry"
        index={9}
        kicker="Get in Touch"
        title="Request the company profile."
        description="Company profile deck, quality manual or partnership discussion — tell us what you're after."
        subject="About / Company Profile Enquiry"
        submitLabel="Request Profile"
        fields={[
          { name: "name", label: "Full Name", placeholder: "Your name", required: true },
          { name: "company", label: "Company", placeholder: "Company name" },
          { name: "email", label: "Email", placeholder: "you@company.com", type: "email", required: true },
          { name: "phone", label: "Phone", placeholder: "+91 ..." },
          { name: "interest", label: "Interest", type: "select", options: ["Company Profile", "Partnership Discussion", "Investor / Media", "Career"], colspan: 2 },
          { name: "message", label: "Message", placeholder: "A brief note about your interest.", type: "textarea", colspan: 2 },
        ]}
      />
    </PageShell>
  );
}
