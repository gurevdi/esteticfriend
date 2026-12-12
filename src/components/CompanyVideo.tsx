import Link from "next/link";
import type { SiteInfo } from "@/lib/catalog";
import {
  resolveCompanyFacts,
  type HomeSectionsConfig,
} from "@/lib/home-sections";

export function CompanyVideo({
  site,
  sections,
}: {
  site: SiteInfo;
  sections: HomeSectionsConfig;
}) {
  const facts = resolveCompanyFacts(sections.companyVideo.facts, site.cities);

  return (
    <section className="company-video">
      <div className="company-video__head">
        <div className="company-video__intro">
          <p className="section-kicker">{sections.companyVideo.kicker}</p>
          <h2 className="section-title mt-3">{sections.companyVideo.title}</h2>
          <p className="company-video__lead">{site.about}</p>
          <p className="company-video__extra">{site.aboutExtra}</p>
          <div className="company-video__actions">
            <Link href="/contacts" className="btn-primary">
              Контакты
            </Link>
            <Link href="/#consult" className="btn-outline">
              Задать вопрос
            </Link>
          </div>
        </div>

        <ul className="company-video__facts" aria-label="Ключевые факты">
          {facts.map((fact) => (
            <li key={fact.label} className="company-video__fact">
              <span className="company-video__fact-label">{fact.label}</span>
              <span className="company-video__fact-value">{fact.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
