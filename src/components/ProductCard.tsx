"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, type MouseEvent } from "react";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ProductListActions } from "@/components/ProductListActions";
import { formatPrice } from "@/lib/format";
import type { ProductDTO } from "@/lib/content";

export function ProductCard({ product }: { product: ProductDTO }) {
  const priceLabel = formatPrice(product.price);
  const photos = useMemo(() => {
    const fromGallery =
      product.gallery?.filter((item) => item.kind === "IMAGE").map((item) => item.url) || [];
    if (fromGallery.length) return fromGallery;
    return product.imageUrl ? [product.imageUrl] : [];
  }, [product.gallery, product.imageUrl]);

  const [hoverIndex, setHoverIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const activeIndex = hovered ? hoverIndex : 0;
  const activeUrl = photos[activeIndex] || null;

  function onMove(event: MouseEvent<HTMLElement>) {
    if (photos.length < 2) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 0.999);
    setHoverIndex(Math.floor(ratio * photos.length));
  }

  return (
    <article className="product-tile">
      <Link
        href={`/product/${product.slug}`}
        className="product-visual block"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false);
          setHoverIndex(0);
        }}
        onMouseMove={onMove}
      >
        {activeUrl ? (
          <Image
            key={activeUrl}
            src={activeUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-contain p-3"
          />
        ) : (
          <span className="device-silhouette" />
        )}
        <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-2">
          {product.isNew ? <span className="badge badge-new">Новинка</span> : null}
          {product.isHit ? <span className="badge badge-hit">Хит</span> : null}
        </div>
        <ProductListActions
          product={product}
          className="product-list-actions--overlay"
        />
        {photos.length > 1 ? (
          <div className="product-card-dots" aria-hidden>
            {photos.map((url, index) => (
              <span
                key={`${url}-${index}`}
                className={`product-card-dots__item${index === activeIndex ? " is-active" : ""}`}
              />
            ))}
          </div>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {product.brand ? (
            <Link
              href={`/brands/${product.brand.slug}`}
              className="text-xs font-bold tracking-wide text-azure uppercase"
            >
              {product.brand.name}
            </Link>
          ) : null}
          {product.category ? (
            <Link
              href={`/catalog/${product.category.slug}`}
              className="text-xs font-bold tracking-wide text-azure uppercase"
            >
              {product.category.name}
            </Link>
          ) : null}
        </div>
        <h3 className="font-[family-name:var(--font-syne)] text-lg font-normal leading-snug text-navy">
          <Link href={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        <p className="line-clamp-2 flex-1 text-sm leading-relaxed text-muted">
          {product.shortDesc}
        </p>
        <div className="mt-1">
          {priceLabel ? (
            <p className="text-lg font-bold text-navy">{priceLabel}</p>
          ) : (
            <p className="text-sm font-semibold text-muted">Цена по запросу</p>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <AddToCartButton
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              imageUrl: product.imageUrl,
            }}
            className="btn-buy !min-h-9 !px-4 !text-sm"
            label="Купить"
            compact
          />
          <Link href={`/product/${product.slug}`} className="btn-outline !min-h-9 !px-4 !text-sm">
            Подробнее
          </Link>
        </div>
      </div>
    </article>
  );
}
