import { SOLUTIONS } from "@/lib/content";

const SITE = "https://drizzsolar.ng";

const pageMeta: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Solar Inverter Installation in Lagos | Drizz Solar",
    description:
      "Solar inverter, battery and panel installation for Lagos homes and businesses. Size your system from your real load, get a clear quotation and track installation from one customer portal.",
  },
  "/solutions": {
    title: "Solar and Inverter Solutions in Lagos | Drizz Solar",
    description:
      "Residential, commercial, hybrid, off-grid, battery, panel, installation and maintenance solutions for Lagos and Nigeria.",
  },
  "/projects": {
    title: "Completed Solar Projects in Lagos | Drizz Solar",
    description:
      "Explore published solar and inverter installations by Drizz Solar. Each project shows the equipment, capacity and location we can verify.",
  },
  "/about": {
    title: "About Drizz Solar | Solar Installation in Lagos",
    description:
      "How Drizz Solar designs, installs and supports solar inverter, battery and panel systems for Lagos homes and businesses.",
  },
  "/contact": {
    title: "Contact Drizz Solar | Book a Solar Inspection in Lagos",
    description:
      "Speak with Drizz Solar, request a quotation or book a site inspection in Lagos. Reach us by phone, email or WhatsApp.",
  },
  "/faq": {
    title: "Solar and Inverter FAQs | Drizz Solar Lagos",
    description:
      "Straight answers about inverter sizing, batteries, solar panels, installation, maintenance, costs and warranties in Nigeria.",
  },
  "/calculator": {
    title: "Solar Load Calculator | Drizz Solar Lagos",
    description:
      "Estimate inverter, battery and solar panel capacity from your appliances and backup hours. Includes start-up surge, usable battery capacity and Lagos solar yield.",
  },
  "/privacy": {
    title: "Privacy Policy | Drizz Solar",
    description: "How Drizz Solar collects, uses and protects customer information.",
  },
  "/terms": {
    title: "Terms of Service | Drizz Solar",
    description: "The terms that apply to quotations, installations, payments and support from Drizz Solar.",
  },
};

function setMeta(selector: string, attribute: "name" | "property", key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

export function applyPageMeta(pathname: string) {
  let meta = pageMeta[pathname];
  if (!meta && pathname.startsWith("/solutions/")) {
    const solution = SOLUTIONS.find((item) => `/solutions/${item.slug}` === pathname);
    if (solution) {
      meta = {
        title: `${solution.title} in Lagos | Drizz Solar`,
        description: solution.short,
      };
    }
  }
  if (!meta && pathname.startsWith("/projects/")) {
    meta = {
      title: "Solar Installation Project | Drizz Solar Lagos",
      description: "A published solar installation by Drizz Solar in Lagos, Nigeria.",
    };
  }
  if (!meta) {
    meta = {
      title: "Page Not Found | Drizz Solar",
      description: "The page you requested could not be found.",
    };
  }

  const canonical = `${SITE}${pathname === "/" ? "/" : pathname}`;
  document.title = meta.title;
  setMeta('meta[name="description"]', "name", "description", meta.description);
  setMeta('meta[property="og:title"]', "property", "og:title", meta.title);
  setMeta('meta[property="og:description"]', "property", "og:description", meta.description);
  setMeta('meta[property="og:url"]', "property", "og:url", canonical);
  setMeta('meta[name="twitter:title"]', "name", "twitter:title", meta.title);
  setMeta('meta[name="twitter:description"]', "name", "twitter:description", meta.description);
  setMeta('meta[name="robots"]', "name", "robots", "index, follow");
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = canonical;
}

export function applyPrivateMeta(title: string) {
  document.title = `${title} | Drizz Solar`;
  setMeta('meta[name="robots"]', "name", "robots", "noindex, nofollow");
}
