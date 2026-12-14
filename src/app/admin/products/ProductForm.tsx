"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteProduct, saveProduct, uploadProductMedia } from "@/actions/admin";
import {
  MAX_GALLERY_IMAGES,
  MAX_GALLERY_VIDEOS,
  kindFromUrl,
  sanitizeMediaUrl,
  type ProductMediaKind,
} from "@/lib/product-media";

type Category = { id: string; name: string };
type BrandOption = { id: string; name: string };

type DraftMedia = {
  key: string;
  url: string;
  kind: ProductMediaKind;
  mimeType: string;
  originalName: string;
};

type Product = {
  id?: string;
  name: string;
  slug: string;
  categoryId: string;
  brandId?: string | null;
  shortDesc: string;
  description: string;
  imageUrl: string | null;
  media?: Array<Omit<DraftMedia, "key">>;
  price: number | null;
  compareAtPrice: number | null;
  inStock: boolean;
  isNew: boolean;
  isHit: boolean;
  isActive: boolean;
};

function draftKey() {
  return crypto.randomUUID();
}

function initialMedia(product?: Product): DraftMedia[] {
  if (product?.media?.length) {
    return product.media.map((item) => ({ ...item, key: draftKey() }));
  }
  if (product?.imageUrl) {
    return [
      {
        key: draftKey(),
        url: product.imageUrl,
        kind: "IMAGE",
        mimeType: "",
        originalName: "",
      },
    ];
  }
  return [];
}

function slugifyClient(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/ё/g, "e")
    .replace(/[^a-z0-9а-я\s-]/gi, "")
    .replace(/[а-я]/gi, (ch) => {
      const map: Record<string, string> = {
        а: "a",
        б: "b",
        в: "v",
        г: "g",
        д: "d",
        е: "e",
        ж: "zh",
        з: "z",
        и: "i",
        й: "y",
        к: "k",
        л: "l",
        м: "m",
        н: "n",
        о: "o",
        п: "p",
        р: "r",
        с: "s",
        т: "t",
        у: "u",
        ф: "f",
        х: "h",
        ц: "c",
        ч: "ch",
        ш: "sh",
        щ: "sch",
        ъ: "",
        ы: "y",
        ь: "",
        э: "e",
        ю: "yu",
        я: "ya",
      };
      return map[ch] ?? "";
    })
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatPrice(price: number | null) {
  if (price === null || Number.isNaN(price) || price <= 0) return "Цена по запросу";
  return new Intl.NumberFormat("ru-RU").format(price) + " ₽";
}

export function ProductForm({
  categories,
  brands,
  product,
}: {
  categories: Category[];
  brands: BrandOption[];
  product?: Product;
}) {
  const router = useRouter();
  const isEdit = Boolean(product?.id);

  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState<"IMAGE" | "VIDEO" | null>(null);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [slugLocked, setSlugLocked] = useState(isEdit);
  const [photoLink, setPhotoLink] = useState("");
  const [videoLink, setVideoLink] = useState("");

  const [name, setName] = useState(product?.name || "");
  const [slug, setSlug] = useState(product?.slug || "");
  const [categoryId, setCategoryId] = useState(product?.categoryId || "");
  const [brandId, setBrandId] = useState(product?.brandId || "");
  const [shortDesc, setShortDesc] = useState(product?.shortDesc || "");
  const [description, setDescription] = useState(product?.description || "");
  const [media, setMedia] = useState<DraftMedia[]>(() => initialMedia(product));
  const [price, setPrice] = useState(
    product?.price === null || product?.price === undefined ? "" : String(product.price),
  );
  const [compareAtPrice, setCompareAtPrice] = useState(
    product?.compareAtPrice === null || product?.compareAtPrice === undefined
      ? ""
      : String(product.compareAtPrice),
  );
  const [inStock, setInStock] = useState(product?.inStock ?? true);
  const [isNew, setIsNew] = useState(product?.isNew ?? false);
  const [isHit, setIsHit] = useState(product?.isHit ?? false);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);

  const categoryName = useMemo(
    () => categories.find((c) => c.id === categoryId)?.name || "Без категории",
    [categories, categoryId],
  );

  const brandName = useMemo(
    () => brands.find((b) => b.id === brandId)?.name || null,
    [brands, brandId],
  );

  const priceNumber = useMemo(() => {
    const n = Number(price);
    return price.trim() && Number.isFinite(n) ? n : null;
  }, [price]);

  const compareAtPriceNumber = useMemo(() => {
    const n = Number(compareAtPrice);
    return compareAtPrice.trim() && Number.isFinite(n) ? n : null;
  }, [compareAtPrice]);

  const photos = media.filter((item) => item.kind === "IMAGE");
  const videos = media.filter((item) => item.kind === "VIDEO");
  const coverUrl = photos[0]?.url || "";

  useEffect(() => {
    if (slugLocked) return;
    setSlug(slugifyClient(name));
  }, [name, slugLocked]);

  async function save() {
    if (uploading) return;
    setPending(true);
    setError(null);
    setMessage(null);

    if (!name.trim()) {
      setPending(false);
      setError("Укажите название");
      return;
    }
    if (!categoryId) {
      setPending(false);
      setError("Выберите категорию");
      return;
    }

    const res = await saveProduct(
      {
        name,
        slug: slug || undefined,
        categoryId,
        brandId: brandId || null,
        shortDesc,
        description,
        media: media.map(({ url, kind, mimeType, originalName }) => ({
          url,
          kind,
          mimeType,
          originalName,
        })),
        price: priceNumber,
        compareAtPrice: compareAtPriceNumber,
        inStock,
        isNew,
        isHit,
        isActive,
      },
      product?.id,
    );

    setPending(false);
    if (!res.ok) {
      setError("error" in res && res.error ? res.error : "Ошибка сохранения");
      return;
    }

    if (!product?.id && res.id) {
      router.push(`/admin/products/${res.id}`);
      router.refresh();
      return;
    }

    setMessage("Изменения сохранены");
    setSlugLocked(true);
    router.refresh();
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await save();
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    name,
    slug,
    categoryId,
    brandId,
    shortDesc,
    description,
    media,
    priceNumber,
    compareAtPriceNumber,
    inStock,
    isNew,
    isHit,
    isActive,
    product?.id,
    uploading,
  ]);

  function addMedia(item: Omit<DraftMedia, "key">) {
    setMedia((current) => {
      if (current.some((entry) => entry.url === item.url)) return current;
      const images = current.filter((entry) => entry.kind === "IMAGE").length;
      const videoCount = current.filter((entry) => entry.kind === "VIDEO").length;
      if (item.kind === "IMAGE" && images >= MAX_GALLERY_IMAGES) return current;
      if (item.kind === "VIDEO" && videoCount >= MAX_GALLERY_VIDEOS) return current;
      const imagesList = current.filter((entry) => entry.kind === "IMAGE");
      const videosList = current.filter((entry) => entry.kind === "VIDEO");
      const next = { ...item, key: draftKey() };
      return item.kind === "IMAGE"
        ? [...imagesList, next, ...videosList]
        : [...imagesList, ...videosList, next];
    });
  }

  function moveMedia(kind: ProductMediaKind, index: number, direction: -1 | 1) {
    setMedia((current) => {
      const group = current.filter((item) => item.kind === kind);
      const rest = current.filter((item) => item.kind !== kind);
      const target = index + direction;
      if (target < 0 || target >= group.length) return current;
      const next = [...group];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return kind === "IMAGE" ? [...next, ...rest] : [...rest, ...next];
    });
  }

  function makeCover(index: number) {
    setMedia((current) => {
      const images = current.filter((item) => item.kind === "IMAGE");
      const videos = current.filter((item) => item.kind === "VIDEO");
      if (index <= 0 || index >= images.length) return current;
      const next = [...images];
      const [item] = next.splice(index, 1);
      next.unshift(item);
      return [...next, ...videos];
    });
  }

  function removeMedia(key: string) {
    setMedia((current) => current.filter((item) => item.key !== key));
  }

  function addByLink(kind: ProductMediaKind, raw: string) {
    const url = sanitizeMediaUrl(raw);
    const detected = url ? kindFromUrl(url) : null;
    if (!url || detected !== kind) {
      setError(kind === "IMAGE" ? "Нужна ссылка на изображение" : "Нужна ссылка на видео");
      return;
    }
    setError(null);
    addMedia({ url, kind, mimeType: "", originalName: "" });
    if (kind === "IMAGE") setPhotoLink("");
    else setVideoLink("");
  }

  async function onUploadFiles(fileList: FileList | File[], preferred?: ProductMediaKind) {
    const files = [...fileList];
    if (!files.length) return;
    setUploading(preferred ?? "IMAGE");
    setError(null);
    setMessage(null);
    let moved = 0;
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      setUploadProgress(`Загрузка ${index + 1} из ${files.length}`);
      const fd = new FormData();
      fd.set("file", file);
      const res = await uploadProductMedia(fd);
      if (!res.ok) {
        setError(res.error || "Ошибка загрузки");
        break;
      }
      if (preferred && res.kind !== preferred) moved += 1;
      addMedia({
        url: res.url,
        kind: res.kind,
        mimeType: res.mimeType,
        originalName: res.originalName,
      });
    }
    setUploading(null);
    setUploadProgress(null);
    if (moved > 0) {
      setMessage(
        moved === 1
          ? "Файл другого типа положен в свой блок"
          : "Файлы разложены по фото и видео",
      );
    }
  }

  const flags = [
    {
      key: "isActive",
      label: "На сайте",
      hint: "Виден в каталоге",
      value: isActive,
      set: setIsActive,
    },
    {
      key: "inStock",
      label: "В наличии",
      hint: "Или под заказ",
      value: inStock,
      set: setInStock,
    },
    {
      key: "isNew",
      label: "Новинка",
      hint: "Метка new",
      value: isNew,
      set: setIsNew,
    },
    {
      key: "isHit",
      label: "Хит",
      hint: "Популярный",
      value: isHit,
      set: setIsHit,
    },
  ] as const;

  return (
    <div className="admin-page">
      <header className="admin-page__head">
        <div>
          <p className="admin-page__kicker">Каталог</p>
          <h1 className="admin-page__title">
            {name.trim() || (isEdit ? "Товар" : "Новый товар")}
          </h1>
          <p className="admin-page__lead">
            {isEdit
              ? "Редактируйте карточку аппарата. Ctrl/⌘+S — сохранить."
              : "Заполните карточку и сохраните товар в каталог."}
          </p>
        </div>
        <div className="admin-page__actions">
          <Link href="/admin/products" className="btn-outline">
            К списку
          </Link>
          {slug ? (
            <Link href={`/product/${slug}`} className="btn-outline" target="_blank">
              На сайте
            </Link>
          ) : null}
        </div>
      </header>

      <form onSubmit={onSubmit} className="admin-product-edit">
        <div className="admin-product-edit__main">
          <section className="admin-settings-card">
            <div className="admin-settings-card__head">
              <p className="admin-settings-card__eyebrow">Основное</p>
              <h2 className="admin-settings-card__title">Название и размещение</h2>
            </div>

            <label className="admin-field">
              <span>Название</span>
              <input
                className="input-field admin-product-edit__title-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Например, Soprano Titanium"
              />
            </label>

            <div className="admin-product-edit__slug-row">
              <label className="admin-field admin-product-edit__slug-field">
                <span>Slug URL</span>
                <div className="admin-product-edit__slug-input">
                  <span className="admin-product-edit__slug-prefix">/product/</span>
                  <input
                    className="input-field"
                    value={slug}
                    onChange={(e) => {
                      setSlugLocked(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="avto-iz-nazvaniya"
                  />
                </div>
              </label>
              <button
                type="button"
                className="btn-outline admin-product-edit__slug-btn"
                onClick={() => {
                  setSlugLocked(false);
                  setSlug(slugifyClient(name));
                }}
              >
                Из названия
              </button>
            </div>

            <div className="admin-modal-form__row">
              <label className="admin-field">
                <span>Категория</span>
                <select
                  className="input-field"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    Выберите категорию
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>Бренд</span>
                <select
                  className="input-field"
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                >
                  <option value="">Без бренда</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="admin-modal-form__row">
              <label className="admin-field">
                <span>Цена, ₽</span>
                <input
                  className="input-field"
                  type="number"
                  min={0}
                  step={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Пусто — по запросу"
                />
              </label>
            </div>

            <div className="admin-modal-form__row">
              <label className="admin-field">
                <span>Старая цена, ₽</span>
                <input
                  className="input-field"
                  type="number"
                  min={0}
                  step={1}
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  placeholder="Для сортировки по скидке"
                />
              </label>
            </div>
            <p className="admin-field-hint">
              Старая цена должна быть выше текущей — тогда товар участвует в сортировке по скидке.
            </p>
          </section>

          <section className="admin-settings-card">
            <div className="admin-settings-card__head">
              <p className="admin-settings-card__eyebrow">Описание</p>
              <h2 className="admin-settings-card__title">Тексты для каталога</h2>
            </div>

            <label className="admin-field">
              <span>
                Краткое описание
                <em className="admin-product-edit__counter">{shortDesc.length}</em>
              </span>
              <textarea
                className="input-field admin-product-edit__short"
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                placeholder="1–2 предложения для карточки в каталоге"
              />
            </label>

            <label className="admin-field">
              <span>
                Полное описание
                <em className="admin-product-edit__counter">{description.length}</em>
              </span>
              <textarea
                className="input-field admin-product-edit__long"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Подробности для страницы товара: возможности, комплектация, для кого подходит"
              />
            </label>
          </section>

          <section className="admin-settings-card">
            <div className="admin-settings-card__head">
              <p className="admin-settings-card__eyebrow">Галерея</p>
              <h2 className="admin-settings-card__title">Фото аппарата</h2>
            </div>
            <p className="admin-field-hint">
              Несколько фото любого формата. Первое — обложка в каталоге. До {MAX_GALLERY_IMAGES}{" "}
              файлов, каждый до 25 МБ.
            </p>
            <MediaEditor
              kind="IMAGE"
              items={photos}
              busy={uploading === "IMAGE"}
              progress={uploading === "IMAGE" ? uploadProgress : null}
              link={photoLink}
              onLink={setPhotoLink}
              onUpload={(files) => onUploadFiles(files, "IMAGE")}
              onMove={(index, direction) => moveMedia("IMAGE", index, direction)}
              onCover={makeCover}
              onRemove={removeMedia}
              onAddLink={() => addByLink("IMAGE", photoLink)}
            />
          </section>

          <section className="admin-settings-card">
            <div className="admin-settings-card__head">
              <p className="admin-settings-card__eyebrow">Медиа</p>
              <h2 className="admin-settings-card__title">Видео</h2>
            </div>
            <p className="admin-field-hint">
              MP4, WebM, MOV, MKV, AVI и другие. На сайте сразу проигрываются MP4, WebM и MOV,
              остальные можно скачать. До {MAX_GALLERY_VIDEOS} файлов, каждый до 80 МБ.
            </p>
            <MediaEditor
              kind="VIDEO"
              items={videos}
              busy={uploading === "VIDEO"}
              progress={uploading === "VIDEO" ? uploadProgress : null}
              link={videoLink}
              onLink={setVideoLink}
              onUpload={(files) => onUploadFiles(files, "VIDEO")}
              onMove={(index, direction) => moveMedia("VIDEO", index, direction)}
              onRemove={removeMedia}
              onAddLink={() => addByLink("VIDEO", videoLink)}
            />
          </section>
        </div>

        <aside className="admin-product-edit__side">
          <section className="admin-product-preview">
            <p className="admin-settings-card__eyebrow">Превью карточки</p>
            <div className="admin-product-preview__card">
              <div className="admin-product-preview__media">
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverUrl} alt="" />
                ) : (
                  <span>Нет фото</span>
                )}
                <div className="admin-product-preview__badges">
                  {isNew ? <span>New</span> : null}
                  {isHit ? <span>Hit</span> : null}
                </div>
              </div>
              <p className="admin-product-preview__cat">
                {[brandName, categoryName].filter(Boolean).join(" · ")}
              </p>
              <h3>{name.trim() || "Название товара"}</h3>
              <p className="admin-product-preview__text">
                {shortDesc.trim() || "Краткое описание появится здесь"}
              </p>
              <div className="admin-product-preview__foot">
                <strong>{formatPrice(priceNumber)}</strong>
                <span>{inStock ? "В наличии" : "Под заказ"}</span>
              </div>
            </div>
            {!isActive ? (
              <p className="admin-product-preview__hidden">Сейчас скрыт на сайте</p>
            ) : null}
          </section>

          <section className="admin-settings-card admin-settings-card--compact">
            <p className="admin-settings-card__eyebrow">Публикация</p>
            <div className="admin-flag-toggles">
              {flags.map((flag) => (
                <button
                  key={flag.key}
                  type="button"
                  className={`admin-flag-toggle${flag.value ? " is-on" : ""}`}
                  onClick={() => flag.set(!flag.value)}
                  aria-pressed={flag.value}
                >
                  <span className="admin-flag-toggle__label">{flag.label}</span>
                  <span className="admin-flag-toggle__hint">{flag.hint}</span>
                  <span className="admin-flag-toggle__switch" aria-hidden />
                </button>
              ))}
            </div>
          </section>

          {error ? <p className="admin-login__error">{error}</p> : null}
          {message ? <p className="admin-toast">{message}</p> : null}

          <div className="admin-product-edit__sticky">
            <button type="submit" className="btn-primary" disabled={pending || Boolean(uploading)}>
              {pending ? "Сохранение..." : "Сохранить"}
            </button>
            <Link href="/admin/products" className="btn-outline">
              Отмена
            </Link>
            {product?.id ? (
              <button
                type="button"
                className="admin-action-delete"
                onClick={async () => {
                  if (!confirm(`Удалить товар «${name || product.name}»?`)) return;
                  await deleteProduct(product.id!);
                  router.push("/admin/products");
                  router.refresh();
                }}
              >
                Удалить
              </button>
            ) : null}
          </div>
        </aside>
      </form>
    </div>
  );
}

function MediaEditor({
  kind,
  items,
  busy,
  progress,
  link,
  onLink,
  onUpload,
  onMove,
  onCover,
  onRemove,
  onAddLink,
}: {
  kind: ProductMediaKind;
  items: DraftMedia[];
  busy: boolean;
  progress: string | null;
  link: string;
  onLink: (value: string) => void;
  onUpload: (files: FileList | File[]) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onCover?: (index: number) => void;
  onRemove: (key: string) => void;
  onAddLink: () => void;
}) {
  const isImage = kind === "IMAGE";
  return (
    <div className="admin-gallery">
      <div
        className={`admin-product-drop${busy ? " is-busy" : ""}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) onUpload(e.dataTransfer.files);
        }}
      >
        <div className="admin-product-drop__empty">
          <strong>{isImage ? "Перетащите фото сюда" : "Перетащите видео сюда"}</strong>
          <span>
            {progress ||
              (isImage
                ? "Можно сразу несколько · JPG, PNG, WebP, GIF, HEIC, AVIF и другие"
                : "Можно сразу несколько · MP4, WebM, MOV, MKV, AVI и другие")}
          </span>
        </div>
      </div>

      <div className="admin-gallery__add">
        <label className="admin-field">
          <span>{isImage ? "Файлы изображений" : "Файлы видео"}</span>
          <input
            type="file"
            multiple
            accept={isImage ? "image/*,.heic,.heif,.bmp,.tif,.tiff,.jxl,.avif" : "video/*,.mkv,.avi,.mov,.wmv,.flv,.mpeg,.mpg,.3gp,.ts,.mts"}
            disabled={busy}
            onChange={(e) => {
              if (e.target.files?.length) onUpload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <div className="admin-gallery__link">
          <label className="admin-field">
            <span>{isImage ? "Или ссылка на фото" : "Или ссылка на видео"}</span>
            <input
              className="input-field"
              value={link}
              onChange={(e) => onLink(e.target.value)}
              placeholder={isImage ? "/products/example.webp" : "https://.../video.mp4"}
            />
          </label>
          <button type="button" className="btn-outline admin-gallery__link-btn" onClick={onAddLink}>
            Добавить
          </button>
        </div>
      </div>

      {items.length ? (
        <div className="admin-gallery__grid">
          {items.map((item, index) => (
            <article
              key={item.key}
              className={`admin-gallery__item${isImage && index === 0 ? " is-cover" : ""}`}
            >
              <div className="admin-gallery__preview">
                {isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.url} alt="" />
                ) : (
                  <video src={item.url} muted preload="metadata" />
                )}
              </div>
              <p className="admin-gallery__name" title={item.originalName || item.url}>
                {item.originalName || item.url}
              </p>
              <div className="admin-gallery__tools">
                <button type="button" disabled={index === 0} onClick={() => onMove(index, -1)}>
                  Левее
                </button>
                <button
                  type="button"
                  disabled={index === items.length - 1}
                  onClick={() => onMove(index, 1)}
                >
                  Правее
                </button>
                {isImage && index === 0 ? (
                  <span className="admin-gallery__cover">Обложка</span>
                ) : null}
                {isImage && index > 0 && onCover ? (
                  <button type="button" onClick={() => onCover(index)}>
                    Обложка
                  </button>
                ) : null}
                <button type="button" onClick={() => onRemove(item.key)}>
                  Убрать
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="admin-field-hint">{isImage ? "В галерее пока нет фото." : "Видео пока нет."}</p>
      )}
    </div>
  );
}
