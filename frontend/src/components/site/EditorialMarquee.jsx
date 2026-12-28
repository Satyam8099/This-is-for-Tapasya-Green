import Marquee from "react-fast-marquee";
import { INDUSTRIES as STATIC_INDUSTRIES } from "@/lib/site-data";
import { useSiteData } from "@/contexts/SiteDataContext";

export default function EditorialMarquee() {
  const { getPage } = useSiteData();
  const apiIndustries = getPage("home").sections?.industries;
  const industries = Array.isArray(apiIndustries) && apiIndustries.length > 0 ? apiIndustries : STATIC_INDUSTRIES;

  return (
    <section data-testid="marquee-section" className="bg-ink py-16 md:py-24 overflow-hidden border-y border-white/10">
      <Marquee speed={40} gradient={false} autoFill>
        {industries.map((word, idx) => (
          <span key={`${word}-${idx}`} className="flex items-center">
            <span className="font-display font-bold uppercase tracking-tight text-6xl md:text-8xl lg:text-9xl text-stroke-light px-8">
              {word}
            </span>
            <span className="h-4 w-4 rounded-full bg-prochem-red mx-4" />
          </span>
        ))}
      </Marquee>
    </section>
  );
}
