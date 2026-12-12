import { unstable_noStore as noStore } from "next/cache";
import { SITE } from "@/lib/content";
import { prisma } from "@/lib/prisma";

export const HOME_SECTIONS_KEY = "homeSections";

export type HomeFact = { label: string; value: string };

export type HomeSectionsConfig = {
  companyVideo: {
    kicker: string;
    title: string;
    facts: HomeFact[];
  };
  consult: {
    kicker: string;
    title: string;
    text: string;
    catalogCta: string;
  };
  advantages: {
    kicker: string;
    title: string;
    lead: string;
  };
  faq: {
    kicker: string;
    title: string;
    lead: string;
    cta: string;
  };
  categories: {
    kicker: string;
    title: string;
    lead: string;
    cta: string;
  };
  catalogCta: {
    title: string;
    text: string;
    cta: string;
    href: string;
  };
  promoSlider: {
    heading: string;
  };
};

export const DEFAULT_HOME_SECTIONS: HomeSectionsConfig = {
  companyVideo: {
    kicker: "О компании",
    title: "Знакомимся ближе",
    facts: [
      { label: "Офисы", value: "" },
      { label: "Доставка", value: "Россия, СНГ и Китай" },
      { label: "Сервис", value: "Обучение и ремонт" },
    ],
  },
  consult: {
    kicker: "Свяжитесь с нами",
    title:
      "Оставьте заявку\n— подготовим лучшее\nкоммерческое предложение\nпод ваши цели",
    text: "Менеджер ответит в ближайшее время и подберёт аппарат под задачи вашего салона или клиники.",
    catalogCta: "Смотреть каталог →",
  },
  advantages: {
    kicker: "Преимущества компании",
    title: "Почему выбирают {name}",
    lead: "Сервис, обучение и условия сотрудничества — всё, что нужно, чтобы оборудование работало на результат с первого дня.",
  },
  faq: {
    kicker: "FAQ",
    title: "Частые вопросы",
    lead: "Коротко о выборе оборудования, работе с дистрибьютором и сервисе после покупки. Если не нашли ответ — напишите нам, подскажем по вашей задаче.",
    cta: "Задать вопрос",
  },
  categories: {
    kicker: "Каталог",
    title: "Категории аппаратов",
    lead: "Выберите направление — от эпиляции и SMAS до RF и комбайнов для лица и тела.",
    cta: "Весь каталог",
  },
  catalogCta: {
    title: "Аппараты для косметологии",
    text: "Более 1000 специалистов уже выбрали нас. Присоединяйтесь к успеху!",
    cta: "Перейти в каталог",
    href: "/catalog",
  },
  promoSlider: {
    heading: "Специальные предложения",
  },
};

function asString(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function asFacts(value: unknown, fallback: HomeFact[]): HomeFact[] {
  if (!Array.isArray(value) || !value.length) return fallback;
  return value.map((item, index) => {
    const base = fallback[index] || { label: "", value: "" };
    if (!item || typeof item !== "object") return base;
    const row = item as Record<string, unknown>;
    return {
      label: asString(row.label, base.label),
      value: asString(row.value, base.value),
    };
  });
}

export function parseHomeSections(raw?: string | null): HomeSectionsConfig {
  if (!raw?.trim()) return structuredClone(DEFAULT_HOME_SECTIONS);
  try {
    const data = JSON.parse(raw) as Partial<HomeSectionsConfig>;
    const d = DEFAULT_HOME_SECTIONS;
    return {
      companyVideo: {
        kicker: asString(data.companyVideo?.kicker, d.companyVideo.kicker),
        title: asString(data.companyVideo?.title, d.companyVideo.title),
        facts: asFacts(data.companyVideo?.facts, d.companyVideo.facts),
      },
      consult: {
        kicker: asString(data.consult?.kicker, d.consult.kicker),
        title: asString(data.consult?.title, d.consult.title),
        text: asString(data.consult?.text, d.consult.text),
        catalogCta: asString(data.consult?.catalogCta, d.consult.catalogCta),
      },
      advantages: {
        kicker: asString(data.advantages?.kicker, d.advantages.kicker),
        title: asString(data.advantages?.title, d.advantages.title),
        lead: asString(data.advantages?.lead, d.advantages.lead),
      },
      faq: {
        kicker: asString(data.faq?.kicker, d.faq.kicker),
        title: asString(data.faq?.title, d.faq.title),
        lead: asString(data.faq?.lead, d.faq.lead),
        cta: asString(data.faq?.cta, d.faq.cta),
      },
      categories: {
        kicker: asString(data.categories?.kicker, d.categories.kicker),
        title: asString(data.categories?.title, d.categories.title),
        lead: asString(data.categories?.lead, d.categories.lead),
        cta: asString(data.categories?.cta, d.categories.cta),
      },
      catalogCta: {
        title: asString(data.catalogCta?.title, d.catalogCta.title),
        text: asString(data.catalogCta?.text, d.catalogCta.text),
        cta: asString(data.catalogCta?.cta, d.catalogCta.cta),
        href: asString(data.catalogCta?.href, d.catalogCta.href),
      },
      promoSlider: {
        heading: asString(data.promoSlider?.heading, d.promoSlider.heading),
      },
    };
  } catch {
    return structuredClone(DEFAULT_HOME_SECTIONS);
  }
}

export async function getHomeSections(): Promise<HomeSectionsConfig> {
  noStore();
  try {
    const row = await prisma.siteSetting.findUnique({
      where: { key: HOME_SECTIONS_KEY },
    });
    return parseHomeSections(row?.value);
  } catch {
    return structuredClone(DEFAULT_HOME_SECTIONS);
  }
}

export function resolveAdvantageTitle(template: string, name = SITE.name) {
  return template.replaceAll("{name}", name);
}

export function resolveCompanyFacts(
  facts: HomeFact[],
  cities: string,
): HomeFact[] {
  return facts.map((fact) => ({
    label: fact.label,
    value: fact.value.trim() ? fact.value : cities,
  }));
}
