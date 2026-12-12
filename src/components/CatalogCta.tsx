import Image from "next/image";
import Link from "next/link";
import type { HomeSectionsConfig } from "@/lib/home-sections";

export function CatalogCta({ sections }: { sections: HomeSectionsConfig }) {
  const cta = sections.catalogCta;

  return (
    <section className="catalog-cta">
      <div className="catalog-cta__media" aria-hidden>
        <Image
          src="/about/about-1.webp"
          alt=""
          fill
          sizes="100vw"
          className="catalog-cta__image"
          priority={false}
        />
        <div className="catalog-cta__veil" />
      </div>

      <div className="catalog-cta__content container-shell">
        <div className="catalog-cta__copy">
          <h2 className="catalog-cta__title">{cta.title}</h2>
          <p className="catalog-cta__text">{cta.text}</p>
          <Link href={cta.href || "/catalog"} className="btn-primary catalog-cta__btn">
            {cta.cta}
          </Link>
        </div>
      </div>
    </section>
  );
}
