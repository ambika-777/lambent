import { Link } from "@tanstack/react-router";
import { formatEntryDate } from "@/lib/entries";
import { t } from "@/lib/i18n";
import type { PublicReading } from "@/lib/entries";

export function PublicReadingCard({ reading }: { reading: PublicReading }) {
  return (
    <article className="group flex h-full flex-col justify-between rounded-lg border border-border/80 bg-card p-5 transition-colors hover:border-primary/40">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1">
            <span className="text-[11px] uppercase text-muted-foreground">
              {t("Reading")}
            </span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] uppercase text-secondary-foreground">
              {t("Public")}
            </span>
          </div>
        </div>

        <Link to="/entry/$id" params={{ id: reading.entry_id }} className="mt-3 block">
          <h3 className="text-2xl font-medium text-foreground group-hover:text-primary">
            {reading.title}
          </h3>
          {reading.poet && (
            <p className="mt-1.5 text-sm text-muted-foreground">
              — {reading.poet}
            </p>
          )}
        </Link>
        <p className="mt-3 text-[11px] uppercase text-muted-foreground">
          {formatEntryDate(reading.published_at)}
        </p>
      </div>
    </article>
  );
}
