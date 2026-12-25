"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  deletePerformer,
  type DeletePerformerState,
} from "@/app/actions/performers";

const initialState: DeletePerformerState = {};

export function DeletePerformerButton({
  performerId,
  performerName,
}: {
  performerId: string;
  performerName: string;
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [state, formAction, pending] = useActionState(
    deletePerformer.bind(null, performerId),
    initialState,
  );

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  function closeDialog() {
    if (pending) return;
    setClosing(true);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      setOpen(false);
      setClosing(false);
      closeTimer.current = null;
    }, 180);
  }

  return (
    <>
      <button
        className="performer-delete-link"
        type="button"
        onClick={() => {
          if (closeTimer.current) clearTimeout(closeTimer.current);
          closeTimer.current = null;
          setClosing(false);
          setOpen(true);
        }}
      >
        Delete Profile
      </button>
      {open ? (
        <div
          className={`performer-delete-dialog-backdrop${closing ? " is-closing" : ""}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <section
            aria-labelledby="delete-performer-title"
            aria-describedby="delete-performer-message"
            aria-modal="true"
            className={`performer-delete-dialog${closing ? " is-closing" : ""}`}
            role="dialog"
          >
            <p className="performer-delete-dialog__eyebrow">DELETE PROFILE</p>
            <h2 id="delete-performer-title">Delete {performerName}?</h2>
            <p
              className="performer-delete-dialog__message"
              id="delete-performer-message"
            >
              This permanently deletes the performer profile and its scene
              links. The scene records themselves will remain.
            </p>
            {state.error ? (
              <p className="performer-delete-dialog__error" role="alert">
                {state.error}
              </p>
            ) : null}
            <form
              action={formAction}
              className="performer-delete-dialog__actions"
            >
              <button
                className="performer-delete-dialog__cancel"
                disabled={pending}
                onClick={closeDialog}
                type="button"
              >
                Cancel
              </button>
              <button
                className="performer-delete-dialog__confirm"
                disabled={pending}
                type="submit"
              >
                {pending ? "Deleting…" : "Delete profile"}
              </button>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
