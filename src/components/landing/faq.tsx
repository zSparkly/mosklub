import { getTranslations } from "next-intl/server";

import { FaqAccordion } from "./faq-accordion";

export async function Faq() {
  const t = await getTranslations("landing.faq");
  const items = t.raw("items") as Array<[string, string]>;

  return (
    <section id="faq" className="mk-section mk-faq">
      <div className="mk-faq-intro">
        <p className="mk-section-index">{t("eyebrow")}</p>
        <h2>
          {t("title")} <span className="text-ink-muted">{t("titleSecondLine")}</span>
        </h2>
        <p>{t("sub")}</p>
      </div>
      <div className="mk-faq-list">
        <FaqAccordion items={items.map(([q, a]) => ({ q, a }))} defaultOpen={0} itemClassName="mk-faq-item border border-line" />
      </div>
    </section>
  );
}
