import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { ProfileImage } from "@/components/profile-image";
import { ProfileGallery } from "@/components/profile-gallery";
import { ProfileDetailSkeleton } from "@/components/profile-detail-skeleton";
import { titleCaseValue } from "@/lib/format";
import {
  categoryBadgeLabels,
  categoryLabels,
  getPerformerBySlug,
  type Category,
} from "@/lib/performers";
import { getImageSource, isHttpUrl } from "@/lib/image-urls";

const heroFieldGroups = [
  {
    title: "Profile",
    fields: [
      ["Other Names", "Other Names"],
      ["Nationality", "Nationality"],
      ["Ethnicity", "Ethnicity"],
      ["Age Group", "Age Group"],
    ],
  },
  {
    title: "Body",
    fields: [
      ["Body Type", "Body Type"],
      ["Body Shape", "Body Shape"],
    ],
  },
  {
    title: "Breasts",
    fields: [
      ["Breast Type", "Breast Type"],
      ["Breast Implant Type", "Breast Implant Type"],
      ["Breast Size", "Breast Size"],
      ["Breast Shape", "Breast Shape"],
    ],
  },
  {
    title: "Booty",
    fields: [
      ["Booty Type", "Booty Type"],
      ["Booty Size", "Booty Size"],
      ["Booty Shape", "Booty Shape"],
    ],
  },
] as const;

const titleCaseFields = new Set([
  "Age Group",
  "Body Type",
  "Body Shape",
  "Breast Type",
  "Breast Implant Type",
  "Breast Size",
  "Breast Shape",
  "Booty Type",
  "Booty Size",
  "Booty Shape",
]);

const profileInformationColumns = [
  [
    ["SimpCity(XXX)", "SimpCity(OF)"],
    ["Boobpedia", "Porn Pics"],
    ["Leakshaven", "Bunkr"],
    ["Image URL"],
  ],
  [
    [
      "WatchPorn",
      "FoxPrn",
      "HQporner",
      "WhoresHub",
      "Eporner",
      "Perverzija",
      "PornTrex",
      "TNAFlix",
    ],
    ["Picture Sets"],
  ],
] as const;

const ofModelProfileInformationColumns = [
  [
    ["SimpCity(OF)", "SimpCity(Insta)"],
    ["Boobpedia", "TW Pornstars"],
    ["Leakshaven", "Bunkr"],
    ["Image URL"],
  ],
  [["Others"]],
] as const;

function FieldValue({ value }: { value: string }) {
  const entries = value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (!entries.length)
    return <span className="detail-value detail-value--empty">—</span>;

  return (
    <span className="detail-value">
      {entries.map((entry, index) => {
        const href = isHttpUrl(entry) ? entry : null;
        return (
          <span key={`${entry}-${index}`}>
            {index ? <br /> : null}
            {href ? (
              <a href={href} target="_blank" rel="noreferrer">
                {entry}
              </a>
            ) : (
              entry
            )}
          </span>
        );
      })}
    </span>
  );
}

async function PerformerContent({
  params,
  expectedCategory,
}: {
  params: Promise<{ slug: string }>;
  expectedCategory?: Category;
}) {
  const { slug } = await params;
  const performer = await getPerformerBySlug(slug);
  if (!performer) notFound();
  if (expectedCategory && performer.category !== expectedCategory) notFound();

  const primaryImage = getImageSource(performer.imageUrls[0]);
  const moreImages = performer.imageUrls.slice(1).flatMap((source, index) => {
    const imageSrc = getImageSource(source);
    return imageSrc ? [{ source, imageSrc, index }] : [];
  });
  const detailColumnsTemplate =
    performer.category === "of-models"
      ? ofModelProfileInformationColumns
      : profileInformationColumns;
  const detailColumns = detailColumnsTemplate.map((column) =>
    column.map((group) =>
      group.map((label) => ({
        label,
        value: performer.fields[label] ?? "",
      })),
    ),
  );
  const reviewerNotes = performer.fields["Reviewer Notes"] ?? "";
  const visibleHeroGroups = heroFieldGroups.map(({ title, fields }) => ({
    title,
    fields: fields.map(([label, key]) => ({
      label,
      value: (performer.fields[key] ?? "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) =>
          titleCaseFields.has(label) ? titleCaseValue(line) : line,
        )
        .join(", "),
    })),
  }));

  return (
    <article className="detail-page">
      {/* <div className="detail-page__topline">
          <p className="eyebrow eyebrow--muted">
            {categoryLabels[performer.category]} <span>/</span> PROFILE
          </p>
          <span className="detail-id">ID {performer.id}</span>
        </div> */}

      <div className="detail-hero">
        <div className="detail-hero__image">
          {primaryImage ? (
            <ProfileImage
              src={primaryImage}
              alt={`${performer.name} profile`}
              label={performer.name}
            />
          ) : (
            <div className="image-placeholder">
              <span className="image-placeholder__mark" aria-hidden="true">
                {performer.name.slice(0, 1).toUpperCase()}
              </span>
              <span>Image unavailable</span>
            </div>
          )}
          <span className="profile-card__category detail-hero__category">
            {categoryBadgeLabels[performer.category]}
          </span>
        </div>
        <div className="detail-hero__copy">
          <h1>{performer.name}</h1>
          <div className="detail-hero__sections">
            {visibleHeroGroups.map(({ title, fields }) => (
              <section className="detail-hero__section" key={title}>
                <h2>{title}</h2>
                <dl>
                  {fields.map(({ label, value }) => (
                    <div className="detail-hero__field" key={label}>
                      <dt>{label}</dt>
                      <dd>{value || "—"}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
          {/* <p className="detail-hero__note">
            Profile details and related links from your spreadsheet.
          </p> */}
        </div>
      </div>

      {moreImages.length > 0 ? (
        <ProfileGallery
          images={moreImages.map(({ imageSrc, index }) => ({
            src: imageSrc,
            alt: `${performer.name} image ${index + 2}`,
            label: performer.name,
          }))}
        />
      ) : null}

      <section className="detail-fields" aria-labelledby="details-title">
        <div className="detail-section-heading">
          <div>
            {/* <p className="eyebrow eyebrow--muted">THE DETAILS</p> */}
            <h2 id="details-title">Links</h2>
          </div>
          {/* <span>{details.length} fields</span> */}
        </div>
        <div className="detail-fields__grid">
          {detailColumns.map((column) => (
            <div className="detail-fields__column" key={column[0][0].label}>
              {column.map((group) => (
                <dl className="detail-field-group" key={group[0].label}>
                  {group.map(({ label, value }) => (
                    <div className="detail-field" key={label}>
                      <dt>{label}</dt>
                      <dd>
                        <FieldValue value={value} />
                      </dd>
                    </div>
                  ))}
                </dl>
              ))}
            </div>
          ))}
          <dl className="detail-field-group detail-field-group--full">
            <div className="detail-field">
              <dt>Reviewer Notes</dt>
              <dd>
                <FieldValue value={reviewerNotes} />
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </article>
  );
}

function ProfileFallback() {
  return <ProfileDetailSkeleton />;
}

export function PerformerProfilePage({
  params,
  expectedCategory,
}: {
  params: Promise<{ slug: string }>;
  expectedCategory?: Category;
}) {
  return (
    <main className="site-shell">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Performer Index home">
          <span className="brand__mark" aria-hidden="true">
            pi
          </span>
          <span className="brand__name">
            performer<span>index</span>
          </span>
        </Link>
        {/* <Link className="back-link" href="/">
          ← All profiles
        </Link> */}
        <form action={signOut}>
          <button className="sign-out-button" type="submit">
            Sign out
          </button>
        </form>
      </header>

      <Suspense fallback={<ProfileFallback />}>
        <PerformerContent params={params} expectedCategory={expectedCategory} />
      </Suspense>

      {/* <footer className="site-footer">
        <span>Performer Index</span>
        <Link href="/">Back to the collection ↑</Link>
      </footer> */}
    </main>
  );
}
