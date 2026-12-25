"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { deleteScene, type DeleteSceneState } from "@/app/actions/scenes";
import { readSceneReturnPosition } from "@/components/scene-detail-back";

const initialState: DeleteSceneState = {};

export function DeleteSceneButton({
  sceneId,
  performerId,
  performerName,
  sceneTitle,
}: {
  sceneId: string;
  performerId: string;
  performerName: string;
  sceneTitle: string;
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const returnToRef = useRef<HTMLInputElement>(null);
  const [state, formAction, pending] = useActionState(
    deleteScene.bind(null, sceneId, performerId),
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
        className="scene-detail__action-button scene-detail__action-button--delete"
        type="button"
        onClick={() => {
          if (closeTimer.current) clearTimeout(closeTimer.current);
          closeTimer.current = null;
          setClosing(false);
          setOpen(true);
        }}
      >
        Delete Scene
      </button>
      {open ? (
        <div
          className={`performer-delete-dialog-backdrop${closing ? " is-closing" : ""}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <section
            aria-labelledby="delete-scene-title"
            aria-describedby="delete-scene-message"
            aria-modal="true"
            className={`performer-delete-dialog${closing ? " is-closing" : ""}`}
            role="dialog"
          >
            <p className="performer-delete-dialog__eyebrow">DELETE SCENE</p>
            <h2 id="delete-scene-title">Delete {sceneTitle}?</h2>
            <p
              className="performer-delete-dialog__message"
              id="delete-scene-message"
            >
              This permanently deletes the scene and its performer links. This
              action cannot be undone.
            </p>
            {state.error ? (
              <p className="performer-delete-dialog__error" role="alert">
                {state.error}
              </p>
            ) : null}
            <form
              action={formAction}
              className="performer-delete-dialog__actions"
              onSubmit={() => {
                if (returnToRef.current) {
                  returnToRef.current.value =
                    readSceneReturnPosition()?.href ?? "";
                }
              }}
            >
              <input name="returnTo" ref={returnToRef} type="hidden" />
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
                {pending ? "Deleting…" : "Delete Scene"}
              </button>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
