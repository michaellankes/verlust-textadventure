/** Titel der Geschichte (meta.title) oben auf Einwilligung, Fragebogen und letzter Seite. */
export function PageTitle({ title }: { title?: string }) {
  if (!title?.trim()) return null;
  return <div className="page-title">{title}</div>;
}
