import { site } from "@/lib/site";

export function LegalPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-12 md:px-6 md:py-16">
      <header className="flex flex-col gap-2 border-b pb-6">
        <h1 className="text-h1-m md:text-h1">{title}</h1>
        {updated && <p className="text-body-sm text-muted-foreground">Last updated {updated}</p>}
      </header>
      <div className="flex max-w-prose flex-col gap-4 text-body [&_a]:font-semibold [&_a]:text-info [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-4 [&_h2]:text-h3-m [&_h2]:md:text-h3 [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
        {children}
      </div>
    </article>
  );
}

export function ContactLink() {
  return <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>;
}
