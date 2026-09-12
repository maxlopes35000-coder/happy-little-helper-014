type ModuleVisualProps = {
  src: string;
  alt: string;
  eyebrow: string;
  title: string;
  description: string;
  loading?: "eager" | "lazy";
};

export function ModuleVisual({ src, alt, eyebrow, title, description, loading = "lazy" }: ModuleVisualProps) {
  return (
    <figure className="relative mb-8 aspect-[16/9] min-h-64 overflow-hidden rounded-2xl border border-border bg-card sm:min-h-80">
      <img
        src={src}
        alt={alt}
        loading={loading}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/25 to-transparent" />
      <figcaption className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
        <p className="text-xs font-semibold tracking-[.18em] text-primary">{eyebrow}</p>
        <h2 className="mt-2 text-xl font-semibold text-foreground sm:text-2xl">{title}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      </figcaption>
    </figure>
  );
}