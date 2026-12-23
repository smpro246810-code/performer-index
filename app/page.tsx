import Image from "next/image";
import Link from "next/link";
import { ProfileImage } from "@/components/profile-image";
import {
  categoryLabels,
  getFilterOptions,
  getPerformers,
  queryPerformers,
  type Category,
  type PerformerSort,
} from "@/lib/performers";
import { getAllowedImageSource } from "@/lib/image-hosts";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const pageSize = 24;
const categories: Array<Category | "all"> = [
  "all",
  "pornstars",
  "of-models",
  "celebrities",
];

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function queryHref(
  filters: {
    q: string;
    category: string;
    nationality: string;
    ethnicity: string;
    bodyType: string;
    sort: string;
  },
  page: number,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

function displayValue(value: string | undefined, fallback = "Not listed") {
  return value?.trim() || fallback;
}

function ProfileCard({
  performer,
}: {
  performer: ReturnType<typeof getPerformers>[number];
}) {
  const imageSrc = getAllowedImageSource(performer.imageUrls[0]);

  return (
    <article className="profile-card">
      <Link
        className="profile-card__link"
        href={`/performers/${encodeURIComponent(performer.id)}`}
        aria-label={`View ${performer.name}'s profile`}
      >
        <div className="profile-card__image">
          {imageSrc ? (
            <ProfileImage
              src={imageSrc}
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
          <span className="profile-card__category">
            {categoryLabels[performer.category]}
          </span>
        </div>
        <div className="profile-card__body">
          <div className="profile-card__heading">
            <h2>{performer.name}</h2>
            <span className="profile-card__arrow" aria-hidden="true">
              ↗
            </span>
          </div>
          <p className="profile-card__meta">
            {displayValue(performer.fields.Nationality, "Nationality not listed")}
            {performer.fields["Age Group"]?.trim()
              ? ` · ${performer.fields["Age Group"].trim()}`
              : ""}
          </p>
          <div className="profile-card__tags">
            {performer.fields["Body Type"]?.trim() ? (
              <span>{performer.fields["Body Type"].trim()}</span>
            ) : null}
            {performer.fields.Ethnicity?.trim() ? (
              <span>{performer.fields.Ethnicity.trim()}</span>
            ) : null}
          </div>
        </div>
      </Link>
    </article>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const filters = {
    q: firstValue(params.q).trim(),
    category: firstValue(params.category),
    nationality: firstValue(params.nationality),
    ethnicity: firstValue(params.ethnicity),
    bodyType: firstValue(params.bodyType),
    sort: firstValue(params.sort) || "name-asc",
  };
  const requestedPage = Math.max(1, Number.parseInt(firstValue(params.page), 10) || 1);
  const allPerformers = getPerformers();
  const filterOptions = getFilterOptions(allPerformers);
  const categoryCounts = queryPerformers(allPerformers, { sort: "name-asc" })
    .categoryCounts;
  const result = queryPerformers(allPerformers, {
    ...filters,
    sort: filters.sort as PerformerSort,
    page: requestedPage,
    pageSize,
  });
  const currentPage = Math.min(requestedPage, Math.max(1, result.totalPages));
  const pageResult =
    currentPage === requestedPage
      ? result
      : queryPerformers(allPerformers, {
          ...filters,
          sort: filters.sort as PerformerSort,
          page: currentPage,
          pageSize,
        });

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
          <span className="status-dot" aria-hidden="true" />
          Private collection
        </div>
      </header>

      <section className="hero">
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
            <strong>{allPerformers.length.toLocaleString()}</strong>
            <span>profiles in your index</span>
          </div>
        </div>
        <div className="hero__decoration" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </section>

      <nav className="category-nav" aria-label="Performer categories">
        {categories.map((category) => {
          const label = category === "all" ? "All profiles" : categoryLabels[category];
          const count =
            category === "all"
              ? allPerformers.length
              : (categoryCounts[category] ?? 0);
          const active = filters.category === category || (!filters.category && category === "all");

          return (
            <Link
              key={category}
              href={category === "all" ? "/" : `/?category=${category}`}
              className={`category-tab${active ? " is-active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span>{label}</span>
              <span className="category-tab__count">{count}</span>
            </Link>
          );
        })}
      </nav>

      <section className="directory" aria-labelledby="directory-title">
        <div className="directory__heading">
          <div>
            <p className="eyebrow eyebrow--muted">THE COLLECTION</p>
            <h2 id="directory-title">
              {filters.category && categoryLabels[filters.category as Category]
                ? categoryLabels[filters.category as Category]
                : "All profiles"}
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

        <form className="filter-bar" action="/" method="get">
          {filters.category ? (
            <input type="hidden" name="category" value={filters.category} />
          ) : null}
          <label className="search-field">
            <span className="sr-only">Search names and details</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="search-field__icon"
            >
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 5 5" />
            </svg>
            <input
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder="Search names, aliases, details..."
            />
            {filters.q ? (
              <Link className="search-clear" href={queryHref({ ...filters, q: "" }, 1)}>
                Clear
              </Link>
            ) : null}
          </label>

          <label className="select-field">
            <span className="sr-only">Nationality</span>
            <select name="nationality" defaultValue={filters.nationality}>
              <option value="">All nationalities</option>
              {filterOptions.nationalities.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className="select-field">
            <span className="sr-only">Ethnicity</span>
            <select name="ethnicity" defaultValue={filters.ethnicity}>
              <option value="">All ethnicities</option>
              {filterOptions.ethnicities.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className="select-field">
            <span className="sr-only">Body type</span>
            <select name="bodyType" defaultValue={filters.bodyType}>
              <option value="">All body types</option>
              {filterOptions.bodyTypes.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className="select-field select-field--sort">
            <span className="sr-only">Sort profiles</span>
            <select name="sort" defaultValue={filters.sort}>
              <option value="name-asc">Name A–Z</option>
              <option value="name-desc">Name Z–A</option>
              <option value="nationality">Nationality</option>
            </select>
          </label>
          <button className="filter-submit" type="submit">
            Apply
          </button>
        </form>

        {pageResult.records.length ? (
          <>
            <div className="profile-grid">
              {pageResult.records.map((performer) => (
                <ProfileCard key={`${performer.category}:${performer.id}`} performer={performer} />
              ))}
            </div>
            {pageResult.totalPages > 1 ? (
              <nav className="pagination" aria-label="Profile pages">
                <span>
                  Page {pageResult.page} of {pageResult.totalPages}
                </span>
                <div className="pagination__actions">
                  {pageResult.page > 1 ? (
                    <Link
                      className="pagination__button"
                      href={queryHref(filters, pageResult.page - 1)}
                      rel="prev"
                    >
                      ← Previous
                    </Link>
                  ) : null}
                  {pageResult.page < pageResult.totalPages ? (
                    <Link
                      className="pagination__button pagination__button--next"
                      href={queryHref(filters, pageResult.page + 1)}
                      rel="next"
                    >
                      Next →
                    </Link>
                  ) : null}
                </div>
              </nav>
            ) : null}
          </>
        ) : allPerformers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon" aria-hidden="true">
              <span>PI</span>
            </div>
            <p className="eyebrow eyebrow--muted">READY WHEN YOU ARE</p>
            <h3>Your collection starts here.</h3>
            <p>
              Export the three spreadsheet tabs as CSV and run the importer to
              add your first profiles. Your sheet stays the source of truth.
            </p>
            <code>npm run import:sheet -- --pornstars … --of-models … --celebrities …</code>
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

      <footer className="site-footer">
        <span>Performer Index</span>
        <span>Made for your own collection.</span>
      </footer>
    </main>
  );
}
