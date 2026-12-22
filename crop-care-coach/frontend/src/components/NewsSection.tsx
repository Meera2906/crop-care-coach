import { useState } from "react";
import type { AgriArticle } from "../lib/agriNews";
import { ArrowRightIcon } from "./Icons";

interface NewsSectionProps {
  title: string;
  subtitle?: string;
  articles: AgriArticle[];
}

export function NewsSection({ title, subtitle, articles }: NewsSectionProps) {
  const [selected, setSelected] = useState<AgriArticle | null>(null);

  return (
    <>
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-ink">{title}</h2>
            {subtitle && <p className="text-xs text-ink/55 mt-0.5">{subtitle}</p>}
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-ink/45">
            Sample feed
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {articles.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => setSelected(article)}
              className="group text-left overflow-hidden rounded-2xl border border-sage-200 bg-white shadow-[0_2px_8px_rgba(25,34,27,0.04)] transition-all hover:border-leaf-400 hover:shadow-[0_6px_18px_rgba(25,34,27,0.08)] active:scale-[0.99] flex flex-col"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-sage-50">
                <img
                  src={article.image}
                  alt={article.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-0.5 font-display text-[10px] font-semibold text-leaf-700 shadow-xs backdrop-blur">
                  {article.category}
                </span>
              </div>

              <div className="flex-1 p-3.5 flex flex-col gap-2">
                <h3 className="font-display text-sm font-bold text-ink leading-snug line-clamp-2 group-hover:text-leaf-700 transition-colors">
                  {article.title}
                </h3>
                <p className="text-xs text-ink/60 leading-relaxed line-clamp-2">
                  {article.summary}
                </p>
                <div className="mt-auto pt-2 flex items-center justify-between text-[11px] text-ink/45">
                  <span className="tabular-nums">
                    {article.date} · {article.readTime}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-leaf-700">
                    Read
                    <ArrowRightIcon size={12} />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/50 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] w-full bg-sage-50">
              <img
                src={selected.image}
                alt={selected.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close article"
                className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/95 text-ink font-bold text-sm shadow-md hover:bg-white"
              >
                ×
              </button>
              <span className="absolute bottom-3 left-3 rounded-full bg-leaf-700 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                {selected.category}
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <h3 className="font-display text-lg font-bold text-ink leading-snug">
                  {selected.title}
                </h3>
                <p className="text-[11px] text-ink/50 mt-1 tabular-nums">
                  {selected.source} · {selected.date} · {selected.readTime}
                </p>
              </div>

              <div className="space-y-3 text-sm text-ink/80 leading-relaxed">
                {selected.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                className="btn-secondary w-full py-2.5 text-xs"
              >
                Close article
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
