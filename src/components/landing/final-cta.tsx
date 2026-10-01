import { ArrowRight, ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";

type ProofItem = [title: string, description: string, linkLabel: string, href: string];

export async function FinalCta() {
  const t = await getTranslations("landing.final");
  const proofs = t.raw("proofs") as ProofItem[];

  return (
    <section className="mk-final">
      <div className="mk-final-grid">
        <div className="mk-final-copy">
          <p>{t("eyebrow")}</p>
          <h2>{t("title")}</h2>
          <span>{t("sub")}</span>
          <Link href="/sign-up" className="mk-route-button mk-route-button-primary">
            {t("primary")} <ArrowRight aria-hidden />
          </Link>
        </div>
        <div className="mk-final-proofs" data-motion="final-proofs">
          <div className="mk-final-proofs-head">
            <p>{t("proofsTitle")}</p>
            <span>{t("proofsSub")}</span>
            <i data-motion="final-proofs-line" aria-hidden />
          </div>
          <div className="mk-final-proofs-grid">
            {proofs.map(([title, description, linkLabel, href], index) => (
              <Link key={title} href={href} className="mk-final-proof">
                <span className="mk-final-proof-index">{String(index + 1).padStart(2, "0")}</span>
                <strong>{title}</strong>
                <p>{description}</p>
                <span className="mk-final-proof-cta">
                  {linkLabel}
                  <ArrowUpRight aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
