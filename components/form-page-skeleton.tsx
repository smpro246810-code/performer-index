import { performerFormSections } from "@/lib/performer-form-fields";
import { sceneFormSections } from "@/lib/scene-form-fields";

type FormKind = "profile" | "scene";
type FormAction = "create" | "update";

type SkeletonField = {
  kind: "single" | "multiline" | "duration";
  wide?: boolean;
};

type SkeletonSection = {
  title: string;
  fields: SkeletonField[];
};

function getSections(kind: FormKind): SkeletonSection[] {
  if (kind === "scene") {
    return sceneFormSections.map((section) => ({
      title: section.title,
      fields: section.fields.map((field) => ({
        wide: field.name === "title",
        kind:
          field.kind === "duration"
            ? "duration"
            : field.kind === "array"
              ? "multiline"
              : "single",
      })),
    }));
  }

  return performerFormSections.map((section) => ({
    title: section.title,
    fields: section.fields.map((field) => ({
      kind:
        field.kind === "array" || (field.kind === "options" && field.multiple)
          ? "multiline"
          : "single",
    })),
  }));
}

function SkeletonSectionView({ section }: { section: SkeletonSection }) {
  return (
    <section
      className={`performer-form__section performer-form__section--${section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
      aria-hidden="true"
    >
      <span className="form-page-skeleton__section-title" />
      <div className="performer-form__grid">
        {section.fields.map((field, index) => (
          <div
            className={`form-page-skeleton__field${field.wide ? " form-page-skeleton__field--wide" : ""}`}
            key={`${section.title}-${index}`}
          >
            <span className="form-page-skeleton__label" />
            {field.kind === "duration" ? (
              <span className="form-page-skeleton__duration">
                <span />
                <span />
                <span />
              </span>
            ) : (
              <span
                className={`form-page-skeleton__control${field.kind === "multiline" ? " form-page-skeleton__control--multiline" : ""}`}
              />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function FormPageSkeleton({
  kind,
  action,
}: {
  kind: FormKind;
  action: FormAction;
}) {
  const title = `${action === "create" ? "Creating" : "Updating"} ${kind}`;
  const sections = getSections(kind);
  const isProfile = kind === "profile";
  const headingClass = isProfile
    ? "performer-create-page__heading"
    : "scene-create-heading";
  const backClass = isProfile
    ? "performer-create-page__back"
    : "scene-create-back";

  return (
    <main
      className={`site-shell ${isProfile ? "performer-create-page" : "scene-create-page"} form-page-skeleton`}
      aria-busy="true"
      aria-label={`${title} form loading`}
    >
      <header className={headingClass}>
        <span
          className={`${backClass} form-page-skeleton__back`}
          aria-hidden="true"
        />
        <h1 aria-hidden="true" className="form-page-skeleton__title" />
        <span className="form-page-skeleton__helper" aria-hidden="true" />
      </header>
      <div
        className={`form-page-skeleton__layout${isProfile ? " form-page-skeleton__layout--profile" : " form-page-skeleton__layout--scene"}`}
      >
        {isProfile ? (
          <>
            <SkeletonSectionView section={sections[0]} />
            <SkeletonSectionView section={sections[1]} />
            <div className="performer-form__body-row">
              {sections.slice(2, 5).map((section) => (
                <SkeletonSectionView key={section.title} section={section} />
              ))}
            </div>
            {sections.slice(5).map((section) => (
              <SkeletonSectionView key={section.title} section={section} />
            ))}
          </>
        ) : (
          sections.map((section) => (
            <SkeletonSectionView key={section.title} section={section} />
          ))
        )}
      </div>
      <div className="form-page-skeleton__actions" aria-hidden="true">
        <span />
        <span />
      </div>
    </main>
  );
}
