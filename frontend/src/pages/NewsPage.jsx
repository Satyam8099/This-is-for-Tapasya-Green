import { motion } from "framer-motion";
import { Calendar, MapPin, ArrowUpRight, Download } from "lucide-react";
import PageShell from "@/components/site/PageShell";
import { PageHero, Section, reveal } from "@/components/site/PageParts";
import { useSiteData, usePageSeo } from "@/contexts/SiteDataContext";

const fmt = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const dayNum = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "--" : d.toLocaleDateString("en-GB", { day: "2-digit" });
};
const monShort = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { month: "short" }).toUpperCase();
};
const yearNum = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.getFullYear();
};

const renderLines = (text) =>
  String(text || "")
    .split("\n")
    .map((line, i, arr) => (
      <span key={i}>
        {line}
        {i < arr.length - 1 && <br />}
      </span>
    ));

export default function NewsPage() {
  usePageSeo("news");
  const { newsItems, events, contact, getPage, resolveImg, resolveAssetUrl } = useSiteData();
  const hero = getPage("news").sections?.hero || {};

  const today = Date.now();
  const upcoming = events.filter((e) => new Date(e.endDate || e.date).getTime() >= today);
  const past = events.filter((e) => new Date(e.endDate || e.date).getTime() < today);

  return (
    <PageShell testid="news-page">
      <PageHero
        kicker={hero.kicker || "News & Events"}
        title={renderLines(hero.title || "What we're\nup to.")}
        intro={hero.intro || "Milestones, exhibitions, webinars and industry activities from Prochem Tapasya."}
        testid="news-hero"
      />

      <Section index={1} kicker="Upcoming Events" title="Meet us next." testid="section-upcoming-events"
        note="Trade shows, webinars and technical sessions where our engineering team will be present.">
        {upcoming.length === 0 ? (
          <p className="text-ink/60 text-lg">No upcoming events currently listed. Please check back soon.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcoming.map((e, i) => {
              const attachmentUrl = resolveAssetUrl(e.attachment || "");
              return (
                <motion.article
                  key={e.id || `${e.title}-${i}`}
                  custom={i}
                  variants={reveal}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true }}
                  data-testid={`event-card-${i}`}
                  className="group bg-white border border-black/10 p-6 flex flex-col gap-6"
                >
                  {e.image && (
                    <div className="-mx-6 -mt-6 aspect-[16/9] overflow-hidden border-b border-black/10">
                      <img src={resolveImg(e.image)} alt={e.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex items-start justify-between">
                    <div className="border border-prochem-red p-3 leading-none">
                      <p className="font-display font-bold text-3xl text-prochem-red">{dayNum(e.date)}</p>
                      <p className="font-mono uppercase text-[0.6rem] tracking-[0.2em] text-prochem-red mt-1">
                        {monShort(e.date)} {yearNum(e.date)}
                      </p>
                    </div>
                    <span className="font-mono uppercase text-[0.6rem] tracking-[0.25em] bg-ink text-white px-2 py-1">
                      {e.tag}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display uppercase tracking-tight text-2xl text-ink group-hover:text-prochem-red transition-colors">{e.title}</h3>
                    <p className="mt-3 text-ink/70">{e.body}</p>
                  </div>
                  <div className="mt-auto space-y-2 font-mono uppercase text-[0.65rem] tracking-[0.2em] text-ink/60">
                    {e.venue && <p className="flex items-center gap-2"><MapPin size={12} className="text-tapasya-blue" /> {e.venue}</p>}
                    {e.hall && <p className="flex items-center gap-2"><Calendar size={12} className="text-tapasya-blue" /> {e.hall}</p>}
                  </div>
                  <div className="flex flex-col gap-2">
                    <a
                      href={`mailto:${contact.email}?subject=${encodeURIComponent(`Meet at ${e.title}`)}`}
                      data-testid={`event-cta-${i}`}
                      className="group/btn inline-flex items-center justify-between gap-3 border border-ink px-4 py-3 font-mono uppercase text-xs tracking-[0.2em] text-ink hover:bg-ink hover:text-white transition-colors"
                    >
                      {e.cta || "Enquire"}
                      <ArrowUpRight size={14} className="transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                    </a>
                    {attachmentUrl && (
                      <a
                        href={attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-between gap-3 border border-black/15 px-4 py-2.5 font-mono uppercase text-[0.65rem] tracking-[0.2em] text-tapasya-blue hover:border-tapasya-blue transition-colors"
                      >
                        Event Brochure (PDF) <Download size={13} />
                      </a>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </Section>

      <Section alt index={2} kicker="Latest News" title="Recent activity." testid="section-news">
        <div className="border-t border-black/15">
          {newsItems.map((n, i) => {
            const attachmentUrl = resolveAssetUrl(n.attachment || "");
            return (
              <motion.div
                key={n.id || `${n.title}-${i}`}
                custom={i}
                variants={reveal}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true }}
                data-testid={`news-item-${i}`}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 py-8 border-b border-black/10"
              >
                <div className="md:col-span-2 font-mono uppercase text-xs tracking-[0.2em] text-prochem-red">{fmt(n.date)}</div>
                <div className="md:col-span-2 font-mono uppercase text-[0.65rem] tracking-[0.25em] text-ink/50">{n.tag}</div>
                <div className="md:col-span-8">
                  {n.image && (
                    <img src={resolveImg(n.image)} alt={n.title} className="mb-4 max-h-64 w-full object-cover border border-black/10" />
                  )}
                  <h3 className="font-display uppercase tracking-tight text-2xl md:text-3xl text-ink">{n.title}</h3>
                  <p className="mt-3 text-ink/70 text-base md:text-lg">{n.body}</p>
                  {attachmentUrl && (
                    <a
                      href={attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 font-mono uppercase text-[0.65rem] tracking-[0.2em] text-tapasya-blue hover:underline"
                    >
                      <Download size={13} /> Download PDF
                    </a>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </Section>

      {past.length > 0 && (
        <Section index={3} kicker="Past Highlights" title="Where we've been." testid="section-past">
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-16">
            {past.map((e, i) => (
              <li key={e.id || `${e.title}-${i}`} className="border-b border-black/10 py-4 flex items-baseline justify-between gap-4">
                <span className="font-display uppercase tracking-tight text-lg text-ink">{e.title}</span>
                <span className="font-mono uppercase text-[0.65rem] tracking-[0.2em] text-ink/50">{fmt(e.date)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </PageShell>
  );
}
