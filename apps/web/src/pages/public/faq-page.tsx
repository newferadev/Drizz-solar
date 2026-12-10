import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Search, X } from "lucide-react";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { PageHero, CtaBand } from "@/components/site/page-hero";
import { FAQS, whatsappLink } from "@/lib/content";
import { cn } from "@/lib/utils";

const categories = ["All", ...Array.from(new Set(FAQS.map((faq) => faq.category)))];

export function FaqPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return FAQS.filter((faq) => {
      const matchesCategory = category === "All" || faq.category === category;
      const matchesSearch = !search || `${faq.question} ${faq.answer} ${faq.category}`.toLowerCase().includes(search);
      return matchesCategory && matchesSearch;
    });
  }, [query, category]);

  return (
    <>
      <PageHero
        eyebrow="Your questions"
        title={<>Ask your question. We go answer straight.</>}
        description="Sizing, battery, cost, installation and warranty — the things people ask before they commit."
      >
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a question, e.g. battery runtime"
            className="h-12 w-full rounded-full border border-line bg-white pl-11 pr-10 text-sm outline-none transition focus:border-brand-700 focus:ring-4 focus:ring-brand-900/5"
            aria-label="Search FAQs"
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-paper" aria-label="Clear search">
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </PageHero>
      <section className="page-shell section-pad">
        <div className="grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-16">
          <aside>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Categories</p>
            <div className="mt-4 flex gap-2 overflow-x-auto hide-scrollbar lg:flex-col">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-2 text-left text-xs font-semibold transition lg:rounded-lg",
                    category === item ? "bg-brand-900 text-white" : "bg-white text-muted ring-1 ring-line hover:text-ink lg:bg-transparent lg:ring-0",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="mt-8 hidden rounded-2xl border border-line bg-canvas p-4 lg:block">
              <p className="text-xs font-bold">Still stuck?</p>
              <p className="mt-1.5 text-[11px] leading-5 text-muted">Ask a real person. We will explain, not pressure you.</p>
              <a href={whatsappLink()} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-800">
                WhatsApp us <ArrowRight className="h-3 w-3" />
              </a>
            </div>
          </aside>
          <div>
            <div className="flex items-center justify-between border-b border-line pb-4">
              <p className="text-xs text-muted">{filtered.length} {filtered.length === 1 ? "answer" : "answers"}{category !== "All" ? ` in ${category}` : ""}</p>
              {query ? <button type="button" onClick={() => setQuery("")} className="text-[11px] font-semibold text-brand-700">Clear search</button> : null}
            </div>
            {filtered.length ? (
              <Accordion items={filtered.map(({ question, answer }) => ({ question, answer }))} />
            ) : (
              <div className="py-16 text-center">
                <p className="font-display text-xl font-semibold">No match for “{query}”.</p>
                <p className="mt-2 text-sm text-muted">Try a simpler word, or send the question to our team.</p>
                <Link to="/contact" className="mt-5 inline-block"><Button size="sm">Ask us directly</Button></Link>
              </div>
            )}
            <div className="mt-8 rounded-2xl border border-line bg-canvas p-5 lg:hidden">
              <p className="text-sm font-bold">Still stuck?</p>
              <p className="mt-1 text-xs leading-6 text-muted">Ask a real person. We will explain, not pressure you.</p>
              <a href={whatsappLink()} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-brand-800">WhatsApp us <ArrowRight className="h-3 w-3" /></a>
            </div>
          </div>
        </div>
      </section>
      <CtaBand title="Question wey we never answer?" description="Send it. We go answer direct — even when the answer be “e depend on the site.”" />
    </>
  );
}
