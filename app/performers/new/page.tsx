import { Suspense } from "react";
import Link from "next/link";
import { CreatePerformerForm } from "@/components/create-performer-form";
import { getPerformerCustomOptions } from "@/lib/custom-options";
import { requireEditor } from "@/lib/auth/roles";

export default function NewPerformerPage() {
  return (
    <Suspense
      fallback={
        <main className="site-shell performer-create-page">
          <p role="status">Loading performer form…</p>
        </main>
      }
    >
      <NewPerformerContent />
    </Suspense>
  );
}

async function NewPerformerContent() {
  await requireEditor();
  const options = await getPerformerCustomOptions();

  return (
    <main className="site-shell performer-create-page">
      <div className="performer-create-page__heading">
        <Link className="performer-create-page__back" href="/">
          ← Back to profiles
        </Link>
        {/* <p className="eyebrow eyebrow--muted">ADMIN WORKSPACE</p> */}
        <h1>Create performer</h1>
        <p>
          Only the Name and Category are Mandatory; the remaining fields can be
          filled in later.
        </p>
      </div>

      <CreatePerformerForm options={options} />
    </main>
  );
}
