export function ProfileDetailSkeleton() {
  return (
    <article
      className="detail-page detail-page--loading"
      aria-label="Loading profile details"
      aria-busy="true"
      role="status"
    >
      <div className="detail-hero">
        <div className="detail-hero__image">
          <div className="detail-skeleton__image" />
        </div>
        <div className="detail-hero__copy">
          <div className="detail-skeleton__title" />
          <div className="detail-hero__sections">
            {Array.from({ length: 3 }, (_, sectionIndex) => (
              <section className="detail-hero__section" key={sectionIndex}>
                <div className="detail-skeleton__heading" />
                {Array.from(
                  { length: sectionIndex === 0 ? 3 : 2 },
                  (_, rowIndex) => (
                    <div className="detail-skeleton__hero-row" key={rowIndex}>
                      <span />
                      <span />
                    </div>
                  ),
                )}
              </section>
            ))}
          </div>
        </div>
      </div>

      <section className="detail-gallery" aria-hidden="true">
        <div className="detail-section-heading">
          <div className="detail-skeleton__section-title" />
          <div className="detail-skeleton__count" />
        </div>
        <div className="detail-gallery__grid">
          {Array.from({ length: 5 }, (_, index) => (
            <div className="detail-gallery__image" key={index}>
              <div className="detail-skeleton__image" />
            </div>
          ))}
        </div>
      </section>

      <section className="detail-fields" aria-hidden="true">
        <div className="detail-section-heading">
          <div className="detail-skeleton__section-title" />
        </div>
        <div className="detail-fields__grid">
          {Array.from({ length: 2 }, (_, columnIndex) => (
            <div className="detail-fields__column" key={columnIndex}>
              {Array.from({ length: 4 }, (_, groupIndex) => (
                <div className="detail-field-group" key={groupIndex}>
                  {Array.from({ length: 2 }, (_, rowIndex) => (
                    <div className="detail-skeleton__detail-row" key={rowIndex}>
                      <span />
                      <span />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
