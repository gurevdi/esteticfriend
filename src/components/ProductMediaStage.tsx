"use client";

import { useState, type ReactNode } from "react";
import type { ProductMediaDTO } from "@/lib/product-media";
import { videoPlaysInline } from "@/lib/product-media";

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
  const active = items[Math.min(activeIndex, Math.max(items.length - 1, 0))];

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
  );
}
