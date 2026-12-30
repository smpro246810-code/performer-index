"use client";

import Link from "next/link";
import DatePicker from "react-datepicker";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Controller,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { startTransition, useActionState, useEffect } from "react";
import { createPerformer, updatePerformer } from "@/app/actions/performers";
import { MultiSelectCombobox } from "@/components/multi-select-combobox";
import type { PerformerCustomOptions } from "@/lib/custom-options";
import {
  performerFormSections,
  type PerformerFormField,
} from "@/lib/performer-form-fields";
import {
  performerFormSchema,
  type PerformerFormValues,
} from "@/lib/performer-form-schema";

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
  options,
  setValue,
}: {
  field: PerformerFormField;
  register: UseFormRegister<PerformerFormValues>;
  control: Control<PerformerFormValues>;
  errors: FieldErrors<PerformerFormValues>;
  options: PerformerCustomOptions;
  setValue: UseFormSetValue<PerformerFormValues>;
}) {
  const id = `performer-${field.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const formError = errors[field.name]?.message;
  const currentValue = useWatch({ control, name: field.name });
  const selectedCategory = useWatch({ control, name: "Category" });
  if (field.kind === "gender" && selectedCategory !== "pornstars") return null;
  const optionValues =
    field.kind === "options" && field.optionsKey
      ? options[field.optionsKey]
      : [];
  const selectedOptionValues =
    field.kind === "options"
      ? field.multiple
        ? (currentValue ?? "").split("\n").filter(Boolean)
        : currentValue
          ? [currentValue]
          : []
      : [];
  const unmatchedOptions = selectedOptionValues.filter(
    (value) => !optionValues.includes(value),
  );
  const optionError =
    unmatchedOptions.length > 0
      ? `Saved value${unmatchedOptions.length > 1 ? "s aren't" : " isn't"} available in the current options. Choose${unmatchedOptions.length > 1 ? " valid values" : " a valid value"}.`
      : undefined;
  const error = formError ?? optionError;
  const errorId = error ? `${id}-error` : undefined;
  const controlProps = {
    id,
    "aria-label": field.name,
    "aria-required": field.required || undefined,
    "aria-invalid": Boolean(error),
    "aria-describedby": errorId,
  };
  const selectClassName = `performer-form__select${currentValue ? "" : " is-placeholder"}`;
  let input;

  if (field.kind === "date") {
    input = (
      <Controller
        name={field.name}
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
              maxDate={new Date()}
              isClearable
              placeholderText={field.name}
              name={`${field.name}-display`}
              className="performer-form__date-input"
              aria-label={field.name}
              aria-invalid={error ? "true" : "false"}
              aria-describedby={errorId}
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
  } else if (field.kind === "options" && field.optionsKey && field.multiple) {
    input = (
      <Controller
        name={field.name}
        control={control}
        render={({ field: optionField }) => (
          <div aria-invalid={Boolean(error)} aria-describedby={errorId}>
            <MultiSelectCombobox
              label={field.name}
              name={`${field.name}-option`}
              options={options[field.optionsKey!]}
              placeholder={field.name}
              searchPlaceholder=""
              defaultValue={[]}
              selectedValues={
                optionField.value
                  ? optionField.value.split("\n").filter(Boolean)
                  : []
              }
              onSelectionChange={(selected) =>
                optionField.onChange(selected.join("\n"))
              }
            />
          </div>
        )}
      />
    );
  } else if (field.kind === "options" && field.optionsKey) {
    input = (
      <select
        {...register(field.name)}
        {...controlProps}
        className={selectClassName}
        defaultValue=""
      >
        <option value="" disabled>
          {field.name}
        </option>
        {options[field.optionsKey].map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  } else if (field.kind === "array") {
    input = (
      <textarea
        {...register(field.name)}
        {...controlProps}
        rows={3}
        placeholder={field.name}
      />
    );
  } else if (field.kind === "category") {
    const categoryRegistration = register(field.name);
    input = (
      <select
        {...categoryRegistration}
        {...controlProps}
        className={selectClassName}
        defaultValue=""
        onChange={(event) => {
          categoryRegistration.onChange(event);
          if (event.target.value !== "pornstars") {
            setValue("Gender", "", { shouldDirty: true });
          }
        }}
      >
        <option value="" disabled>
          {field.name}
        </option>
        <option value="pornstars">Pornstar</option>
        <option value="of-models">OF Model</option>
        <option value="celebrities">Celebrity</option>
      </select>
    );
  } else if (field.kind === "gender") {
    input = (
      <select
        {...register(field.name)}
        {...controlProps}
        className={selectClassName}
        defaultValue=""
      >
        <option value="" disabled>
          Gender
        </option>
        <option value="Female">Female</option>
        <option value="Male">Male</option>
        <option value="Trans">Trans</option>
      </select>
    );
  } else if (field.kind === "boolean") {
    input = (
      <select
        {...register(field.name)}
        {...controlProps}
        className={selectClassName}
        defaultValue=""
      >
        <option value="">{field.name}</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    );
  } else {
    input = (
      <input
        {...register(field.name)}
        {...controlProps}
        type={field.kind === "number" ? "number" : "text"}
        step={
          field.kind === "number"
            ? field.name === "Rank" || field.name === "Age"
              ? "1"
              : "any"
            : undefined
        }
        placeholder={field.placeholder ?? field.name}
      />
    );
  }

  return (
    <div className="performer-form__field">
      <label
        className="performer-form__label"
        htmlFor={field.kind === "options" && field.multiple ? undefined : id}
      >
        {field.name}
        {field.required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {input}
      {field.help ? <small>{field.help}</small> : null}
      {error ? (
        <small className="performer-form__field-error" id={errorId}>
          {error}
        </small>
      ) : null}
    </div>
  );
}

const defaultValues = Object.fromEntries(
  performerFormSections.flatMap((section) =>
    section.fields.map((field) => [field.name, ""]),
  ),
) as PerformerFormValues;

export function CreatePerformerForm({
  options,
  initialValues,
  performerId,
  cancelHref = "/",
}: {
  options: PerformerCustomOptions;
  initialValues?: Partial<PerformerFormValues>;
  performerId?: string;
  cancelHref?: string;
}) {
  const action = performerId
    ? updatePerformer.bind(null, performerId)
    : createPerformer;
  const [state, formAction, pending] = useActionState(action, {});
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<PerformerFormValues>({
    resolver: zodResolver(performerFormSchema),
    defaultValues: { ...defaultValues, ...initialValues },
    mode: "onBlur",
  });

  useEffect(() => {
    reset({ ...defaultValues, ...initialValues });
  }, [initialValues, reset]);

  const submitValidForm = (values: PerformerFormValues) => {
    const formData = new FormData();
    for (const [name, value] of Object.entries(values))
      formData.set(name, value);
    startTransition(() => formAction(formData));
  };

  const renderSection = (section: (typeof performerFormSections)[number]) => (
    <fieldset
      className={`performer-form__section performer-form__section--${section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
      key={section.title}
    >
      <legend>{section.title}</legend>
      <div className="performer-form__grid">
        {section.fields.map((field) => (
          <FieldControl
            field={field}
            register={register}
            control={control}
            errors={errors}
            options={options}
            setValue={setValue}
            key={field.name}
          />
        ))}
      </div>
    </fieldset>
  );

  return (
    <form
      onSubmit={handleSubmit(submitValidForm)}
      className="performer-form"
      noValidate
    >
      <div className="performer-form__layout">
        {performerFormSections.map((section) => {
          if (section.title === "Body") {
            return (
              <div className="performer-form__body-row" key="body-row">
                {performerFormSections
                  .filter(
                    (item) =>
                      item.title === "Body" ||
                      item.title === "Boob" ||
                      item.title === "Butt",
                  )
                  .map(renderSection)}
              </div>
            );
          }
          if (section.title === "Boob" || section.title === "Butt") return null;
          return renderSection(section);
        })}
      </div>

      {state.error ? (
        <p className="performer-form__error" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="performer-form__actions">
        <Link className="performer-form__cancel" href={cancelHref}>
          Cancel
        </Link>
        <button
          className="performer-form__save"
          type="submit"
          disabled={pending}
        >
          {pending
            ? "Saving…"
            : performerId
              ? "Update Profile"
              : "Create Profile"}
        </button>
      </div>
    </form>
  );
}
