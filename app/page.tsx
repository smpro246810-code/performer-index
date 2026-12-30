import { Suspense } from "react";
import Link from "next/link";
import Form from "next/form";
import { io } from "next/cache";
import { signOut } from "@/app/actions/auth";
import { MultiSelectCombobox } from "@/components/multi-select-combobox";
import { ProfileImage } from "@/components/profile-image";
import { FavoriteToggle } from "@/components/favorite-toggle";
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
  profileDataFilterOptions,
  performerSortOptions,
  performerSlug,
  type Category,
  type Performer,
} from "@/lib/performers";
import {
  extractImageSources,
  extractPictureSetImageSources,
} from "@/lib/image-urls";
import { getCurrentRole } from "@/lib/auth/roles";
import { getPerformerCustomOptions } from "@/lib/custom-options";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const pageSize = 24;
type DirectoryCategory =
  Category | "all" | "female-pornstars" | "male-pornstars" | "trans";
const categories: DirectoryCategory[] = [
  "all",
  "female-pornstars",
  "of-models",
  "celebrities",
  "male-pornstars",
  "trans",
];
const categoryNavLabels: Record<DirectoryCategory, string> = {
  all: "All profiles",
  ...categoryLabels,
  "female-pornstars": "Female Pornstars",
  pornstars: "Female Pornstars",
  "male-pornstars": "Male Pornstars",
  trans: "Trans",
};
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
    professions: string[];
    sexuality: string[];
    hairColor: string[];
    eyeColor: string[];
    pubicHair: string[];
    performances: string[];
    birthplace: string[];
    simpCity: string[];
    dataColumns: string[];
    dataMode: "has" | "missing";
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
  canFavorite,
  eagerImage = false,
}: {
  performer: Performer;
  canFavorite: boolean;
  eagerImage?: boolean;
}) {
  const profileImageSources = extractImageSources(performer.imageUrls);
  const imageSources = profileImageSources.length
    ? profileImageSources
    : extractPictureSetImageSources(performer.fields["Picture Sets"]);
  const imageSrc = imageSources[0];
  const genderBadge = performer.fields.Gender?.trim().toLocaleLowerCase();
  const badgeLabel =
    genderBadge === "trans"
      ? "Trans"
      : genderBadge === "male"
        ? "Male Pornstar"
        : categoryBadgeLabels[performer.category];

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
          <span className="profile-card__category">{badgeLabel}</span>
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
      <FavoriteToggle
        entity="performer"
        id={performer.id}
        favorite={performer.favorite}
        enabled={canFavorite}
        label={`${performer.name} profile`}
      />
    </article>
  );
}

async function DirectoryContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const requestedSort = firstValue(params.sort);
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
    professions: allValues(params.professions),
    sexuality: allValues(params.sexuality),
    hairColor: allValues(params.hairColor),
    eyeColor: allValues(params.eyeColor),
    pubicHair: allValues(params.pubicHair),
    performances: allValues(params.performances),
    birthplace: allValues(params.birthplace),
    simpCity: allValues(params.simpCity),
    dataColumns: allValues(params.dataColumns),
    dataMode: (allValues(params.dataMode).includes("has")
      ? "has"
      : allValues(params.dataMode).includes("missing")
        ? "missing"
        : "has") as "has" | "missing",
    sort: performerSortOptions.includes(
      requestedSort as (typeof performerSortOptions)[number],
    )
      ? requestedSort
      : "created_at",
    direction: firstValue(params.direction) === "desc" ? "desc" : "asc",
  };
  const requestedPage = Math.max(
    1,
    Number.parseInt(firstValue(params.page), 10) || 1,
  );
  await io();
  const [pageResult, customOptions] = await Promise.all([
    listPerformers({
      ...filters,
      category: filters.category || "all",
      page: requestedPage,
      pageSize,
    }),
    getPerformerCustomOptions(),
  ]);
  const role = await getCurrentRole();
  const categoryCounts = pageResult.categoryCounts;
  const activeCategory = categories.find(
    (category) => category !== "all" && category === filters.category,
  );

  return (
    <>
      <nav className="category-nav" aria-label="Performer categories">
        {categories.map((category) => {
          const count =
            category === "all"
              ? categoryCounts.pornstars +
                categoryCounts["of-models"] +
                categoryCounts.celebrities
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
              <span>{categoryNavLabels[category]}</span>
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
              {activeCategory
                ? categoryNavLabels[activeCategory]
                : "All profiles"}
            </h2>
          </div>
          <p className="result-count" id="profile-result-count">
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
              action="/#profile-result-count"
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
                filters.ageGroup.length > 0 ||
                filters.professions.length > 0 ||
                filters.sexuality.length > 0 ||
                filters.hairColor.length > 0 ||
                filters.eyeColor.length > 0 ||
                filters.pubicHair.length > 0 ||
                filters.performances.length > 0 ||
                filters.birthplace.length > 0 ||
                filters.simpCity.length > 0 ||
                filters.dataColumns.length > 0 ? (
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
                        professions: [],
                        sexuality: [],
                        hairColor: [],
                        eyeColor: [],
                        pubicHair: [],
                        performances: [],
                        birthplace: [],
                        simpCity: [],
                        dataColumns: [],
                        dataMode: "has",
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
                <legend>Profile Info</legend>
                <div className="filter-group__fields">
                  <MultiSelectCombobox
                    label="Nationality"
                    name="nationality"
                    options={customOptions.nationality}
                    preserveOptionText
                    placeholder="Nationality"
                    defaultValue={filters.nationality}
                  />
                  <MultiSelectCombobox
                    label="Ethnicity"
                    name="ethnicity"
                    options={customOptions.ethnicity}
                    preserveOptionText
                    placeholder="Ethnicity"
                    defaultValue={filters.ethnicity}
                  />
                  <MultiSelectCombobox
                    label="Birthplace"
                    name="birthplace"
                    options={pageResult.filterOptions.birthplace}
                    preserveOptionText
                    placeholder="Birthplace"
                    defaultValue={filters.birthplace}
                  />
                  <div className="filter-group__fields filter-group__fields--profile-row">
                    <MultiSelectCombobox
                      label="Age"
                      name="ageGroup"
                      options={customOptions.ageGroup}
                      preserveOptionText
                      placeholder="Age"
                      defaultValue={filters.ageGroup}
                    />
                    <MultiSelectCombobox
                      label="Sexuality"
                      name="sexuality"
                      options={pageResult.filterOptions.sexuality}
                      preserveOptionText
                      placeholder="Sexuality"
                      defaultValue={filters.sexuality}
                    />
                    <MultiSelectCombobox
                      label="Profession"
                      name="professions"
                      options={pageResult.filterOptions.professions}
                      preserveOptionText
                      placeholder="Profession"
                      defaultValue={filters.professions}
                    />
                    <MultiSelectCombobox
                      label="Performances"
                      name="performances"
                      options={pageResult.filterOptions.performances}
                      preserveOptionText
                      placeholder="Performances"
                      defaultValue={filters.performances}
                    />
                  </div>
                </div>
              </fieldset>
              <fieldset className="filter-group filter-group--body">
                <legend>Body</legend>
                <div className="filter-group__fields">
                  <MultiSelectCombobox
                    label="Body Type"
                    name="bodyType"
                    options={customOptions.bodyType}
                    preserveOptionText
                    placeholder="Body Type"
                    defaultValue={filters.bodyType}
                  />
                  <MultiSelectCombobox
                    label="Body Shape"
                    name="bodyShape"
                    options={customOptions.bodyShape}
                    preserveOptionText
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
                    options={customOptions.breastType}
                    preserveOptionText
                    placeholder="Breast Type"
                    defaultValue={filters.breastType}
                  />
                  <MultiSelectCombobox
                    label="Breast Implant Type"
                    name="breastImplantType"
                    options={customOptions.breastImplantType}
                    preserveOptionText
                    placeholder="Breast Implant Type"
                    defaultValue={filters.breastImplantType}
                  />
                  <MultiSelectCombobox
                    label="Breast Size"
                    name="breastSize"
                    options={customOptions.breastSize}
                    preserveOptionText
                    placeholder="Breast Size"
                    defaultValue={filters.breastSize}
                  />
                  <MultiSelectCombobox
                    label="Breast Shape"
                    name="breastShape"
                    options={customOptions.breastShape}
                    preserveOptionText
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
                    options={customOptions.bootyType}
                    preserveOptionText
                    placeholder="Booty Type"
                    defaultValue={filters.bootyType}
                  />
                  <MultiSelectCombobox
                    label="Booty Size"
                    name="bootySize"
                    options={customOptions.bootySize}
                    preserveOptionText
                    placeholder="Booty Size"
                    defaultValue={filters.bootySize}
                  />
                  <MultiSelectCombobox
                    label="Booty Shape"
                    name="bootyShape"
                    options={customOptions.bootyShape}
                    preserveOptionText
                    placeholder="Booty Shape"
                    defaultValue={filters.bootyShape}
                  />
                </div>
              </fieldset>
              <fieldset className="filter-group">
                <legend>Appearance</legend>
                <div className="filter-group__fields filter-group__fields--appearance-row">
                  <MultiSelectCombobox
                    label="Hair Color"
                    name="hairColor"
                    options={pageResult.filterOptions.hairColor}
                    preserveOptionText
                    placeholder="Hair Color"
                    defaultValue={filters.hairColor}
                  />
                  <MultiSelectCombobox
                    label="Eye Color"
                    name="eyeColor"
                    options={pageResult.filterOptions.eyeColor}
                    preserveOptionText
                    placeholder="Eye Color"
                    defaultValue={filters.eyeColor}
                  />
                  <MultiSelectCombobox
                    label="Pubic Hair"
                    name="pubicHair"
                    options={pageResult.filterOptions.pubicHair}
                    placeholder="Pubic Hair"
                    defaultValue={filters.pubicHair}
                  />
                </div>
              </fieldset>
              <fieldset className="filter-group filter-group--simpcity">
                <legend>SimpCity</legend>
                <div className="filter-group__fields">
                  <MultiSelectCombobox
                    label="SimpCity"
                    name="simpCity"
                    options={pageResult.filterOptions.simpCity}
                    preserveOptionText
                    placeholder="SimpCity"
                    defaultValue={filters.simpCity}
                  />
                </div>
              </fieldset>
              <fieldset className="filter-group filter-group--profile-data">
                <legend>Match Profiles With</legend>
                <div className="filter-group__fields filter-group__fields--profile-data-row">
                  <div className="profile-data-mode">
                    <div className="profile-data-mode__switch">
                      <span>Missing value</span>
                      <label className="toggle-switch">
                        <input
                          aria-label="Match profiles with selected fields"
                          name="dataMode"
                          type="checkbox"
                          role="switch"
                          value="has"
                          defaultChecked={filters.dataMode !== "missing"}
                        />
                        <span
                          className="toggle-switch__track"
                          aria-hidden="true"
                        />
                      </label>
                      <span>Has value</span>
                    </div>
                    <input type="hidden" name="dataMode" value="missing" />
                  </div>
                  <MultiSelectCombobox
                    label="Profile fields"
                    name="dataColumns"
                    options={profileDataFilterOptions}
                    preserveOptionText
                    searchable={false}
                    placeholder="Select fields"
                    defaultValue={filters.dataColumns}
                  />
                </div>
              </fieldset>
              <div className="filter-bar__actions filter-bar__actions--profile-data">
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
                      canFavorite={role === "editor"}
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
          Create Profile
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
