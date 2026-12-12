"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { saveHomeSectionsContent } from "@/actions/admin";
import type { HomeSectionsConfig } from "@/lib/home-sections";

type Contacts = { phone: string; email: string; cities: string };

export function SectionsAdminClient({
  sections: initial,
  contacts: initialContacts,
}: {
  sections: HomeSectionsConfig;
  contacts: Contacts;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setMessage(null);
    const fd = new FormData(e.currentTarget);

    const facts = [0, 1, 2].map((index) => ({
      label: String(fd.get(`factLabel${index}`) || ""),
      value: String(fd.get(`factValue${index}`) || ""),
    }));

    await saveHomeSectionsContent({
      phone: String(fd.get("phone") || ""),
      email: String(fd.get("email") || ""),
      cities: String(fd.get("cities") || ""),
      sections: {
        companyVideo: {
          kicker: String(fd.get("companyKicker") || ""),
          title: String(fd.get("companyTitle") || ""),
          facts,
        },
        consult: {
          kicker: String(fd.get("consultKicker") || ""),
          title: String(fd.get("consultTitle") || ""),
          text: String(fd.get("consultText") || ""),
          catalogCta: String(fd.get("consultCatalogCta") || ""),
        },
        advantages: {
          kicker: String(fd.get("advantagesKicker") || ""),
          title: String(fd.get("advantagesTitle") || ""),
          lead: String(fd.get("advantagesLead") || ""),
        },
        faq: {
          kicker: String(fd.get("faqKicker") || ""),
          title: String(fd.get("faqTitle") || ""),
          lead: String(fd.get("faqLead") || ""),
          cta: String(fd.get("faqCta") || ""),
        },
        categories: {
          kicker: String(fd.get("categoriesKicker") || ""),
          title: String(fd.get("categoriesTitle") || ""),
          lead: String(fd.get("categoriesLead") || ""),
          cta: String(fd.get("categoriesCta") || ""),
        },
        catalogCta: {
          title: String(fd.get("catalogCtaTitle") || ""),
          text: String(fd.get("catalogCtaText") || ""),
          cta: String(fd.get("catalogCtaButton") || ""),
          href: String(fd.get("catalogCtaHref") || ""),
        },
        promoSlider: {
          heading: String(fd.get("promoSliderHeading") || ""),
        },
      },
    });

    setPending(false);
    setMessage("Тексты блоков сохранены");
    router.refresh();
  }

  return (
    <div className="admin-page">
      <header className="admin-page__head">
        <div>
          <p className="admin-page__kicker">Главная страница</p>
          <h1 className="admin-page__title">Тексты блоков</h1>
          <p className="admin-page__lead">
            Заголовки и тексты секций главной. Списки FAQ, преимуществ, промо и категорий —
            в соседних разделах.
          </p>
        </div>
        <div className="admin-page__actions">
          <Link href="/admin/faq" className="btn-outline">
            FAQ
          </Link>
          <Link href="/admin/advantages" className="btn-outline">
            Преимущества
          </Link>
          <Link href="/admin/promos" className="btn-outline">
            Промо
          </Link>
          <Link href="/admin/slides" className="btn-outline">
            Слайды
          </Link>
        </div>
      </header>

      {message ? <p className="admin-toast">{message}</p> : null}

      <form onSubmit={onSubmit} className="admin-settings-main">
        <section className="admin-settings-card">
          <div className="admin-settings-card__head">
            <p className="admin-settings-card__eyebrow">О компании</p>
            <h2 className="admin-settings-card__title">Факты и заголовок блока</h2>
          </div>
          <div className="admin-modal-form__row">
            <label className="admin-field">
              <span>Подпись</span>
              <input
                name="companyKicker"
                className="input-field"
                defaultValue={initial.companyVideo.kicker}
              />
            </label>
            <label className="admin-field">
              <span>Заголовок</span>
              <input
                name="companyTitle"
                className="input-field"
                defaultValue={initial.companyVideo.title}
              />
            </label>
          </div>
          {initial.companyVideo.facts.map((fact, index) => (
            <div key={index} className="admin-modal-form__row">
              <label className="admin-field">
                <span>Факт {index + 1}: подпись</span>
                <input
                  name={`factLabel${index}`}
                  className="input-field"
                  defaultValue={fact.label}
                />
              </label>
              <label className="admin-field">
                <span>
                  Значение
                  {index === 0 ? " (пусто = города из контактов)" : ""}
                </span>
                <input
                  name={`factValue${index}`}
                  className="input-field"
                  defaultValue={fact.value}
                  placeholder={index === 0 ? "Москва и Санкт-Петербург" : undefined}
                />
              </label>
            </div>
          ))}
        </section>

        <section className="admin-settings-card">
          <div className="admin-settings-card__head">
            <p className="admin-settings-card__eyebrow">Консультация</p>
            <h2 className="admin-settings-card__title">Блок «Свяжитесь с нами»</h2>
          </div>
          <div className="admin-modal-form__row">
            <label className="admin-field">
              <span>Подпись</span>
              <input
                name="consultKicker"
                className="input-field"
                defaultValue={initial.consult.kicker}
              />
            </label>
            <label className="admin-field">
              <span>Ссылка на каталог</span>
              <input
                name="consultCatalogCta"
                className="input-field"
                defaultValue={initial.consult.catalogCta}
              />
            </label>
          </div>
          <label className="admin-field">
            <span>Заголовок (каждая строка — отдельная строка на сайте)</span>
            <textarea
              name="consultTitle"
              className="input-field"
              rows={4}
              defaultValue={initial.consult.title}
            />
          </label>
          <label className="admin-field">
            <span>Текст</span>
            <textarea
              name="consultText"
              className="input-field"
              rows={3}
              defaultValue={initial.consult.text}
            />
          </label>
          <div className="admin-modal-form__row">
            <label className="admin-field">
              <span>Телефон</span>
              <input
                name="phone"
                className="input-field"
                defaultValue={initialContacts.phone}
              />
            </label>
            <label className="admin-field">
              <span>Email</span>
              <input
                name="email"
                className="input-field"
                defaultValue={initialContacts.email}
              />
            </label>
          </div>
          <label className="admin-field">
            <span>Города</span>
            <input
              name="cities"
              className="input-field"
              defaultValue={initialContacts.cities}
            />
          </label>
        </section>

        <section className="admin-settings-card">
          <div className="admin-settings-card__head">
            <p className="admin-settings-card__eyebrow">Преимущества</p>
            <h2 className="admin-settings-card__title">Заголовок секции</h2>
            <p className="admin-settings-card__text">
              Карточки преимуществ редактируются в{" "}
              <Link href="/admin/advantages">Преимущества</Link>. В заголовке можно{" "}
              <code>{"{name}"}</code> — подставится SEVENS.
            </p>
          </div>
          <div className="admin-modal-form__row">
            <label className="admin-field">
              <span>Подпись</span>
              <input
                name="advantagesKicker"
                className="input-field"
                defaultValue={initial.advantages.kicker}
              />
            </label>
            <label className="admin-field">
              <span>Заголовок</span>
              <input
                name="advantagesTitle"
                className="input-field"
                defaultValue={initial.advantages.title}
              />
            </label>
          </div>
          <label className="admin-field">
            <span>Описание</span>
            <textarea
              name="advantagesLead"
              className="input-field"
              rows={3}
              defaultValue={initial.advantages.lead}
            />
          </label>
        </section>

        <section className="admin-settings-card">
          <div className="admin-settings-card__head">
            <p className="admin-settings-card__eyebrow">FAQ</p>
            <h2 className="admin-settings-card__title">Заголовок секции</h2>
            <p className="admin-settings-card__text">
              Вопросы и ответы — в <Link href="/admin/faq">FAQ</Link>.
            </p>
          </div>
          <div className="admin-modal-form__row">
            <label className="admin-field">
              <span>Подпись</span>
              <input
                name="faqKicker"
                className="input-field"
                defaultValue={initial.faq.kicker}
              />
            </label>
            <label className="admin-field">
              <span>Заголовок</span>
              <input
                name="faqTitle"
                className="input-field"
                defaultValue={initial.faq.title}
              />
            </label>
          </div>
          <label className="admin-field">
            <span>Описание</span>
            <textarea
              name="faqLead"
              className="input-field"
              rows={3}
              defaultValue={initial.faq.lead}
            />
          </label>
          <label className="admin-field">
            <span>Текст кнопки</span>
            <input
              name="faqCta"
              className="input-field"
              defaultValue={initial.faq.cta}
            />
          </label>
        </section>

        <section className="admin-settings-card">
          <div className="admin-settings-card__head">
            <p className="admin-settings-card__eyebrow">Каталог</p>
            <h2 className="admin-settings-card__title">Категории на главной</h2>
            <p className="admin-settings-card__text">
              Список категорий — в <Link href="/admin/categories">Категории</Link>.
            </p>
          </div>
          <div className="admin-modal-form__row">
            <label className="admin-field">
              <span>Подпись</span>
              <input
                name="categoriesKicker"
                className="input-field"
                defaultValue={initial.categories.kicker}
              />
            </label>
            <label className="admin-field">
              <span>Заголовок</span>
              <input
                name="categoriesTitle"
                className="input-field"
                defaultValue={initial.categories.title}
              />
            </label>
          </div>
          <label className="admin-field">
            <span>Описание</span>
            <textarea
              name="categoriesLead"
              className="input-field"
              rows={3}
              defaultValue={initial.categories.lead}
            />
          </label>
          <label className="admin-field">
            <span>Текст кнопки</span>
            <input
              name="categoriesCta"
              className="input-field"
              defaultValue={initial.categories.cta}
            />
          </label>
        </section>

        <section className="admin-settings-card">
          <div className="admin-settings-card__head">
            <p className="admin-settings-card__eyebrow">CTA</p>
            <h2 className="admin-settings-card__title">Баннер «В каталог»</h2>
          </div>
          <label className="admin-field">
            <span>Заголовок</span>
            <input
              name="catalogCtaTitle"
              className="input-field"
              defaultValue={initial.catalogCta.title}
            />
          </label>
          <label className="admin-field">
            <span>Текст</span>
            <textarea
              name="catalogCtaText"
              className="input-field"
              rows={2}
              defaultValue={initial.catalogCta.text}
            />
          </label>
          <div className="admin-modal-form__row">
            <label className="admin-field">
              <span>Кнопка</span>
              <input
                name="catalogCtaButton"
                className="input-field"
                defaultValue={initial.catalogCta.cta}
              />
            </label>
            <label className="admin-field">
              <span>Ссылка</span>
              <input
                name="catalogCtaHref"
                className="input-field"
                defaultValue={initial.catalogCta.href}
              />
            </label>
          </div>
        </section>

        <section className="admin-settings-card">
          <div className="admin-settings-card__head">
            <p className="admin-settings-card__eyebrow">Слайдер</p>
            <h2 className="admin-settings-card__title">Специальные предложения</h2>
            <p className="admin-settings-card__text">
              Карточки слайдера — в <Link href="/admin/slides">Слайды</Link>. Промо-баннеры —
              в <Link href="/admin/promos">Промо</Link>.
            </p>
          </div>
          <label className="admin-field">
            <span>Заголовок секции</span>
            <input
              name="promoSliderHeading"
              className="input-field"
              defaultValue={initial.promoSlider.heading}
            />
          </label>
        </section>

        <div className="admin-page__actions" style={{ justifyContent: "flex-start" }}>
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? "Сохранение..." : "Сохранить тексты"}
          </button>
        </div>
      </form>
    </div>
  );
}
