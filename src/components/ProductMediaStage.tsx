"use client";

import { useState, type ReactNode } from "react";
import type { ProductMediaDTO } from "@/lib/product-media";
import { videoPlaysInline } from "@/lib/product-media";

export function ProductMediaStage({
  name,
  photos,
  videos,
  children,
}: {
  name: string;
  photos: ProductMediaDTO[];
  videos: ProductMediaDTO[];
  children?: ReactNode;
}) {
  const [openIndex, setOpenIndex] = useState(0);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const active = Math.min(openIndex, Math.max(photos.length - 1, 0));

  return (
    <div className="product-stage">
      {photos.length === 0 ? (
        <div className="product-page__media">
          <span className="device-silhouette" />
          {children}
        </div>
      ) : (
        <div className="product-accordion" aria-label={`Фото ${name}`}>
          {photos.map((photo, index) => {
            const open = index === active;
            const failed = Boolean(broken[photo.id]);
            return (
              <div
                key={photo.id}
                className={`product-accordion__card${open ? " is-open" : ""}${photos.length === 1 ? " is-single" : ""}`}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setOpenIndex(index);
                }}
              >
                <button
                  type="button"
                  className="product-accordion__hit"
                  aria-expanded={open}
                  aria-label={`Фото ${index + 1}`}
                  onClick={() => setOpenIndex(index)}
                >
                  {failed ? (
                    <span className="product-accordion__fallback">
                      {photo.originalName || "Фото не открывается"}
                    </span>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo.url}
                      alt={open ? name : ""}
                      onError={() => setBroken((current) => ({ ...current, [photo.id]: true }))}
                    />
                  )}
                </button>
                {open ? <div className="product-accordion__overlay">{children}</div> : null}
              </div>
            );
          })}
        </div>
      )}

      {videos.length > 0 ? (
        <section className="product-videos" aria-label="Видео">
          <h2>Видео</h2>
          <div className="product-videos__list">
            {videos.map((video, index) => {
              const failed = Boolean(broken[video.id]);
              const inline = videoPlaysInline(video.url);
              return (
                <figure key={video.id} className="product-videos__item">
                  {failed || !inline ? (
                    <div className="product-videos__fallback">
                      <strong>{video.originalName || `Видео ${index + 1}`}</strong>
                      <a href={video.url} download>
                        Скачать видео
                      </a>
                    </div>
                  ) : (
                    <video
                      src={video.url}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label={video.originalName || `Видео ${index + 1}`}
                      onError={() => setBroken((current) => ({ ...current, [video.id]: true }))}
                    />
                  )}
                </figure>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
