import { Suspense } from "react";
import Link from "next/link";
import Form from "next/form";
import { io } from "next/cache";
import { signOut } from "@/app/actions/auth";
import { MultiSelectCombobox } from "@/components/multi-select-combobox";
import { ProfileImage } from "@/components/profile-image";
import { ProfileViewToggle } from "@/components/profile-view-toggle";
import { ResetFiltersButton } from "@/components/reset-filters-button";
import { SortBySelect } from "@/components/sort-by-select";
import {
  GridLoadingProvider,
  GridLoadingSkeleton,
  TrackFormPending,
  TrackLinkPending,
} from "@/components/grid-loading";
import { DebouncedSearchInput } from "@/components/debounced-search-input";
import { MobileFilterPanel } from "@/components/mobile-filter-panel";
import {
  categoryBadgeLabels,
  categoryLabels,
  listPerformers,
  performerSlug,
  type Category,
  type Performer,
} from "@/lib/performers";
import { getImageSource } from "@/lib/image-urls";
import { getCurrentRole } from "@/lib/auth/roles";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const pageSize = 24;
const categories: Array<Category | "all"> = [
  "all",
  "pornstars",
  "of-models",
  "celebrities",
];
const nationalityOptions = [
  "American",
  "Antiguan",
  "Bahamian",
  "Barbadian",
  "Belizean",
  "British Virgin Islander",
  "Canadian",
  "Costa Rican",
  "Cuban",
  "Curaçaoan",
  "Dominican",
  "Dutch Antillean",
  "Guatemalan",
  "Haitian",
  "Honduran",
  "Jamaican",
  "Mexican",
  "Nicaraguan",
  "Panamanian",
  "Puerto Rican",
  "Saint Lucian",
  "Salvadoran",
  "Trinidadian",
  "Turks and Caicos Islander",
  "U.S. Virgin Islander",
  "Argentine",
  "Bolivian",
  "Brazilian",
  "Chilean",
  "Colombian",
  "Ecuadorian",
  "Guyanese",
  "Paraguayan",
  "Peruvian",
  "Surinamese",
  "Uruguayan",
  "Venezuelan",
  "Afghan",
  "Armenian",
  "Azerbaijani",
  "Bahraini",
  "Bruneian",
  "Burmese",
  "Cambodian",
  "Chinese",
  "Emirati",
  "Filipino",
  "Georgian",
  "Hong Konger",
  "Indian",
  "Indonesian",
  "Iranian",
  "Iraqi",
  "Israeli",
  "Japanese",
  "Jordanian",
  "Kazakhstani",
  "Kuwaiti",
  "Kyrgyzstani",
  "Laotian",
  "Lebanese",
  "Malaysian",
  "Mongolian",
  "Nepalese",
  "North Korean",
  "Pakistani",
  "Saudi",
  "Singaporean",
  "South Korean",
  "Sri Lankan",
  "Syrian",
  "Taiwanese",
  "Tajikistani",
  "Thai",
  "Turkish",
  "Turkmen",
  "Uzbekistani",
  "Vietnamese",
  "Albanian",
  "Austrian",
  "Belarusian",
  "Belgian",
  "Bosnian",
  "British",
  "Bulgarian",
  "Croatian",
  "Cypriot",
  "Czech",
  "Danish",
  "Dutch",
  "Estonian",
  "Finnish",
  "French",
  "German",
  "Greek",
  "Hungarian",
  "Icelandic",
  "Irish",
  "Italian",
  "Kosovar",
  "Latvian",
  "Liechtensteiner",
  "Lithuanian",
  "Luxembourgish",
  "Macedonian",
  "Maltese",
  "Moldovan",
  "Monacan",
  "Montenegrin",
  "North Macedonian",
  "Norwegian",
  "Polish",
  "Portuguese",
  "Romanian",
  "Russian",
  "Sammarinese",
  "Serbian",
  "Slovak",
  "Slovenian",
  "Spanish",
  "Swedish",
  "Swiss",
  "Ukrainian",
  "Welsh",
  "Scottish",
  "English",
  "Algerian",
  "Angolan",
  "Cameroonian",
  "Cape Verdean",
  "Congolese",
  "Egyptian",
  "Equatorial Guinean",
  "Ethiopian",
  "Gabonese",
  "Ghanaian",
  "Guinean",
  "Ivorian",
  "Kenyan",
  "Malagasy",
  "Mauritian",
  "Moroccan",
  "Namibian",
  "Nigerian",
  "Rwandan",
  "Senegalese",
  "Sierra Leonean",
  "Somali",
  "South African",
  "South Sudanese",
  "Sudanese",
  "Tanzanian",
  "Togolese",
  "Tunisian",
  "Ugandan",
  "Zambian",
  "Zimbabwean",
  "American Samoan",
  "Australian",
  "Fijian",
  "French Polynesian",
  "Guamanian",
  "New Zealand",
  "Papua New Guinean",
  "Samoan",
  "Tongan",
].sort((first, second) =>
  first.localeCompare(second, undefined, { sensitivity: "base" }),
);
const ethnicityOptions = [
  "Asian",
  "Black",
  "Caucasian (White)",
  "Latina/Latino (Hispanic)",
  "Middle Eastern / North African",
  "Native American",
  "Pacific Islander",
  "South Asian",
  "Mixed-race",
  "Other",
];
const bodyTypeOptions = [
  "SKINNY",
  "TONED",
  "FIT",
  "ATHLETIC",
  "BUILT",
  "CHUBBY",
  "PLUS-SIZE",
  "PETITE",
  "TALL",
];
const bodyShapeOptions = [
  "RECTANGLE/BANANA",
  "TRIANGLE/PEAR/SPOON",
  "INVERTED TRIANGLE/APPLE",
  "HOURGLASS",
];
const breastTypeOptions = ["NATURAL TITS", "FAKE TITS"];
const breastImplantTypeOptions = [
  "Silicone Implants",
  "Saline Implants",
  "String Implants",
];
const breastSizeOptions = [
  "SMALL TITS",
  "AVERAGE TITS",
  "BIG TITS",
  "HUGE TITS",
  "MASSIVE TITS",
];
const breastShapeOptions = ["PERKY TITS", "SAGGY TITS"];
const bootyTypeOptions = ["NATURAL BOOTY", "FAKE BOOTY"];
const bootySizeOptions = [
  "SMALL_BOOTY",
  "AVERAGE_BOOTY",
  "BIG_BOOTY",
  "HUGE_BOOTY",
  "MASSIVE_BOOTY",
];
const bootyShapeOptions = [
  "A-Shaped (Heart Butt / Peach Butt)",
  "V-Shaped (Inverted Butt)",
  "H-Shaped (Square Butt)",
  "O-Shaped (Round / Bubble Butt)",
  "I-Shaped (Pancake / Flat Butt)",
  "Shelf Butt (subtype of O-shaped)",
];
const ageOptions = [
  "TEEN (18-19)",
  "YOUNG_ADULT (20-25)",
  "ADULT (26-34)",
  "MILF (35+)",
];

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function allValues(value: string | string[] | undefined): string[] {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  return [...new Set(values.map((item) => item.trim()).filter(Boolean))];
}

function queryHref(
  filters: {
    q: string;
    category: string;
    nationality: string[];
    ethnicity: string[];
    bodyType: string[];
    bodyShape: string[];
    breastType: string[];
    breastImplantType: string[];
    breastSize: string[];
    breastShape: string[];
    bootyType: string[];
    bootySize: string[];
    bootyShape: string[];
    ageGroup: string[];
    sort: string;
    direction: string;
  },
  page: number,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, item));
    } else if (value) {
      params.set(key, value);
    }
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

function ProfileCard({
  performer,
  eagerImage = false,
}: {
  performer: Performer;
  eagerImage?: boolean;
}) {
  const imageSources = performer.imageUrls.flatMap((source) => {
    const imageSrc = getImageSource(source);
    return imageSrc ? [imageSrc] : [];
  });
  const imageSrc = imageSources[0];

  return (
    <article className="profile-card">
      <Link
        className="profile-card__link"
        href={`/${performer.category === "of-models" ? "model" : performer.category === "celebrities" ? "celeb" : "pornstar"}/${encodeURIComponent(performerSlug(performer.name))}`}
        aria-label={`View ${performer.name}'s profile`}
      >
        <div className="profile-card__image">
          {imageSrc ? (
            <ProfileImage
              src={imageSrc}
              fallbackSources={imageSources.slice(1)}
              alt={`${performer.name} profile`}
              label={performer.name}
              eager={eagerImage}
            />
          ) : (
            <div className="image-placeholder">
              <span className="image-placeholder__mark" aria-hidden="true">
                {performer.name.slice(0, 1).toUpperCase()}
              </span>
              <span>Image unavailable</span>
            </div>
          )}
          <span className="profile-card__category">
            {categoryBadgeLabels[performer.category]}
          </span>
        </div>
        <div className="profile-card__body">
          <div className="profile-card__heading">
            <h2>{performer.name}</h2>
            <span className="profile-card__arrow" aria-hidden="true">
              <svg viewBox="0 0 16 16">
                <path d="M4 12 12 4M6.5 4H12v5.5" />
              </svg>
            </span>
          </div>
          {/* <p className="profile-card__meta">
            {displayValue(
              performer.fields.Nationality,
              "Nationality not listed",
            )}
            {performer.fields["Age Group"]?.trim()
              ? ` · ${titleCaseValue(performer.fields["Age Group"].trim())}`
              : ""}
          </p> */}
          {/* <div className="profile-card__tags">
            {performer.fields["Body Type"]?.trim() ? (
              <span>
                {titleCaseValue(performer.fields["Body Type"].trim())}
              </span>
            ) : null}
            {performer.fields.Ethnicity?.trim() ? (
              <span>{performer.fields.Ethnicity.trim()}</span>
            ) : null}
          </div> */}
        </div>
      </Link>
    </article>
  );
}

async function DirectoryContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const filters = {
    q: firstValue(params.q).trim(),
    category: firstValue(params.category),
    nationality: allValues(params.nationality),
    ethnicity: allValues(params.ethnicity),
    bodyType: allValues(params.bodyType),
    bodyShape: allValues(params.bodyShape),
    breastType: allValues(params.breastType),
    breastImplantType: allValues(params.breastImplantType),
    breastSize: allValues(params.breastSize),
    breastShape: allValues(params.breastShape),
    bootyType: allValues(params.bootyType),
    bootySize: allValues(params.bootySize),
    bootyShape: allValues(params.bootyShape),
    ageGroup: allValues(params.ageGroup),
    sort: firstValue(params.sort) === "age" ? "age" : "name",
    direction:
      firstValue(params.direction) ||
      (firstValue(params.sort) === "name-desc" ? "desc" : "asc"),
  };
  const requestedPage = Math.max(
    1,
    Number.parseInt(firstValue(params.page), 10) || 1,
  );
  await io();
  const pageResult = await listPerformers({
    ...filters,
    category: filters.category || "all",
    page: requestedPage,
    pageSize,
  });
  const categoryCounts = pageResult.categoryCounts;
  const activeCategory = categories.find(
    (category): category is Category =>
      category !== "all" && category === filters.category,
  );

  return (
    <>
      <nav className="category-nav" aria-label="Performer categories">
        {categories.map((category) => {
          const label =
            category === "all" ? "All profiles" : categoryLabels[category];
          const count =
            category === "all"
              ? Object.values(categoryCounts).reduce(
                  (sum, count) => sum + count,
                  0,
                )
              : (categoryCounts[category] ?? 0);
          const active =
            filters.category === category ||
            (!filters.category && category === "all");

          return (
            <Link
              key={category}
              href={category === "all" ? "/" : `/?category=${category}`}
              className={`category-tab${active ? " is-active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <TrackLinkPending />
              <span>{label}</span>
              <span className="category-tab__count">{count}</span>
            </Link>
          );
        })}
      </nav>

      <section className="directory" aria-labelledby="directory-title">
        <div className="directory__heading">
          <div>
            {/* <p className="eyebrow eyebrow--muted">THE COLLECTION</p> */}
            <h2 id="directory-title">
              {activeCategory ? categoryLabels[activeCategory] : "All profiles"}
            </h2>
          </div>
          <p className="result-count">
            <strong>{pageResult.total.toLocaleString()}</strong>{" "}
            {pageResult.total === 1 ? "profile" : "profiles"}
            {filters.q ? (
              <>
                {" "}
                matching <span>“{filters.q}”</span>
              </>
            ) : null}
          </p>
        </div>

        <div className="filter-form-shell">
          <MobileFilterPanel>
            <Form
              key={JSON.stringify({ ...filters, q: "" })}
              id="profile-filter-form"
              className="filter-bar"
              action="/"
            >
              <TrackFormPending />
              {filters.category ? (
                <input type="hidden" name="category" value={filters.category} />
              ) : null}
              <input type="hidden" name="sort" value={filters.sort} />
              <input type="hidden" name="direction" value={filters.direction} />
              <label className="search-field filter-search">
                <span className="sr-only">
                  Search performer names and other names
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="search-field__icon"
                >
                  <circle cx="10.8" cy="10.8" r="6.8" />
                  <path d="m16 16 5 5" />
                </svg>
                <DebouncedSearchInput value={filters.q} />
                {filters.q ||
                filters.nationality.length > 0 ||
                filters.ethnicity.length > 0 ||
                filters.bodyType.length > 0 ||
                filters.bodyShape.length > 0 ||
                filters.breastType.length > 0 ||
                filters.breastImplantType.length > 0 ||
                filters.breastSize.length > 0 ||
                filters.breastShape.length > 0 ||
                filters.bootyType.length > 0 ||
                filters.bootySize.length > 0 ||
                filters.bootyShape.length > 0 ||
                filters.ageGroup.length > 0 ? (
                  <Link
                    className="search-clear"
                    href={queryHref(
                      {
                        ...filters,
                        q: "",
                        nationality: [],
                        ethnicity: [],
                        bodyType: [],
                        bodyShape: [],
                        breastType: [],
                        breastImplantType: [],
                        breastSize: [],
                        breastShape: [],
                        bootyType: [],
                        bootySize: [],
                        bootyShape: [],
                        ageGroup: [],
                      },
                      1,
                    )}
                  >
                    <TrackLinkPending />
                    <svg aria-hidden="true" viewBox="0 0 16 16">
                      <path d="m4 4 8 8M12 4 4 12" />
                    </svg>
                    <span className="sr-only">Clear search and filters</span>
                  </Link>
                ) : null}
              </label>

              <fieldset className="filter-group filter-group--sort">
                <legend>Sort by</legend>
                <SortBySelect
                  value={filters.sort}
                  direction={filters.direction}
                />
              </fieldset>

              <fieldset className="filter-group filter-group--others">
                <legend>Others</legend>
                <div className="filter-group__fields">
                  <MultiSelectCombobox
                    label="Nationality"
                    name="nationality"
                    options={nationalityOptions}
                    placeholder="Nationality"
                    defaultValue={filters.nationality}
                  />
                  <MultiSelectCombobox
                    label="Ethnicity"
                    name="ethnicity"
                    options={ethnicityOptions}
                    placeholder="Ethnicity"
                    defaultValue={filters.ethnicity}
                  />
                  <MultiSelectCombobox
                    label="Age"
                    name="ageGroup"
                    options={ageOptions}
                    placeholder="Age"
                    defaultValue={filters.ageGroup}
                  />
                </div>
              </fieldset>
              <fieldset className="filter-group filter-group--body">
                <legend>Body</legend>
                <div className="filter-group__fields">
                  <MultiSelectCombobox
                    label="Body Type"
                    name="bodyType"
                    options={bodyTypeOptions}
                    placeholder="Body Type"
                    defaultValue={filters.bodyType}
                  />
                  <MultiSelectCombobox
                    label="Body Shape"
                    name="bodyShape"
                    options={bodyShapeOptions}
                    placeholder="Body Shape"
                    defaultValue={filters.bodyShape}
                  />
                </div>
              </fieldset>
              <fieldset className="filter-group filter-group--boob">
                <legend>Boob</legend>
                <div className="filter-group__fields">
                  <MultiSelectCombobox
                    label="Breast Type"
                    name="breastType"
                    options={breastTypeOptions}
                    placeholder="Breast Type"
                    defaultValue={filters.breastType}
                  />
                  <MultiSelectCombobox
                    label="Breast Implant Type"
                    name="breastImplantType"
                    options={breastImplantTypeOptions}
                    placeholder="Breast Implant Type"
                    defaultValue={filters.breastImplantType}
                  />
                  <MultiSelectCombobox
                    label="Breast Size"
                    name="breastSize"
                    options={breastSizeOptions}
                    placeholder="Breast Size"
                    defaultValue={filters.breastSize}
                  />
                  <MultiSelectCombobox
                    label="Breast Shape"
                    name="breastShape"
                    options={breastShapeOptions}
                    placeholder="Breast Shape"
                    defaultValue={filters.breastShape}
                  />
                </div>
              </fieldset>
              <fieldset className="filter-group filter-group--butt">
                <legend>Butt</legend>
                <div className="filter-group__fields">
                  <MultiSelectCombobox
                    label="Booty Type"
                    name="bootyType"
                    options={bootyTypeOptions}
                    placeholder="Booty Type"
                    defaultValue={filters.bootyType}
                  />
                  <MultiSelectCombobox
                    label="Booty Size"
                    name="bootySize"
                    options={bootySizeOptions}
                    placeholder="Booty Size"
                    defaultValue={filters.bootySize}
                  />
                  <MultiSelectCombobox
                    label="Booty Shape"
                    name="bootyShape"
                    options={bootyShapeOptions}
                    placeholder="Booty Shape"
                    defaultValue={filters.bootyShape}
                  />
                </div>
              </fieldset>
              <div className="filter-bar__actions">
                <ResetFiltersButton className="filter-reset" />
                <button className="filter-submit" type="submit">
                  Apply
                </button>
              </div>
            </Form>
          </MobileFilterPanel>
        </div>

        {pageResult.records.length ? (
          <>
            <div className="profile-grid-container">
              <GridLoadingSkeleton
                count={Math.max(8, pageResult.records.length)}
              />
              <ProfileViewToggle>
                <div className="profile-grid" id="profile-grid">
                  {pageResult.records.map((performer, index) => (
                    <ProfileCard
                      key={`${performer.category}:${performer.id}`}
                      performer={performer}
                      eagerImage={index === 0}
                    />
                  ))}
                </div>
              </ProfileViewToggle>
            </div>
            {pageResult.totalPages > 1 ? (
              <nav className="pagination" aria-label="Profile pages">
                <span className="pagination__status">
                  Page {pageResult.page} of {pageResult.totalPages}
                </span>
                <div className="pagination__actions">
                  {pageResult.page > 1 ? (
                    <Link
                      className="pagination__button"
                      href={`${queryHref(filters, pageResult.page - 1)}#profile-grid`}
                      rel="prev"
                    >
                      <TrackLinkPending scrollToGridOnPending />← Previous
                    </Link>
                  ) : null}
                  {[
                    ...new Set([
                      1,
                      pageResult.page - 1,
                      pageResult.page,
                      pageResult.page + 1,
                      pageResult.totalPages,
                    ]),
                  ]
                    .filter(
                      (page) => page >= 1 && page <= pageResult.totalPages,
                    )
                    .sort((first, second) => first - second)
                    .map((page, index, visiblePages) => {
                      const previousPage = visiblePages[index - 1];
                      return (
                        <span className="pagination__item" key={page}>
                          {previousPage && page - previousPage > 1 ? (
                            <span
                              className="pagination__ellipsis"
                              aria-hidden="true"
                            >
                              …
                            </span>
                          ) : null}
                          <Link
                            aria-current={
                              page === pageResult.page ? "page" : undefined
                            }
                            className={`pagination__button pagination__number${
                              page === pageResult.page
                                ? " pagination__number--current"
                                : ""
                            }`}
                            href={`${queryHref(filters, page)}#profile-grid`}
                          >
                            <TrackLinkPending scrollToGridOnPending />
                            {page}
                          </Link>
                        </span>
                      );
                    })}
                  {pageResult.page < pageResult.totalPages ? (
                    <Link
                      className="pagination__button pagination__button--next"
                      href={`${queryHref(filters, pageResult.page + 1)}#profile-grid`}
                      rel="next"
                    >
                      <TrackLinkPending scrollToGridOnPending />
                      Next →
                    </Link>
                  ) : null}
                </div>
                <Form className="pagination__jump" action="/#profile-grid">
                  <TrackFormPending scrollToGridOnPending />
                  {Object.entries(filters).flatMap(([name, value]) =>
                    (Array.isArray(value) ? value : [value]).map(
                      (item, index) => (
                        <input
                          key={`${name}-${index}`}
                          type="hidden"
                          name={name}
                          value={item}
                        />
                      ),
                    ),
                  )}
                  <label htmlFor="pagination-page">Go to page</label>
                  <input
                    id="pagination-page"
                    aria-label="Go to page number"
                    className="pagination__page-input"
                    type="number"
                    name="page"
                    min={1}
                    max={pageResult.totalPages}
                    defaultValue={pageResult.page}
                    required
                  />
                  <button className="pagination__button" type="submit">
                    Go
                  </button>
                </Form>
              </nav>
            ) : null}
          </>
        ) : pageResult.total === 0 &&
          !filters.q &&
          !filters.nationality.length &&
          !filters.ethnicity.length &&
          !filters.bodyType.length &&
          !filters.bodyShape.length &&
          !filters.breastType.length &&
          !filters.breastImplantType.length &&
          !filters.breastSize.length &&
          !filters.breastShape.length &&
          !filters.bootyType.length &&
          !filters.bootySize.length &&
          !filters.bootyShape.length &&
          !filters.ageGroup.length ? (
          <div className="empty-state">
            <div className="empty-state__icon" aria-hidden="true">
              <span>PI</span>
            </div>
            <p className="eyebrow eyebrow--muted">READY WHEN YOU ARE</p>
            <h3>Your collection is empty.</h3>
            <p>
              No rows are visible in the Supabase performer table. Check the
              table data and authenticated-user RLS policy.
            </p>
          </div>
        ) : (
          <div className="empty-state empty-state--small">
            <p className="eyebrow eyebrow--muted">NO MATCHES</p>
            <h3>Nothing found this time.</h3>
            <p>Try a different name or clear one of the filters.</p>
            <Link className="text-link" href="/">
              Clear all filters <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
      </section>
    </>
  );
}

function DirectoryFallback() {
  return (
    <div
      className="directory-fallback"
      aria-label="Loading profile directory"
      aria-busy="true"
    >
      <div className="directory-fallback__line" />
      <div className="directory-fallback__line directory-fallback__line--short" />
      <div className="directory-fallback__filters" aria-hidden="true">
        <div className="directory-fallback__search directory-fallback__control" />
        <div className="directory-fallback__sort">
          <span className="directory-fallback__legend" />
          <span className="directory-fallback__control" />
        </div>
        <div className="directory-fallback__group directory-fallback__group--others">
          <span className="directory-fallback__legend" />
          <div className="directory-fallback__others-fields">
            <span className="directory-fallback__control" />
            <span className="directory-fallback__control" />
            <span className="directory-fallback__control" />
          </div>
        </div>
        <div className="directory-fallback__group">
          <span className="directory-fallback__legend" />
          <div className="directory-fallback__fields">
            <span className="directory-fallback__control" />
            <span className="directory-fallback__control" />
          </div>
        </div>
        <div className="directory-fallback__group">
          <span className="directory-fallback__legend" />
          <div className="directory-fallback__fields directory-fallback__fields--four">
            <span className="directory-fallback__control" />
            <span className="directory-fallback__control" />
            <span className="directory-fallback__control" />
            <span className="directory-fallback__control" />
          </div>
        </div>
        <div className="directory-fallback__group">
          <span className="directory-fallback__legend" />
          <div className="directory-fallback__fields">
            <span className="directory-fallback__control" />
            <span className="directory-fallback__control" />
          </div>
        </div>
        <div className="directory-fallback__actions">
          <span className="directory-fallback__button" />
          <span className="directory-fallback__button directory-fallback__button--primary" />
        </div>
      </div>
      <div className="profile-grid">
        {Array.from({ length: 8 }, (_, index) => (
          <div className="profile-skeleton" key={index}>
            <div className="profile-skeleton__image" />
            <div className="profile-skeleton__line" />
            <div className="profile-skeleton__line profile-skeleton__line--short" />
          </div>
        ))}
      </div>
    </div>
  );
}

async function HeaderActions() {
  const role = await getCurrentRole();

  return (
    <>
      {role === "editor" ? (
        <Link className="create-performer-link" href="/performers/new">
          Create performer
        </Link>
      ) : null}
      <form action={signOut}>
        <button className="sign-out-button" type="submit">
          Sign out
        </button>
      </form>
    </>
  );
}

function HeaderActionsFallback() {
  return (
    <form action={signOut}>
      <button className="sign-out-button" type="submit">
        Sign out
      </button>
    </form>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: SearchParams;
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
        <div className="header-note">
          <Suspense fallback={<HeaderActionsFallback />}>
            <HeaderActions />
          </Suspense>
        </div>
      </header>

      {/* <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">YOUR PERSONAL DIRECTORY</p>
          <h1>
            Profiles worth
            <br />
            <em>remembering.</em>
          </h1>
          <p className="hero__description">
            A considered collection of performer profiles, all in one place.
            Find someone by name, category, or the details that matter to you.
          </p>
        </div>
        <div className="hero__aside">
          <div className="hero__stamp" aria-hidden="true">
            <span>PI</span>
            <span>EST. YOURS</span>
          </div>
          <div className="hero__total">
            <strong>Supabase</strong>
            <span>authenticated directory</span>
          </div>
        </div>
        <div className="hero__decoration" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </section> */}

      <Suspense fallback={<DirectoryFallback />}>
        <GridLoadingProvider>
          <DirectoryContent searchParams={searchParams} />
        </GridLoadingProvider>
      </Suspense>

      {/* <footer className="site-footer">
        <span>Performer Index</span>
        <span>Made for your own collection.</span>
      </footer> */}
    </main>
  );
}
