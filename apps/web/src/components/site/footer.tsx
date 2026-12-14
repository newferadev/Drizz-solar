import { Link } from "react-router-dom";
import { ArrowUpRight, Instagram, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Marquee } from "@/components/motion/reveal";
import { BUSINESS, whatsappLink } from "@/lib/content";

const socials = [
  { label: "Instagram", icon: Instagram, href: "#" },
  { label: "LinkedIn", icon: Linkedin, href: "#" },
];

const footerSolutions = [
  ["Home solar", "/solutions/residential-solar"],
  ["Shop & office", "/solutions/commercial-solar"],
  ["Inverter & battery", "/solutions/hybrid-inverters"],
  ["Solar panels", "/solutions/solar-panel-installation"],
  ["Repairs & service", "/solutions/repairs-maintenance"],
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-brand-950 text-white">
      <div className="pointer-events-none absolute -right-20 -top-24 h-96 w-96 rounded-full bg-sun-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 h-80 w-80 rounded-full bg-flare-500/10 blur-3xl" />

      <div className="relative border-b border-white/10 py-5">
        <Marquee slow>
          {["Light that stays on", "No generator noise", "Clear price", "Lagos based", "No wahala"].map((item, index) => (
            <span key={`${item}-${index}`} className="flex items-center gap-10 whitespace-nowrap font-display text-2xl font-semibold tracking-tight text-white/25 sm:text-3xl">
              {item}
              <span className="h-2 w-2 rounded-full bg-sun-500/70" />
            </span>
          ))}
        </Marquee>
      </div>

      <div className="page-shell relative py-14 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr_1fr_1.15fr]">
          <div className="max-w-sm">
            <Logo light />
            <p className="mt-5 text-sm leading-7 text-white/55">
              We plan and install solar, inverter and battery systems for Lagos homes, shops and offices.
              Clear price. Neat work. Support after installation.
            </p>
            <div className="mt-6 flex gap-2">
              {socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/60 transition hover:-translate-y-0.5 hover:border-sun-500 hover:bg-sun-500 hover:text-brand-950"
                >
                  <social.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
            <p className="mt-7 max-w-xs text-[11px] leading-5 text-white/30">
              We only publish reviews, certificates and project photos we can verify.
            </p>
          </div>

          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-sun-500">Solutions</p>
            <ul className="mt-5 space-y-3">
              {footerSolutions.map(([label, href]) => (
                <li key={label}>
                  <Link to={href!} className="text-[13px] text-white/60 transition hover:text-sun-400">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-sun-500">Company</p>
            <ul className="mt-5 space-y-3">
              {[
                ["About us", "/about"],
                ["Projects", "/projects"],
                ["Calculator", "/calculator"],
                ["FAQs", "/faq"],
                ["Contact", "/contact"],
                ["Customer portal", "/portal"],
              ].map(([label, href]) => (
                <li key={label}>
                  <Link to={href!} className="text-[13px] text-white/60 transition hover:text-sun-400">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-sun-500">Talk to us</p>
            <ul className="mt-5 space-y-4 text-[13px] text-white/60">
              <li>
                <a href={`tel:${BUSINESS.phone}`} className="flex items-center gap-2.5 transition hover:text-sun-400">
                  <Phone className="h-4 w-4 text-sun-500" /> {BUSINESS.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${BUSINESS.email}`} className="flex items-center gap-2.5 transition hover:text-sun-400">
                  <Mail className="h-4 w-4 text-sun-500" /> {BUSINESS.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-white/45">
                <MapPin className="h-4 w-4 text-sun-500" /> Lagos, Nigeria
              </li>
              <li className="text-white/40">{BUSINESS.hours}</li>
            </ul>
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-sun-rise px-4 py-2.5 text-xs font-bold text-brand-950 transition hover:brightness-105"
            >
              Chat on WhatsApp <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-[11px] text-white/30 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {BUSINESS.name}. All rights reserved.</p>
          <div className="flex flex-wrap gap-5">
            <Link to="/privacy" className="transition hover:text-white/60">Privacy</Link>
            <Link to="/terms" className="transition hover:text-white/60">Terms</Link>
            <span>Built for steady light.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function WhatsAppFloat() {
  return (
    <a
      href={whatsappLink()}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="group fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-brand-950 py-2.5 pl-2.5 pr-4 text-white shadow-lift transition hover:bg-brand-900 sm:bottom-7 sm:right-7"
    >
      <span className="absolute inset-0 -z-10 animate-pulse-ring rounded-full bg-sun-500/50" aria-hidden />
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sun-rise text-brand-950">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
          <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.64-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.47 0 1.46 1.06 2.87 1.21 3.07.15.2 2.09 3.2 5.07 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.86 9.86 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2Zm0 18.13h-.01a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.37c0-4.54 3.7-8.23 8.24-8.23 2.2 0 4.27.86 5.82 2.41a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.23 8.23Z" />
        </svg>
      </span>
      <span className="hidden text-[11px] font-bold sm:block">Talk to us</span>
    </a>
  );
}
