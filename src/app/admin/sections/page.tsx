import { getSettings, getSiteInfo } from "@/lib/catalog";
import { getHomeSections } from "@/lib/home-sections";
import { SectionsAdminClient } from "./SectionsAdminClient";

export default async function AdminSectionsPage() {
  const [sections, site, settings] = await Promise.all([
    getHomeSections(),
    getSiteInfo(),
    getSettings(),
  ]);

  return (
    <SectionsAdminClient
      sections={sections}
      contacts={{
        phone: settings.phone || site.phone,
        email: settings.email || site.email,
        cities: settings.cities || site.cities,
      }}
    />
  );
}
