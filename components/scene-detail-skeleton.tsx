export function SceneDetailSkeleton() {
  return (
    <main
      className="site-shell scene-detail-page scene-detail-page--loading"
      aria-label="Loading scene details"
      aria-busy="true"
      role="status"
    >
      <div className="scene-detail-skeleton__back" />
      <article className="scene-detail">
        <header className="scene-detail__heading">
          <div className="detail-skeleton__heading" />
          <div className="detail-skeleton__title" />
          <div className="scene-detail-skeleton__performers" />
        </header>
        <div className="scene-detail__media">
          <div className="scene-detail__thumbnail">
            <div className="scene-detail-skeleton__banner" />
          </div>
          <div className="scene-detail__below">
            <div className="scene-detail__facts">
              {Array.from({ length: 4 }, (_, index) => (
                <div className="scene-detail-skeleton__fact" key={index} />
              ))}
            </div>
            <div className="scene-detail-skeleton__watch" />
          </div>
        </div>
        <section className="scene-detail__metadata" aria-hidden="true">
          <div className="detail-skeleton__section-title" />
          <div className="scene-detail-skeleton__metadata-grid">
            {Array.from({ length: 6 }, (_, index) => (
              <div className="detail-skeleton__detail-row" key={index}>
                <span />
                <span />
              </div>
            ))}
          </div>
        </section>
      </article>
    </main>
  );
}
