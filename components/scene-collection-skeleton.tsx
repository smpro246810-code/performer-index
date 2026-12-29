export function SceneCollectionSkeleton() {
  return (
    <main
      className="site-shell scene-collection-page"
      aria-label="Loading scene collection"
      aria-busy="true"
      role="status"
    >
      <header className="site-header">
        <div className="scene-collection-skeleton__brand">
          <span>pi</span>
          <span>performerindex</span>
        </div>
        <div className="scene-collection-skeleton__back" />
      </header>
      <section className="scene-collection-heading">
        <div className="scene-collection-skeleton__eyebrow" />
        <div className="scene-collection-skeleton__title-row">
          <div className="scene-collection-skeleton__title" />
          <div className="scene-collection-skeleton__count" />
        </div>
      </section>
      <div
        aria-hidden="true"
        className="scene-grid scene-collection-skeleton__grid"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <div className="scene-skeleton" key={index}>
            <div className="scene-skeleton__topline" />
            <div className="scene-skeleton__image" />
            <div className="scene-skeleton__title" />
            <div className="scene-skeleton__line" />
            <div className="scene-skeleton__line scene-skeleton__line--short" />
          </div>
        ))}
      </div>
    </main>
  );
}
