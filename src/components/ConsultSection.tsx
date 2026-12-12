"use client";

import Link from "next/link";
import { LeadForm } from "@/components/LeadForm";
import { useYandexVideoBg } from "@/hooks/useYandexVideoBg";
import type { SiteInfo } from "@/lib/catalog";
import type { HomeSectionsConfig } from "@/lib/home-sections";

const CONSULT_SOURCES = {
  webm: "/about/company.webm",
  mp4: "/about/company.mp4",
} as const;

export function ConsultSection({
  site,
  sections,
}: {
  site: SiteInfo;
  sections: HomeSectionsConfig;
}) {
  const { videoRef, canvasRef, useCanvas, hideVideo, hideCanvas, hidePoster } =
    useYandexVideoBg(CONSULT_SOURCES);
  const titleLines = sections.consult.title
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <section id="consult" className="consult">
      <div className="consult__media" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/about/about-1.webp"
          alt=""
          className={`consult__poster${hidePoster ? " consult__poster--hidden" : ""}`}
          decoding="async"
        />
        <video
          ref={videoRef}
          className={`consult__video${hideVideo ? " consult__video--hidden" : ""}`}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/about/about-1.webp"
          disablePictureInPicture
        >
          <source src="/about/company.mp4" type="video/mp4" />
          <source src="/about/company.webm" type="video/webm" />
        </video>
        {useCanvas ? (
          <canvas
            ref={canvasRef}
            className={`consult__canvas${hideCanvas ? " consult__canvas--pending" : ""}`}
          />
        ) : null}
        <div className="consult__veil" />
      </div>

      <div className="consult__layout">
        <div className="consult__intro">
          <p className="consult__kicker">{sections.consult.kicker}</p>
          <h2 className="consult__title">
            {titleLines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h2>
          <p className="consult__text">{sections.consult.text}</p>

          <div className="consult__contacts">
            <a href={site.phoneHref} className="consult__contact">
              <span className="consult__contact-label">Телефон</span>
              <span className="consult__contact-value">{site.phone}</span>
            </a>
            <a href={`mailto:${site.email}`} className="consult__contact">
              <span className="consult__contact-label">Email</span>
              <span className="consult__contact-value">{site.email}</span>
            </a>
            <div className="consult__contact">
              <span className="consult__contact-label">Города</span>
              <span className="consult__contact-value">{site.cities}</span>
            </div>
          </div>

          <Link href="/catalog" className="consult__catalog">
            {sections.consult.catalogCta}
          </Link>
        </div>

        <div className="consult__form">
          <p className="consult__form-title">Заявка на консультацию</p>
          <LeadForm source="home-consult" />
        </div>
      </div>
    </section>
  );
}
