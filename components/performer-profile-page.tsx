import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { DetailImageSet } from "@/components/detail-image-set";
import { DeletePerformerButton } from "@/components/delete-performer-button";
import { ExpandableOtherNames } from "@/components/expandable-other-names";
import { GridLoadingProvider } from "@/components/grid-loading";
import { SceneGrid } from "@/components/scene-grid";
import { ProfileDetailSkeleton } from "@/components/profile-detail-skeleton";
import { titleCaseValue } from "@/lib/format";
import {
  categoryBadgeLabels,
  getPerformerBySlug,
  type Category,
} from "@/lib/performers";
import { getScenesForPerformer } from "@/lib/scenes";
import { getImageSource, isHttpUrl } from "@/lib/image-urls";
import { getCurrentRole } from "@/lib/auth/roles";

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
          <span className="detail-value__line" key={`${entry}-${index}`}>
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
  searchParams,
  expectedCategory,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  expectedCategory?: Category;
}) {
  const { slug } = await params;
  const search = await searchParams;
  await io();
  const performer = await getPerformerBySlug(slug);
  if (!performer) notFound();
  const role = await getCurrentRole();
  if (expectedCategory && performer.category !== expectedCategory) notFound();
  const firstValue = (value: string | string[] | undefined) =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
  const allValues = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean);
  const sceneFilters = {
    q: firstValue(search.q).trim(),
    maleTagPartner: allValues(search.maleTagPartner),
    femaleTagPartner: allValues(search.femaleTagPartner),
    networkStudio: allValues(search.networkStudio),
    siteWebserie: allValues(search.siteWebserie),
    dataColumns: allValues(search.dataColumns),
    sort: firstValue(search.sort) || "created_at",
    direction: firstValue(search.direction) || "asc",
    page: Math.max(1, Number.parseInt(firstValue(search.page), 10) || 1),
  };
  const scenes = await getScenesForPerformer(
    performer.name,
    performer.category,
    sceneFilters,
  );
  const categoryPath = {
    pornstars: "pornstar",
    "of-models": "model",
    celebrities: "celeb",
  }[performer.category];
  const profilePath = `/${categoryPath}/${slug}`;

  const imageSources = performer.imageUrls.flatMap((source) => {
    const imageSrc = getImageSource(source);
    return imageSrc ? [imageSrc] : [];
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

      <DetailImageSet
        key={performer.id}
        name={performer.name}
        sources={imageSources}
        badge={categoryBadgeLabels[performer.category]}
      >
        <div className="detail-hero__copy">
          <div className="detail-hero__title-row">
            <h1>{performer.name}</h1>
            {role === "editor" ? (
              <div className="performer-profile-actions">
                <Link
                  className="performer-edit-link"
                  href={`/performers/${performer.id}/edit`}
                >
                  Edit Profile
                </Link>
                <DeletePerformerButton
                  performerId={performer.id}
                  performerName={performer.name}
                />
              </div>
            ) : null}
          </div>
          <div className="detail-hero__sections">
            {visibleHeroGroups.map(({ title, fields }) => (
              <section className="detail-hero__section" key={title}>
                <h2>{title}</h2>
                <dl>
                  {fields.map(({ label, value }) => (
                    <div className="detail-hero__field" key={label}>
                      <dt>{label}</dt>
                      <dd>
                        {label === "Other Names" && value ? (
                          <ExpandableOtherNames value={value} />
                        ) : (
                          value || "—"
                        )}
                      </dd>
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
      </DetailImageSet>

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
      <SceneGrid
        result={scenes}
        filters={sceneFilters}
        performerName={performer.name}
        category={performer.category}
        path={profilePath}
        performerId={performer.id}
        canCreate={role === "editor"}
      />
    </article>
  );
}

function ProfileFallback() {
  return <ProfileDetailSkeleton />;
}

export function PerformerProfilePage({
  params,
  searchParams,
  expectedCategory,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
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
        <GridLoadingProvider>
          <PerformerContent
            params={params}
            searchParams={searchParams}
            expectedCategory={expectedCategory}
          />
        </GridLoadingProvider>
      </Suspense>

      {/* <footer className="site-footer">
        <span>Performer Index</span>
        <Link href="/">Back to the collection ↑</Link>
      </footer> */}
    </main>
  );
}
