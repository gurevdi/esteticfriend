import Image from "next/image";
import type { AdvantageDTO } from "@/lib/catalog";
import { SITE } from "@/lib/content";
import {
  resolveAdvantageTitle,
  type HomeSectionsConfig,
} from "@/lib/home-sections";

export function Advantages({
  items,
  sections,
}: {
  items: AdvantageDTO[];
  sections: HomeSectionsConfig;
}) {
  if (!items.length) return null;
  const copy = sections.advantages;

  return (
    <section className="advantages">
      <div className="advantages__head">
        <div>
          <p className="section-kicker">{copy.kicker}</p>
          <h2 className="section-title mt-3">
            {resolveAdvantageTitle(copy.title, SITE.name)}
          </h2>
        </div>
        <p className="advantages__lead">{copy.lead}</p>
      </div>

      <div className="advantages__media">
        <Image
          src="/advantages/main.webp"
          alt={`Команда и оборудование ${SITE.name}`}
          fill
          sizes="100vw"
          className="object-cover"
        />
      </div>

      <div className="advantages__grid">
        {items.map((item, index) => (
          <article key={item.id} className="advantages__item">
            <span className="advantages__num" aria-hidden>
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="advantages__title">{item.title}</h3>
            <p className="advantages__text">{item.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
