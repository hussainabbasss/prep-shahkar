import Link from "next/link";

import { Lockup } from "@/components/brand/logo";
import { site } from "@/lib/site";

/** Instagram glyph drawn in Lucide style (lucide-react 1.x ships no brand icons). */
function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

const columns = [
  { title: "Product", links: [["Features", "/#features"], ["Pricing", "/#pricing"], ["Study material", "/study-material"], ["FAQ", "/#faq"]] },
  { title: "Company", links: [["About", "/about"], ["Contact", "/contact"], ["Privacy", "/privacy"], ["Terms", "/terms"]] },
];

export function PublicFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-page gap-10 px-4 py-14 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] md:px-6 md:py-16">
        <div className="flex flex-col gap-4">
          <Lockup size={28} />
          <p className="max-w-xs text-body-sm text-muted-foreground">Timed mocks and calculator-free practice for the IBA Karachi aptitude test.</p>
          <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-2 rounded-md text-body-sm font-semibold text-foreground hover:text-primary dark:hover:text-navy-200">
            <InstagramIcon className="size-5" /> Instagram
          </a>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title} className="flex flex-col gap-3">
            <p className="text-overline uppercase text-muted-foreground">{c.title}</p>
            <ul className="flex flex-col gap-2">
              {c.links.map(([label, href]) => (
                <li key={href}><Link href={href} className="text-body-sm text-foreground hover:text-primary hover:underline dark:hover:text-navy-200">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t">
        <p className="mx-auto max-w-page px-4 py-5 text-caption text-muted-foreground md:px-6">
          © 2026 Shahkar Prep. Not affiliated with IBA Karachi.
        </p>
      </div>
    </footer>
  );
}
