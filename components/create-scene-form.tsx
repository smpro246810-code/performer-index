"use client";

import DatePicker from "react-datepicker";
import { zodResolver } from "@hookform/resolvers/zod";
import { startTransition, useActionState, useEffect } from "react";
import {
  Controller,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";
import { createScene, updateScene } from "@/app/actions/scenes";
import { SearchableSelect } from "@/components/searchable-select";
import {
  readSceneReturnPosition,
  SceneDetailBack,
} from "@/components/scene-detail-back";
import {
  sceneFormSections,
  type SceneFormField,
} from "@/lib/scene-form-fields";
import { sceneFormSchema, type SceneFormValues } from "@/lib/scene-form-schema";

const sceneFieldLabels: Record<string, string> = {
  title: "Title",
  studio: "Network/Studio",
  site: "Site/Webserie",
  sourceUrl: "Source URL",
  releaseDate: "Release Date",
  duration: "Duration",
  durationHours: "Hours",
  durationMinutes: "Minutes",
  durationSeconds: "Seconds",
  thumbnailUrls: "Thumbnail URLs",
  videoStillUrls: "Video Stills URLs",
  pictureSets: "Picture Sets",
  videoLinks: "Video Links",
  data18Urls: "Data18/IAFD URL",
  telegramLink: "Telegram Link",
  isVrVideo: "Is VR Video?",
  teleSave: "TeleSave?",
  maleTagPartners: "Male Tag Partners",
  femaleTagPartners: "Female Tag Partners",
  transTagPartners: "Trans Tag Partners",
};

function asLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : null;
}

function toIsoDate(value: Date | null): string {
  if (!value) return "";
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function FieldControl({
  field,
  register,
  control,
  errors,
  distributors,
  studios,
  selectedDistributor,
  selectedSite,
  selectedTeleSave,
  onDistributorChange,
}: {
  field: SceneFormField;
  register: UseFormRegister<SceneFormValues>;
  control: Control<SceneFormValues>;
  errors: FieldErrors<SceneFormValues>;
  distributors: readonly string[];
  studios: readonly string[];
  selectedDistributor: string;
  selectedSite: string;
  selectedTeleSave: string;
  onDistributorChange: (value: string) => void;
}) {
  if (field.name === "telegramLink" && selectedTeleSave !== "true") {
    return null;
  }

  const id = `scene-${field.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const formError =
    field.kind === "duration"
      ? (errors.durationHours?.message ??
        errors.durationMinutes?.message ??
        errors.durationSeconds?.message)
      : errors[field.name as keyof SceneFormValues]?.message;
  const optionError =
    field.name === "studio" &&
    selectedDistributor &&
    !distributors.includes(selectedDistributor)
      ? "This Network/Studio is no longer an available option. Select a current option."
      : field.name === "site" && selectedSite && !studios.includes(selectedSite)
        ? selectedDistributor
          ? "This Site/Webserie is not mapped to the selected Network/Studio. Select a current option."
          : "Select a Network/Studio with a mapped Site/Webserie."
        : undefined;
  const error = formError ?? optionError;
  const controlProps = {
    id,
    "aria-label": field.name,
    "aria-required": field.required || undefined,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  };

  let input;
  if (field.kind === "date") {
    input = (
      <Controller
        name="releaseDate"
        control={control}
        render={({ field: dateField }) => (
          <>
            <DatePicker
              id={id}
              selected={asLocalDate(dateField.value)}
              onChange={(date: Date | null) =>
                dateField.onChange(toIsoDate(date))
              }
              onBlur={dateField.onBlur}
              dateFormat="dd MMMM yyyy"
              showMonthDropdown
              showYearDropdown
              selectsRange={false}
              selectsMultiple={false}
              dropdownMode="select"
              yearDropdownItemNumber={100}
              scrollableYearDropdown
              isClearable
              placeholderText={sceneFieldLabels.releaseDate}
              name="releaseDate-display"
              className="performer-form__date-input"
              aria-label="Release date"
              aria-invalid={error ? "true" : "false"}
              aria-describedby={error ? `${id}-error` : undefined}
              autoComplete="off"
            />
            <input
              type="hidden"
              name={dateField.name}
              value={dateField.value}
            />
          </>
        )}
      />
    );
  } else if (field.kind === "duration") {
    input = (
      <div className="scene-duration-inputs">
        <div className="scene-duration-part">
          <input
            id={id}
            {...register("durationHours")}
            type="number"
            min="0"
            step="1"
            placeholder="hours"
            aria-label="Duration hours"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <span>hr</span>
        </div>
        <div className="scene-duration-part">
          <input
            {...register("durationMinutes")}
            type="number"
            min="0"
            max="59"
            step="1"
            placeholder="minutes"
            aria-label="Duration minutes"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <span>min</span>
        </div>
        <div className="scene-duration-part">
          <input
            {...register("durationSeconds")}
            type="number"
            min="0"
            max="59"
            step="1"
            placeholder="seconds"
            aria-label="Duration seconds"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <span>sec</span>
        </div>
      </div>
    );
  } else if (field.kind === "array") {
    input = (
      <textarea
        {...register(field.name as keyof SceneFormValues)}
        {...controlProps}
        rows={3}
        placeholder={sceneFieldLabels[field.name]}
      />
    );
  } else if (field.kind === "boolean") {
    input = (
      <Controller
        name={field.name as "isVrVideo" | "teleSave"}
        control={control}
        render={({ field: selectField }) => (
          <select
            {...controlProps}
            name={selectField.name}
            ref={selectField.ref}
            onBlur={selectField.onBlur}
            onChange={selectField.onChange}
            value={selectField.value}
            className={`performer-form__select${selectField.value ? "" : " is-placeholder"}`}
          >
            <option value="" disabled>
              {sceneFieldLabels[field.name]}
            </option>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        )}
      />
    );
  } else if (field.name === "studio" || field.name === "site") {
    const name = field.name;
    const options = name === "studio" ? distributors : studios;
    input = (
      <Controller
        name={name}
        control={control}
        render={({ field: selectField }) => (
          <SearchableSelect
            id={id}
            label={sceneFieldLabels[name]}
            value={selectField.value}
            options={options}
            placeholder={
              name === "site" && !selectedDistributor
                ? "Select Network/Studio first"
                : name === "site" && !studios.length
                  ? "No studios available"
                  : sceneFieldLabels[name]
            }
            searchPlaceholder={`Search ${sceneFieldLabels[name]}...`}
            disabled={name === "site" && !studios.length}
            invalid={Boolean(error)}
            describedBy={error ? `${id}-error` : undefined}
            onChange={(value) => {
              selectField.onChange(value);
              if (name === "studio") onDistributorChange(value);
            }}
          />
        )}
      />
    );
  } else {
    input = (
      <input
        {...register(field.name as keyof SceneFormValues)}
        {...controlProps}
        type={field.name === "telegramLink" ? "url" : "text"}
        placeholder={sceneFieldLabels[field.name]}
      />
    );
  }

  return (
    <div
      className={`performer-form__field${field.name === "title" ? " performer-form__field--scene-title" : ""}`}
    >
      <label className="performer-form__label" htmlFor={id}>
        {sceneFieldLabels[field.name]}
        {field.required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {input}
      {error ? (
        <small className="performer-form__field-error" id={`${id}-error`}>
          {String(error)}
        </small>
      ) : null}
    </div>
  );
}

const defaultValues: SceneFormValues = {
  performerId: "",
  title: "",
  releaseDate: "",
  durationHours: "",
  durationMinutes: "",
  durationSeconds: "",
  studio: "",
  site: "",
  thumbnailUrls: "",
  videoStillUrls: "",
  pictureSets: "",
  sourceUrl: "",
  videoLinks: "",
  data18Urls: "",
  telegramLink: "",
  isVrVideo: "",
  teleSave: "",
  maleTagPartners: "",
  femaleTagPartners: "",
  transTagPartners: "",
};

export function SceneForm({
  performerId,
  cancelHref,
  distributors,
  studiosByDistributor,
  initialValues,
  sceneId,
}: {
  performerId: string;
  cancelHref: string;
  distributors: string[];
  studiosByDistributor: Record<string, string[]>;
  initialValues?: Partial<SceneFormValues>;
  sceneId?: string;
}) {
  const action = sceneId ? updateScene.bind(null, sceneId) : createScene;
  const [state, formAction, pending] = useActionState(action, {});
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<SceneFormValues>({
    resolver: zodResolver(sceneFormSchema),
    defaultValues: { ...defaultValues, ...initialValues, performerId },
    mode: "onBlur",
  });

  useEffect(() => {
    reset({ ...defaultValues, ...initialValues, performerId });
  }, [initialValues, performerId, reset]);

  const selectedDistributor = useWatch({ control, name: "studio" });
  const selectedSite = useWatch({ control, name: "site" });
  const selectedTeleSave = useWatch({ control, name: "teleSave" });
  const studios = selectedDistributor
    ? (studiosByDistributor[selectedDistributor] ?? [])
    : [];

  const submitValidForm = (values: SceneFormValues) => {
    if (values.studio.trim() && !distributors.includes(values.studio.trim()))
      return;
    if (
      values.site.trim() &&
      !(studiosByDistributor[values.studio.trim()] ?? []).includes(
        values.site.trim(),
      )
    )
      return;
    const formData = new FormData();
    for (const [name, value] of Object.entries(values)) {
      if (Array.isArray(value))
        value.forEach((item) => formData.append(name, item));
      else formData.set(name, value);
    }
    const savedReturn = readSceneReturnPosition();
    if (savedReturn) formData.set("returnTo", savedReturn.href);
    startTransition(() => formAction(formData));
  };

  return (
    <form
      onSubmit={handleSubmit(submitValidForm)}
      className="performer-form scene-performer-form"
      noValidate
    >
      <input type="hidden" {...register("performerId")} />
      <div className="performer-form__layout">
        {sceneFormSections.map((section) => (
          <fieldset
            className={`performer-form__section performer-form__section--${section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            key={section.title}
          >
            <legend>{section.title}</legend>
            <div className="performer-form__grid">
              {section.fields
                .filter(
                  (field) =>
                    ![
                      "femaleTagPartners",
                      "maleTagPartners",
                      "transTagPartners",
                    ].includes(field.name),
                )
                .map((field) => (
                  <FieldControl
                    key={field.name}
                    field={field}
                    register={register}
                    control={control}
                    errors={errors}
                    distributors={distributors}
                    studios={studios}
                    selectedDistributor={selectedDistributor}
                    selectedSite={selectedSite}
                    selectedTeleSave={selectedTeleSave}
                    onDistributorChange={() =>
                      setValue("site", "", { shouldValidate: true })
                    }
                  />
                ))}
              {section.title === "Scene Details" ? (
                <div className="scene-tag-partners-row">
                  {section.fields
                    .filter((field) =>
                      [
                        "femaleTagPartners",
                        "maleTagPartners",
                        "transTagPartners",
                      ].includes(field.name),
                    )
                    .map((field) => (
                      <FieldControl
                        key={field.name}
                        field={field}
                        register={register}
                        control={control}
                        errors={errors}
                        distributors={distributors}
                        studios={studios}
                        selectedDistributor={selectedDistributor}
                        selectedSite={selectedSite}
                        selectedTeleSave={selectedTeleSave}
                        onDistributorChange={() =>
                          setValue("site", "", { shouldValidate: true })
                        }
                      />
                    ))}
                </div>
              ) : null}
            </div>
          </fieldset>
        ))}
      </div>
      {state.error ? (
        <p className="performer-form__error" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="performer-form__actions">
        <SceneDetailBack className="performer-form__cancel" href={cancelHref}>
          Cancel
        </SceneDetailBack>
        <button
          className="performer-form__save"
          type="submit"
          disabled={pending}
        >
          {pending ? "Saving…" : sceneId ? "Update Scene" : "Create Scene"}
        </button>
      </div>
    </form>
  );
}
