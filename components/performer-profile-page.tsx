import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { DetailImageSet } from "@/components/detail-image-set";
import { AliasDetails } from "@/components/alias-details";
import { DeletePerformerButton } from "@/components/delete-performer-button";
import { GridLoadingProvider } from "@/components/grid-loading";
import { RestoreReturnScrollPosition } from "@/components/collection-navigation";
import { SceneGrid } from "@/components/scene-grid";
import { ProfileDetailSkeleton } from "@/components/profile-detail-skeleton";
import { titleCaseValue } from "@/lib/format";
import {
  performerSlug,
  categoryBadgeLabels,
  getPerformerBySlug,
  type Category,
} from "@/lib/performers";
import { getScenesForPerformer } from "@/lib/scenes";
import {
  extractImageSources,
  extractPictureSetImageSources,
  isHttpUrl,
} from "@/lib/image-urls";
import { getCurrentRole } from "@/lib/auth/roles";

const heroFieldGroups = [
  {
    title: "Personal",
    fields: [
      ["Gender", "Gender"],
      ["Age", "Age"],
      ["Died", "Died"],
      ["Born", "Born"],
      ["Years active", "Years active"],
      ["Birthplace", "Birthplace"],
      ["Nationality", "Nationality"],
      ["Ethnicity", "Ethnicity"],
      ["Age Group", "Age Group"],
      ["Sexuality", "Sexuality"],
      ["Professions", "Professions"],
      ["Performances", "Performances"],
    ],
  },
  {
    title: "Appearance",
    fields: [
      ["Hair Color", "Hair Color"],
      ["Eye Color", "Eye Color"],
      ["Height", "Height"],
      ["Weight", "Weight"],
      ["Measurements", "Measurements"],
      ["Bra/Cup Size", "Bra/Cup Size"],
      ["Tattoos", "Tattoos"],
      ["Piercings", "Piercings"],
      ["Pubic Hair", "Pubic Hair"],
    ],
  },
  {
    title: "Body, Breasts, Booty",
    fields: [
      ["Body Type", "Body Type"],
      ["Body Shape", "Body Shape"],
      ["Breast Type", "Breast Type"],
      ["Breast Implant Type", "Breast Implant Type"],
      ["Breast Size", "Breast Size"],
      ["Breast Shape", "Breast Shape"],
      ["Booty Type", "Booty Type"],
      ["Booty Size", "Booty Size"],
      ["Booty Shape", "Booty Shape"],
    ],
  },
] as const;

const titleCaseFields = new Set([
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

function formatProfileDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;

  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  )
    return value;

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

const profileInformationGroups = [
  [
    ["Profile Image URLs", "Profile Image URLs"],
    ["Picture Sets", "Picture Sets"],
  ],
  [
    ["SimpCity(XXX)", "SimpCity(XXX)"],
    ["SimpCity(OF)", "SimpCity(OF)"],
    ["SimpCity(Insta)", "SimpCity(Insta)"],
    ["SimpCity(Celeb)", "SimpCity(Celeb)"],
  ],
  [
    ["Babepedia", "Babepedia"],
    ["Boobpedia", "Boobpedia"],
    ["Porn Pics", "Porn Pics"],
    ["TW Pornstars", "TW Pornstars"],
    ["Leakshaven", "Leakshaven"],
    ["Bunkr", "Bunkr"],
    ["WatchPorn", "WatchPorn"],
    ["FoxPrn", "FoxPrn"],
    ["HQporner", "HQporner"],
    ["WhoresHub", "WhoresHub"],
    ["Eporner", "Eporner"],
    ["Perverzija", "Perverzija"],
    ["PornTrex", "PornTrex"],
    ["TNAFlix", "TNAFlix"],
    ["Other Sites", "Others"],
    ["Last Simp Seen?", "Last Simp Seen?"],
  ],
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

function PerformanceValue({ value }: { value: string }) {
  return (
    <>
      {value.split(/\r?\n/).map((line, index) => {
        const colonIndex = line.indexOf(":");
        return (
          <span
            className="detail-hero__performance-line"
            key={`${line}-${index}`}
          >
            {colonIndex < 0 ? (
              line
            ) : (
              <>
                <span className="detail-hero__performance-category">
                  {line.slice(0, colonIndex)}
                </span>
                {line.slice(colonIndex)}
              </>
            )}
          </span>
        );
      })}
    </>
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
    sceneTags: allValues(search.sceneTag),
    sceneType: allValues(search.sceneType),
    dataColumns: allValues(search.dataColumns),
    dataMode: (allValues(search.dataMode).includes("has")
      ? "has"
      : allValues(search.dataMode).includes("missing")
        ? "missing"
        : "has") as "has" | "missing",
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

  const imageSources = extractImageSources(performer.imageUrls);
  const pictureSetImageSources = extractPictureSetImageSources(
    performer.fields["Picture Sets"],
  ).filter((source) => !imageSources.includes(source));
  const detailGroups = profileInformationGroups.map((group) =>
    group.map(([label, key]) => ({
      label,
      value: performer.fields[key] ?? "",
    })),
  );
  const breastTypeIsNatural =
    performer.fields["Breast Type"]?.trim().toLocaleLowerCase() ===
    "real / natural";
  const breastTypeHasRemovedImplants =
    performer.fields["Breast Type"]?.trim().toLocaleLowerCase() ===
    "real (removed implants)";
  const aliases = (performer.fields.Aliases ?? "")
    .split(/\r?\n/)
    .map((alias) => alias.trim())
    .filter(Boolean);
  const rating = performer.fields.Rating?.trim() ?? "";
  const rank = performer.fields.Rank?.trim() ?? "";
  const hasDied = Boolean(performer.fields.Died?.trim());
  const visibleHeroGroups = heroFieldGroups.map(({ title, fields }) => ({
    title,
    fields: fields
      .filter(
        ([label, key]) =>
          (!hasDied || (label !== "Age" && label !== "Age Group")) &&
          (label !== "Died" || Boolean(performer.fields[key]?.trim())) &&
          (label !== "Breast Implant Type" ||
            (!breastTypeIsNatural && !breastTypeHasRemovedImplants)),
      )
      .map(([label, key]) => ({
        label,
        value: (performer.fields[key] ?? "")
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) =>
            label === "Born"
              ? formatProfileDate(line)
              : titleCaseFields.has(label)
                ? titleCaseValue(line)
                : line,
          )
          .join(label === "Performances" ? "\n" : ", "),
      }))
      .map(({ label, value }) => ({
        label,
        value:
          value && label === "Height"
            ? `${value} cm`
            : value && label === "Weight"
              ? `${value} kg`
              : value,
      })),
  }));

  return (
    <article className="detail-page">
      <RestoreReturnScrollPosition />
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
        pictureSetSources={pictureSetImageSources}
        badge={categoryBadgeLabels[performer.category]}
        performerId={performer.id}
        favorite={performer.favorite}
        canFavorite={role === "editor"}
      >
        <div className="detail-hero__copy">
          <div className="detail-hero__title-row">
            <div className="detail-hero__identity">
              <h1>{performer.name}</h1>
              {rating || rank ? (
                <div className="detail-hero__stats">
                  {rating ? (
                    <span
                      aria-label={`Rating: ${rating}`}
                      className="detail-hero__stat"
                    >
                      <svg
                        aria-hidden="true"
                        className="detail-hero__stat-icon"
                        viewBox="0 0 20 20"
                      >
                        <path d="m10 1.6 2.5 5.1 5.6.8-4 3.9 1 5.5-5.1-2.6-5.1 2.6 1-5.5-4-3.9 5.6-.8L10 1.6Z" />
                      </svg>
                      <span>{rating}</span>
                    </span>
                  ) : null}
                  {rank ? (
                    <span
                      aria-label={`Rank: ${rank}`}
                      className="detail-hero__stat"
                    >
                      <svg
                        aria-hidden="true"
                        className="detail-hero__stat-icon"
                        viewBox="0 0 20 20"
                      >
                        <path d="M5 2h10v5.3a5 5 0 0 1-4 4.9V15h3v3H6v-3h3v-2.8a5 5 0 0 1-4-4.9V2Zm-2 2H1v2a4 4 0 0 0 3.2 3.9A7 7 0 0 1 3 6V4Zm14 0v2a7 7 0 0 1-1.2 3.9A4 4 0 0 0 19 6V4h-2Z" />
                      </svg>
                      <span>{rank}</span>
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
          {aliases.length > 0 ? (
            <AliasDetails name={performer.name} aliases={aliases} />
          ) : null}
          <div className="detail-hero__sections">
            {visibleHeroGroups.map(({ title, fields }) => (
              <section
                className={`detail-hero__section${title === "Personal" ? " detail-hero__section--personal" : ""}`}
                key={title}
              >
                <h2>{title}</h2>
                <dl>
                  {fields.map(({ label, value }) => (
                    <div className="detail-hero__field" key={label}>
                      <dt>{label}</dt>
                      <dd>
                        {label === "Performances" && value ? (
                          <PerformanceValue value={value} />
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
          {role === "editor" ? (
            <div className="performer-profile-actions performer-profile-actions--hero">
              <Link
                className="performer-edit-link"
                href={`/${performer.category === "of-models" ? "model" : performer.category === "celebrities" ? "celeb" : "pornstar"}/edit/${performerSlug(performer.name)}`}
              >
                Edit Profile
              </Link>
              <DeletePerformerButton
                performerId={performer.id}
                performerName={performer.name}
              />
            </div>
          ) : null}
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
          <div className="detail-fields__column">
            {detailGroups.slice(0, 2).map((group, index) => (
              <dl
                className="detail-field-group"
                key={`link-group-left-${index}`}
              >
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
          <div className="detail-fields__column">
            {detailGroups.slice(2).map((group, index) => (
              <dl
                className="detail-field-group"
                key={`link-group-right-${index}`}
              >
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
        </div>
      </section>
      <SceneGrid
        result={scenes}
        filters={sceneFilters}
        performerName={performer.name}
        category={performer.category}
        path={profilePath}
        performerId={performer.id}
        showData18Sort={false}
        canCreate={role === "editor"}
        canFavorite={role === "editor"}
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
