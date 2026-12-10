import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Reveal } from "@/components/motion/reveal";
import { PageHero, CtaBand } from "@/components/site/page-hero";
import { apiGet } from "@/lib/api";
import { formatDate } from "@solar/shared";

interface ProjectCard {
  id: string;
  title: string;
  capacityKw: number | null;
  completedAt: string | null;
  city: string | null;
  state: string | null;
  propertyType: string | null;
  image: string | null;
  summary: string | null;
}

interface ProjectDetail extends Omit<ProjectCard, "image"> {
  description: string | null;
  images: Array<{ id: string; url: string; caption: string | null }>;
  equipment: Array<{ name: string; model: string | null; quantity: number }>;
}

const types = ["ALL", "RESIDENTIAL", "COMMERCIAL", "OFFICE"];
const capacities = [
  { label: "Any size", value: "" },
  { label: "Up to 3 kW", value: "0" },
  { label: "3–5 kW", value: "3" },
  { label: "5–10 kW", value: "5" },
  { label: "10–20 kW", value: "10" },
  { label: "20 kW+", value: "20" },
];

export function ProjectsPage() {
  const [type, setType] = useState("ALL");
  const [capacity, setCapacity] = useState("");
  const query = useQuery({
    queryKey: ["public-projects", type, capacity],
    queryFn: () => {
      const params = new URLSearchParams({ limit: "24" });
      if (type !== "ALL") params.set("type", type);
      if (capacity) params.set("capacity", capacity);
      return apiGet<ProjectCard[]>(`/public/projects?${params.toString()}`);
    },
  });

  return (
    <>
      <PageHero
        eyebrow="Our projects"
        title={<>Work wey we stand behind.</>}
        description="Only completed installations with customer permission dey here. We show the real system — not a stock photo with a made-up address."
      />
      <section className="page-shell section-pad">
        <div className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {types.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setType(item)}
                className={`rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wide transition ${type === item ? "border-brand-900 bg-brand-900 text-white" : "border-line bg-white text-muted hover:border-brand-900/25"}`}
              >
                {item === "ALL" ? "All types" : item.toLowerCase()}
              </button>
            ))}
          </div>
          <label className="text-[11px] font-semibold text-muted">
            Capacity{" "}
            <select value={capacity} onChange={(event) => setCapacity(event.target.value)} className="ml-1 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold text-ink outline-none focus:border-brand-700">
              {capacities.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        </div>

        {query.isLoading ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => <Skeleton key={item} className="h-80" />)}
          </div>
        ) : query.isError ? (
          <div className="mt-8"><ErrorState onRetry={() => query.refetch()} /></div>
        ) : query.data?.length ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {query.data.map((project, index) => (
              <Reveal key={project.id} delay={(index % 3) * 0.05}>
                <Link to={`/projects/${project.id}`} className="group block overflow-hidden rounded-2xl border border-line bg-canvas transition hover:-translate-y-1 hover:shadow-lift">
                  {project.image ? (
                    <img src={project.image} alt={project.title} className="h-60 w-full object-cover transition duration-500 group-hover:scale-[1.03]" loading="lazy" />
                  ) : (
                    <div className="flex h-60 items-center justify-center bg-brand-900/5"><Sun className="h-8 w-8 text-brand-700/40" /></div>
                  )}
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand-600">{project.propertyType ?? "Installation"}</p>
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                    <h2 className="mt-2 font-display text-lg font-semibold tracking-tight">{project.title}</h2>
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
                      <MapPin className="h-3 w-3" /> {project.city ?? "Lagos"}{project.capacityKw ? ` · ${project.capacityKw} kW` : ""}
                    </p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <EmptyState
              title="No published projects for this filter yet"
              description="Projects appear here only after completion and customer approval. Try another filter, or speak with us about work relevant to your property."
              actionLabel="Talk to our team"
              actionTo="/contact"
              icon={Sun}
            />
          </div>
        )}
      </section>
      <CtaBand title="Your place fit be next." description="Start with a load check or book a site inspection. We go show you exactly wetin the design include." />
    </>
  );
}

export function ProjectDetailPage() {
  const { id } = useParams();
  const query = useQuery({
    queryKey: ["public-project", id],
    queryFn: () => apiGet<ProjectDetail>(`/public/projects/${id}`),
    enabled: Boolean(id),
  });

  const mainImage = query.data?.images?.[0]?.url;
  const others = useMemo(() => query.data?.images?.slice(1) ?? [], [query.data]);

  if (query.isLoading) return <div className="page-shell py-20"><Skeleton className="h-[60vh]" /></div>;
  if (query.isError || !query.data) {
    return (
      <div className="page-shell flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="eyebrow">Project not available</p>
        <h1 className="display-md mt-4">We could not find that project.</h1>
        <Link to="/projects" className="mt-6"><Button><ArrowLeft className="h-4 w-4" /> Back to gallery</Button></Link>
      </div>
    );
  }
  const project = query.data;

  return (
    <>
      <PageHero
        eyebrow={project.propertyType ?? "Completed installation"}
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Projects", to: "/projects" }, { label: project.title }]}
        title={project.title}
        description={project.description ?? "A completed installation from our project record."}
      >
        <div className="flex flex-wrap gap-3">
          {project.capacityKw ? <span className="rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold">{project.capacityKw} kW system</span> : null}
          <span className="rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold">{project.city ?? "Lagos"}{project.state ? `, ${project.state}` : ""}</span>
          {project.completedAt ? <span className="rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold">Completed {formatDate(project.completedAt)}</span> : null}
        </div>
      </PageHero>
      <section className="page-shell section-pad">
        {mainImage ? (
          <div className="overflow-hidden rounded-3xl">
            <img src={mainImage} alt={project.title} className="max-h-[680px] w-full object-cover" />
          </div>
        ) : (
          <div className="flex h-72 items-center justify-center rounded-3xl bg-brand-900/5"><Sun className="h-10 w-10 text-brand-700/40" /></div>
        )}
        <div className="mt-10 grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight">The installation</h2>
            <p className="mt-4 text-sm leading-8 text-muted">{project.description ?? "Project notes will be added by the delivery team."}</p>
            {others.length ? (
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {others.map((image) => (
                  <figure key={image.id}>
                    <img src={image.url} alt={image.caption ?? project.title} className="aspect-[4/3] w-full rounded-2xl object-cover" loading="lazy" />
                    {image.caption ? <figcaption className="mt-2 text-[10px] text-muted">{image.caption}</figcaption> : null}
                  </figure>
                ))}
              </div>
            ) : null}
          </div>
          <aside>
            <div className="rounded-2xl border border-line bg-canvas p-6">
              <p className="eyebrow">Equipment record</p>
              {project.equipment.length ? (
                <ul className="mt-4 space-y-3">
                  {project.equipment.map((item) => (
                    <li key={`${item.name}-${item.model ?? ""}`} className="border-b border-line pb-3 text-xs last:border-0 last:pb-0">
                      <span className="font-semibold">{item.quantity} × {item.name}</span>
                      {item.model ? <span className="ml-1 text-muted">{item.model}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs leading-6 text-muted">Equipment details are being published for this project.</p>
              )}
              <Link to="/calculator" className="mt-6 block">
                <Button className="w-full" size="sm">Size a system like this <ArrowRight className="h-3.5 w-3.5" /></Button>
              </Link>
            </div>
            <p className="mt-4 text-[10px] leading-5 text-muted">Published with customer permission. Address details are kept private.</p>
          </aside>
        </div>
      </section>
      <CtaBand />
    </>
  );
}
