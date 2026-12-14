"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteProduct, saveProduct } from "@/actions/admin";
import { RichTextEditor } from "@/components/RichTextEditor";
import {
  MAX_GALLERY_IMAGES,
  MAX_GALLERY_VIDEOS,
  kindFromUrl,
  sanitizeMediaUrl,
  type ProductMediaKind,
} from "@/lib/product-media";
import { plainTextFromHtml, sanitizeRichHtml } from "@/lib/sanitize-html";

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
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fall through to a non-crypto key
  }
  return `key-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function initialMedia(product?: Product): DraftMedia[] {
  // Keys must be stable across server and client renders to avoid hydration
  // mismatch. Media URLs are unique within a product, so use the URL as the key.
  const withStableKey = (item: Omit<DraftMedia, "key">) => ({
    ...item,
    key: `media-${item.url}`,
  });
  if (product?.media?.length) {
    return product.media.map(withStableKey);
  }
  if (product?.imageUrl) {
    return [withStableKey({ url: product.imageUrl, kind: "IMAGE", mimeType: "", originalName: "" })];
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
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [slugLocked, setSlugLocked] = useState(isEdit);
  const [mediaLink, setMediaLink] = useState("");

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

  const coverUrl = media.find((item) => item.kind === "IMAGE")?.url || "";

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
        description: sanitizeRichHtml(description),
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

  function addMedia(item: Omit<DraftMedia, "key">): string | null {
    let error: string | null = null;
    setMedia((current) => {
      if (current.some((entry) => entry.url === item.url)) {
        error = "Этот файл уже добавлен";
        return current;
      }
      const images = current.filter((entry) => entry.kind === "IMAGE").length;
      const videoCount = current.filter((entry) => entry.kind === "VIDEO").length;
      if (item.kind === "IMAGE" && images >= MAX_GALLERY_IMAGES) {
        error = `Не больше ${MAX_GALLERY_IMAGES} фото`;
        return current;
      }
      if (item.kind === "VIDEO" && videoCount >= MAX_GALLERY_VIDEOS) {
        error = `Не больше ${MAX_GALLERY_VIDEOS} видео`;
        return current;
      }
      return [...current, { ...item, key: draftKey() }];
    });
    return error;
  }

  function reorderMedia(from: number, to: number) {
    setMedia((current) => {
      if (from === to || from < 0 || to < 0 || from >= current.length || to >= current.length) {
        return current;
      }
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  function setMediaPosition(key: string, position: number) {
    setMedia((current) => {
      const from = current.findIndex((item) => item.key === key);
      if (from < 0) return current;
      const to = Math.min(Math.max(Math.round(position) - 1, 0), current.length - 1);
      if (from === to) return current;
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  function removeMedia(key: string) {
    setMedia((current) => current.filter((item) => item.key !== key));
  }

  function addByLink(raw: string) {
    const url = sanitizeMediaUrl(raw);
    const detected = url ? kindFromUrl(url) : null;
    if (!url || !detected) {
      setError("Нужна ссылка на изображение или видео");
      return;
    }
    setError(null);
    const addError = addMedia({ url, kind: detected, mimeType: "", originalName: "" });
    if (addError) {
      setError(addError);
      return;
    }
    setMediaLink("");
  }

  async function onUploadFiles(fileList: FileList | File[]) {
    const files = [...fileList];
    if (!files.length) return;
    setUploading(true);
    setError(null);
    setMessage(null);
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      setUploadProgress(`Загрузка ${index + 1} из ${files.length}: ${file.name || "файл"}`);
      const fd = new FormData();
      fd.set("file", file);
      try {
        const response = await fetch("/api/admin/product-media", {
          method: "POST",
          body: fd,
          credentials: "same-origin",
        });
        const raw = await response.text();
        let res: {
          ok: boolean;
          error?: string;
          url?: string;
          kind?: ProductMediaKind;
          mimeType?: string;
          originalName?: string;
        };
        try {
          res = JSON.parse(raw) as typeof res;
        } catch {
          setError(
            response.status === 413 || response.status === 400
              ? "Файл слишком большой или отклонён сервером. Для JPG с телефона сожмите фото или выберите меньший размер"
              : "Сервер не принял загрузку. Попробуйте ещё раз или другой JPG/PNG",
          );
          break;
        }
        if (!response.ok || !res.ok || !res.url || !res.kind) {
          setError(res.error || "Ошибка загрузки");
          break;
        }
        const addError = addMedia({
          url: res.url,
          kind: res.kind,
          mimeType: res.mimeType || "",
          originalName: res.originalName || file.name || "",
        });
        if (addError) {
          setError(addError);
          break;
        }
      } catch {
        setError("Сеть оборвала загрузку. Проверьте соединение и размер JPG");
        break;
      }
    }
    setUploading(false);
    setUploadProgress(null);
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

            <div className="admin-field">
              <span>
                Полное описание
                <em className="admin-product-edit__counter">
                  {plainTextFromHtml(description).length}
                </em>
              </span>
              <RichTextEditor
                value={description}
                onChange={setDescription}
                placeholder="Подробности для страницы товара: возможности, комплектация, для кого подходит"
              />
              <p className="admin-field-hint">
                Полужирный, курсив, цвет, размер, списки, выравнивание и ссылки. Выбор шрифта
                недоступен — используется шрифт сайта.
              </p>
            </div>
          </section>

          <section className="admin-settings-card">
            <div className="admin-settings-card__head">
              <p className="admin-settings-card__eyebrow">Галерея</p>
              <h2 className="admin-settings-card__title">Фото и видео</h2>
            </div>
            <p className="admin-field-hint">
              Один список: фото и видео в любом порядке. Номер задаёт позицию, перетаскивание —
              тоже. Первое фото в списке — обложка в каталоге. До {MAX_GALLERY_IMAGES} фото и{" "}
              {MAX_GALLERY_VIDEOS} видео.
            </p>
            <UnifiedMediaEditor
              items={media}
              busy={uploading}
              progress={uploadProgress}
              link={mediaLink}
              onLink={setMediaLink}
              onUpload={onUploadFiles}
              onReorder={reorderMedia}
              onSetPosition={setMediaPosition}
              onRemove={removeMedia}
              onAddLink={() => addByLink(mediaLink)}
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

function UnifiedMediaEditor({
  items,
  busy,
  progress,
  link,
  onLink,
  onUpload,
  onReorder,
  onSetPosition,
  onRemove,
  onAddLink,
}: {
  items: DraftMedia[];
  busy: boolean;
  progress: string | null;
  link: string;
  onLink: (value: string) => void;
  onUpload: (files: FileList | File[]) => void;
  onReorder: (from: number, to: number) => void;
  onSetPosition: (key: string, position: number) => void;
  onRemove: (key: string) => void;
  onAddLink: () => void;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const firstImageKey = items.find((item) => item.kind === "IMAGE")?.key;

  return (
    <div className="admin-gallery">
      <div
        className={`admin-product-drop${busy ? " is-busy" : ""}`}
        onDragOver={(e) => {
          const types = Array.from(e.dataTransfer.types || []);
          if (types.includes("Files") || types.includes("files")) e.preventDefault();
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (!e.dataTransfer.files?.length) return;
          onUpload(e.dataTransfer.files);
        }}
      >
        <div className="admin-product-drop__empty">
          <strong>Перетащите фото или видео сюда</strong>
          <span>
            {progress ||
              "Можно сразу несколько · JPG/JPEG, PNG, WebP, HEIC, MP4 и другие · фото до 25 МБ"}
          </span>
        </div>
      </div>

      <div className="admin-gallery__add">
        <label className="admin-field">
          <span>Файлы</span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/jpg,image/pjpeg,image/png,image/webp,image/gif,image/*,video/*,.jpg,.jpeg,.jpe,.jfif,.png,.webp,.gif,.heic,.heif,.bmp,.tif,.tiff,.jxl,.avif,.mkv,.avi,.mov,.wmv,.flv,.mpeg,.mpg,.3gp,.ts,.mts"
            disabled={busy}
            onChange={(e) => {
              if (e.target.files?.length) onUpload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <div className="admin-gallery__link">
          <label className="admin-field">
            <span>Или ссылка на файл</span>
            <input
              className="input-field"
              value={link}
              onChange={(e) => onLink(e.target.value)}
              placeholder="/products/example.webp или https://.../video.mp4"
            />
          </label>
          <button type="button" className="btn-outline admin-gallery__link-btn" onClick={onAddLink}>
            Добавить
          </button>
        </div>
      </div>

      {items.length ? (
        <div className="admin-gallery__grid">
          {items.map((item, index) => {
            const isCover = item.key === firstImageKey;
            return (
              <article
                key={item.key}
                className={`admin-gallery__item${isCover ? " is-cover" : ""}${
                  overIndex === index ? " is-drop-target" : ""
                }${dragIndex === index ? " is-dragging" : ""}`}
                draggable
                onDragStart={(e) => {
                  setDragIndex(index);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(index));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (overIndex !== index) setOverIndex(index);
                }}
                onDragLeave={() => {
                  if (overIndex === index) setOverIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = Number(e.dataTransfer.getData("text/plain"));
                  if (Number.isFinite(from)) onReorder(from, index);
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setOverIndex(null);
                }}
              >
                <div className="admin-gallery__top">
                  <label className="admin-gallery__number">
                    <span>№</span>
                    <input
                      type="number"
                      min={1}
                      max={items.length}
                      value={index + 1}
                      onChange={(e) => onSetPosition(item.key, Number(e.target.value))}
                    />
                  </label>
                  <span className="admin-gallery__kind">
                    {item.kind === "IMAGE" ? "Фото" : "Видео"}
                  </span>
                  {isCover ? <span className="admin-gallery__cover">Обложка</span> : null}
                </div>
                <div className="admin-gallery__preview">
                  {item.kind === "IMAGE" ? (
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
                  <span className="admin-gallery__drag-hint">Перетащите</span>
                  <button type="button" onClick={() => onRemove(item.key)}>
                    Убрать
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="admin-field-hint">В галерее пока нет файлов.</p>
      )}
    </div>
  );
}
