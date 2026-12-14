"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ProductMediaDTO } from "@/lib/product-media";
import { videoPlaysInline } from "@/lib/product-media";

function MediaSlide({
  item,
  name,
  index,
  broken,
  onBroken,
}: {
  item: ProductMediaDTO;
  name: string;
  index: number;
  broken: boolean;
  onBroken: () => void;
}) {
  const showVideo = item.kind === "VIDEO" && !broken && videoPlaysInline(item.url);

  if (showVideo) {
    return (
      <video
        className="product-gallery__stage product-gallery__stage--video"
        src={item.url}
        controls
        playsInline
        preload="metadata"
        aria-label={item.originalName || `${name} — видео ${index + 1}`}
        onError={onBroken}
      />
    );
  }

  if (item.kind === "IMAGE" && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className="product-gallery__stage"
        src={item.url}
        alt={`${name} — фото ${index + 1}`}
        draggable={false}
        onError={onBroken}
      />
    );
  }

  return (
    <div className="product-gallery__fallback">
      <strong>{item.originalName || "Файл не открывается в браузере"}</strong>
      <a href={item.url} download>
        Скачать
      </a>
    </div>
  );
}

export function ProductMediaStage({
  name,
  items,
  children,
}: {
  name: string;
  items: ProductMediaDTO[];
  children?: ReactNode;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const scrollerRef = useRef<HTMLDivElement>(null);
  const active = items[Math.min(activeIndex, Math.max(items.length - 1, 0))];

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root || items.length < 2) return;

    const slides = [...root.querySelectorAll<HTMLElement>("[data-gallery-slide]")];
    if (!slides.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const index = Number((visible.target as HTMLElement).dataset.gallerySlide);
        if (Number.isFinite(index)) setActiveIndex(index);
      },
      { root, threshold: [0.55, 0.7, 0.85] },
    );

    slides.forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, [items]);

  function goTo(index: number) {
    const root = scrollerRef.current;
    const slide = root?.querySelector<HTMLElement>(`[data-gallery-slide="${index}"]`);
    if (!root || !slide) {
      setActiveIndex(index);
      return;
    }
    root.scrollTo({ left: slide.offsetLeft, behavior: "smooth" });
    setActiveIndex(index);
  }

  if (!active) {
    return (
      <div className="product-gallery">
        <div className="product-page__media">
          <span className="device-silhouette" />
          {children}
        </div>
      </div>
    );
  }

  const failed = Boolean(broken[active.id]);
  const showVideo = active.kind === "VIDEO" && !failed && videoPlaysInline(active.url);

  return (
    <div className="product-gallery">
      <div className="product-gallery__mobile">
        <div className="product-gallery__frame">
          <div
            ref={scrollerRef}
            className="product-gallery__scroller"
            aria-label={`Галерея ${name}`}
          >
            {items.map((item, index) => (
              <div
                key={item.id}
                className="product-gallery__slide"
                data-gallery-slide={index}
              >
                <div className="product-page__media product-page__media--bare">
                  <MediaSlide
                    item={item}
                    name={name}
                    index={index}
                    broken={Boolean(broken[item.id])}
                    onBroken={() =>
                      setBroken((current) => ({ ...current, [item.id]: true }))
                    }
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="product-gallery__overlay">{children}</div>
        </div>

        {items.length > 1 ? (
          <div className="product-gallery__dots" role="tablist" aria-label="Слайды">
            {items.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                aria-label={item.kind === "VIDEO" ? `Видео ${index + 1}` : `Фото ${index + 1}`}
                className={`product-gallery__dot${index === activeIndex ? " is-active" : ""}`}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div className="product-gallery__desktop">
        <div className="product-page__media">
          {showVideo ? (
            <video
              key={active.url}
              className="product-gallery__stage product-gallery__stage--video"
              src={active.url}
              controls
              playsInline
              preload="metadata"
              aria-label={active.originalName || name}
              onError={() => setBroken((current) => ({ ...current, [active.id]: true }))}
            />
          ) : active.kind === "IMAGE" && !failed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={active.url}
              className="product-gallery__stage"
              src={active.url}
              alt={name}
              onError={() => setBroken((current) => ({ ...current, [active.id]: true }))}
            />
          ) : (
            <div className="product-gallery__fallback">
              <strong>{active.originalName || "Файл не открывается в браузере"}</strong>
              <a href={active.url} download>
                Скачать
              </a>
            </div>
          )}
          {children}
        </div>

        {items.length > 1 ? (
          <div className="product-gallery__thumbs" role="tablist" aria-label="Медиа товара">
            {items.map((item, index) => {
              const selected = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={
                    item.kind === "VIDEO" ? `Видео ${index + 1}` : `Фото ${index + 1}`
                  }
                  className={`product-gallery__thumb${selected ? " is-active" : ""}`}
                  onClick={() => setActiveIndex(index)}
                >
                  <span className="product-gallery__index">{index + 1}</span>
                  {item.kind === "VIDEO" ? (
                    <span className="product-gallery__play">Видео</span>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.url} alt="" />
                  )}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
