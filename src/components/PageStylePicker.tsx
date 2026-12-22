import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import {
  DEFAULT_PAGE_STYLE,
  PAGE_STYLES,
  notebookPreferenceQueryOptions,
  savePageStyle,
  type PageStyle,
} from "@/lib/notebook-preferences";

const LABELS: Record<PageStyle, string> = {
  academic: "Academic",
  vintage: "Vintage",
  "old-fashioned": "Old-fashioned",
};

export function PageStylePicker() {
  const queryClient = useQueryClient();
  const { data } = useQuery(notebookPreferenceQueryOptions);
  const selected = data?.page_style ?? DEFAULT_PAGE_STYLE;

  const mutation = useMutation({
    mutationFn: savePageStyle,
    onSuccess: (preference) => {
      queryClient.setQueryData(notebookPreferenceQueryOptions.queryKey, preference);
    },
    onError: () => toast.error("Could not save your page style."),
  });

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={t("Page style")}>
      <span className="mr-1 text-xs text-muted-foreground">
        {t("Page style")}
      </span>
      {PAGE_STYLES.map((style) => (
        <button
          key={style}
          type="button"
          aria-pressed={selected === style}
          disabled={mutation.isPending}
          onClick={() => mutation.mutate(style)}
          className={
            selected === style
              ? "rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-primary-foreground"
              : "rounded-full bg-secondary text-muted-foreground hover:text-foreground"
          }
        >
          {LABELS[style]}
        </button>
      ))}
    </div>
  );
}
