import Link from "next/link";
import { ProfileDetailSkeleton } from "@/components/profile-detail-skeleton";

export default function Loading() {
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
        <span
          className="detail-loading__header-placeholder"
          aria-hidden="true"
        />
      </header>

      <ProfileDetailSkeleton />

      <footer className="site-footer">
        <span>Performer Index</span>
        <span
          className="detail-loading__footer-placeholder"
          aria-hidden="true"
        />
      </footer>
    </main>
  );
}
