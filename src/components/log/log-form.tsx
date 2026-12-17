"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type SubmitEvent,
} from "react";
import { saveOwnership } from "@/app/log/actions";
import {
  describedBy,
  MILEAGE_INPUT_MAX_LENGTH,
  MONTHS,
  ownershipYears,
  type OwnershipFormState,
  type OwnershipFormValues,
} from "@/components/log/ownership-fields";
import { RatingInput } from "@/components/log/rating-input";
import { VehiclePicker, type ChosenVehicle } from "@/components/log/vehicle-picker";
import { SectionHeading } from "@/components/section-heading";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  FieldError,
  FormMessage,
  Hint,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { REVIEW_MAX_LENGTH } from "@/lib/constants";
// Type-only import: erased when compiled, so none of the server code ends up in the browser.
import type { PickerMake } from "@/lib/data/picker";
import { formatNumber } from "@/lib/format";
import type { ProblemTag, VehicleSummary } from "@/lib/types";

const INITIAL_STATE: OwnershipFormState = {};

/** Looks like a <Label>, for the <legend> of a group of fields. */
const LEGEND_CLASSES = "mb-1.5 block text-sm font-medium text-ink-200";

const REVIEW_PLACEHOLDER =
  "Be honest. Was it reliable? What did it cost to run and to fix? Which quirks did you learn to love, or not? Would you buy another?";

/** Focuses the first field with an error, so keyboard and screen reader users land on it. */
function focusFirstInvalid(form: HTMLFormElement) {
  const invalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (!invalid) return;
  // A group (the star rating) can't take focus itself, but its first control can.
  const control = invalid.matches("input, select, textarea, button")
    ? invalid
    : invalid.querySelector<HTMLElement>("input, select, textarea, button");
  control?.focus();
}

/**
 * The form for logging a car, and for editing a log (pass `ownershipId`). It posts to the
 * saveOwnership Server Action; useActionState hands back the action's errors and the values that
 * were submitted. On success the action redirects to the car's page, so there's no success state.
 */
export function LogForm({
  makes,
  problemTags,
  today,
  vehicle,
  initialValues,
  ownershipId,
  submitLabel,
  cancelHref,
}: {
  makes: PickerMake[];
  problemTags: ProblemTag[];
  /** "YYYY-MM-DD", worked out on the server. Limits the years and months on offer. */
  today: string;
  /** The car to start with (from ?vehicle= or the log being edited); null for an empty picker. */
  vehicle: VehicleSummary | null;
  initialValues: OwnershipFormValues;
  /** The log being edited; leave it out to create a new one. */
  ownershipId?: string;
  submitLabel: string;
  /** Where "Cancel" goes. No Cancel link without it. */
  cancelHref?: string;
}) {
  const [state, formAction, pending] = useActionState(saveOwnership, INITIAL_STATE);
  // What the fields start with. state.values matters when the page is rendered afresh after a
  // failed save without JavaScript; with JavaScript the fields simply keep what was typed.
  const values = state.values ?? initialValues;
  const errors = state.errors ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();

  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));

  // The dates are controlled so that choosing a car can narrow the years on offer.
  const [modelYear, setModelYear] = useState<number | null>(vehicle?.year ?? null);
  const [fromMonth, setFromMonth] = useState(values.fromMonth);
  const [fromYear, setFromYear] = useState(values.fromYear);
  const [untilMonth, setUntilMonth] = useState(values.untilMonth);
  const [untilYear, setUntilYear] = useState(values.untilYear);
  const [stillOwned, setStillOwned] = useState(values.stillOwned);

  const years = ownershipYears(modelYear, currentYear);

  useEffect(() => {
    if (state.errors && formRef.current) focusFirstInvalid(formRef.current);
  }, [state]);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    // Left to itself, React resets a form once its action finishes, and a reset puts every
    // <select> back to the option it started with, so a failed save would lose the car and the
    // dates. Calling the action here instead skips that reset. (Without JavaScript the browser
    // still posts the form to the same Server Action.)
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  function handleVehicleChange(next: ChosenVehicle | null) {
    // While another car is being picked, keep offering the last car's years.
    if (!next) return;
    setModelYear(next.year);
    // Clear any year this car can't have been owned in (before it went on sale).
    const earliest = next.year - 1;
    if (fromYear && Number(fromYear) < earliest) setFromYear("");
    if (untilYear && Number(untilYear) < earliest) setUntilYear("");
  }

  const hasFieldErrors = Object.values(errors).some((list) => list && list.length > 0);
  const summary =
    state.message ??
    (hasFieldErrors ? "A few answers need another look. They're marked above." : null);

  return (
    <form ref={formRef} action={formAction} onSubmit={handleSubmit} className="mt-10 space-y-14">
      {ownershipId && <input type="hidden" name="ownershipId" value={ownershipId} />}

      <section aria-labelledby={`${id}-car`}>
        <SectionHeading id={`${id}-car`} title="The car" />
        <VehiclePicker
          makes={makes}
          initialVehicle={vehicle}
          errors={errors.modelYearId}
          onVehicleChange={handleVehicleChange}
        />
      </section>

      <section aria-labelledby={`${id}-when`}>
        <SectionHeading id={`${id}-when`} title="When you owned it" />
        <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
          <fieldset>
            <legend className={LEGEND_CLASSES}>Owned from</legend>
            <MonthYearSelects
              idBase={`${id}-from`}
              monthName="fromMonth"
              yearName="fromYear"
              month={fromMonth}
              year={fromYear}
              onMonthChange={setFromMonth}
              onYearChange={setFromYear}
              years={years}
              currentYear={currentYear}
              currentMonth={currentMonth}
              errors={errors.ownedFrom}
            />
          </fieldset>

          <fieldset>
            <legend className={LEGEND_CLASSES}>Owned until</legend>
            {/* Hidden while "I still own it" is ticked, so the dates aren't sent: no end date. */}
            {!stillOwned && (
              <MonthYearSelects
                idBase={`${id}-until`}
                monthName="untilMonth"
                yearName="untilYear"
                month={untilMonth}
                year={untilYear}
                onMonthChange={setUntilMonth}
                onYearChange={setUntilYear}
                years={years}
                currentYear={currentYear}
                currentMonth={currentMonth}
                errors={errors.ownedUntil}
              />
            )}
            <label
              className={cn(
                "flex w-fit cursor-pointer items-center gap-2.5 text-sm text-ink-200",
                stillOwned ? "min-h-10" : "mt-3",
              )}
            >
              <input
                type="checkbox"
                name="stillOwned"
                checked={stillOwned}
                onChange={(event) => setStillOwned(event.target.checked)}
                className="size-4 accent-accent"
              />
              I still own it
            </label>
          </fieldset>
        </div>

        <div className="mt-8 grid gap-x-6 gap-y-7 sm:grid-cols-2">
          <MileageField
            id={`${id}-mileage-start`}
            name="mileageStart"
            label="Mileage when bought"
            placeholder="e.g. 48,000"
            defaultValue={values.mileageStart}
            errors={errors.mileageStart}
            hintId={`${id}-mileage-hint`}
          />
          <MileageField
            id={`${id}-mileage-end`}
            name="mileageEnd"
            label={stillOwned ? "Mileage now" : "Mileage when sold"}
            placeholder="e.g. 88,000"
            defaultValue={values.mileageEnd}
            errors={errors.mileageEnd}
            hintId={`${id}-mileage-hint`}
          />
        </div>
        <Hint id={`${id}-mileage-hint`}>
          Optional, in miles, straight off the odometer. Leave them blank if you can&apos;t
          remember.
        </Hint>
      </section>

      <section aria-labelledby={`${id}-verdict`}>
        <SectionHeading id={`${id}-verdict`} title="Your verdict" />
        <RatingInput defaultValue={values.rating} errors={errors.rating} />
        <ReviewField className="mt-9" defaultValue={values.review} errors={errors.review} />
      </section>

      <section aria-labelledby={`${id}-problems`}>
        <SectionHeading id={`${id}-problems`} title="What went wrong" />
        <ProblemPicker
          tags={problemTags}
          defaultSelected={values.problems}
          errors={errors.problems}
        />
      </section>

      <div className="space-y-5 border-t border-ink-800 pt-8">
        {/* FormMessage is a live region (role="alert"), so the outcome is announced. */}
        {summary && <FormMessage>{summary}</FormMessage>}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
          {cancelHref && (
            <Link href={cancelHref} className={buttonClasses({ variant: "ghost", size: "lg" })}>
              Cancel
            </Link>
          )}
        </div>
      </div>
    </form>
  );
}

/** A month and a year, side by side. The surrounding <fieldset> names them ("Owned from"). */
function MonthYearSelects({
  idBase,
  monthName,
  yearName,
  month,
  year,
  onMonthChange,
  onYearChange,
  years,
  currentYear,
  currentMonth,
  errors,
}: {
  idBase: string;
  monthName: string;
  yearName: string;
  month: string;
  year: string;
  onMonthChange: (month: string) => void;
  onYearChange: (year: string) => void;
  years: number[];
  currentYear: number;
  currentMonth: number;
  errors?: string[];
}) {
  const errorId = `${idBase}-error`;
  const invalid = Boolean(errors?.length);
  const isThisYear = Number(year) === currentYear;

  function handleYearChange(next: string) {
    onYearChange(next);
    // Switching to this year makes later months impossible, so clear one that was picked.
    if (Number(next) === currentYear && Number(month) > currentMonth) onMonthChange("");
  }

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3">
        <div>
          <label htmlFor={`${idBase}-month`} className="sr-only">
            Month
          </label>
          <Select
            id={`${idBase}-month`}
            name={monthName}
            value={month}
            onChange={(event) => onMonthChange(event.target.value)}
            required
            aria-invalid={invalid ? true : undefined}
            aria-describedby={describedBy(invalid && errorId)}
          >
            <option value="">Month</option>
            {MONTHS.map((label, index) => (
              // Months still to come this year can't be picked.
              <option
                key={label}
                value={String(index + 1)}
                disabled={isThisYear && index + 1 > currentMonth}
              >
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor={`${idBase}-year`} className="sr-only">
            Year
          </label>
          <Select
            id={`${idBase}-year`}
            name={yearName}
            value={year}
            onChange={(event) => handleYearChange(event.target.value)}
            required
            aria-invalid={invalid ? true : undefined}
            aria-describedby={describedBy(invalid && errorId)}
          >
            <option value="">Year</option>
            {years.map((option) => (
              <option key={option} value={String(option)}>
                {option}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <FieldError id={errorId} errors={errors} />
    </div>
  );
}

/** An odometer reading in miles. Text rather than type="number", so "88,000" is fine. */
function MileageField({
  id,
  name,
  label,
  placeholder,
  defaultValue,
  errors,
  hintId,
}: {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  defaultValue: string;
  errors?: string[];
  hintId: string;
}) {
  const errorId = `${id}-error`;
  const invalid = Boolean(errors?.length);

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          name={name}
          defaultValue={defaultValue}
          inputMode="numeric"
          autoComplete="off"
          maxLength={MILEAGE_INPUT_MAX_LENGTH}
          placeholder={placeholder}
          className="tabular-nums"
          // Room for the "mi" drawn over the right of the box.
          style={{ paddingRight: "2.75rem" }}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy(hintId, invalid && errorId)}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-500"
        >
          mi
        </span>
      </div>
      <FieldError id={errorId} errors={errors} />
    </div>
  );
}

/** The review box with a "1,234/10,000" counter, described to screen readers on focus. */
function ReviewField({
  defaultValue,
  errors,
  className,
}: {
  defaultValue: string;
  errors?: string[];
  className?: string;
}) {
  const id = useId();
  const countId = `${id}-count`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const invalid = Boolean(errors?.length);
  const max = REVIEW_MAX_LENGTH;
  const [length, setLength] = useState(defaultValue.length);

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4">
        <Label htmlFor={id}>
          Your review <span className="font-normal text-ink-400">(optional)</span>
        </Label>
        <p
          id={countId}
          className={cn(
            "text-xs tabular-nums",
            length >= max ? "text-danger" : length >= max - 500 ? "text-accent" : "text-ink-500",
          )}
        >
          {formatNumber(length)}/{formatNumber(max)}
          <span className="sr-only"> characters</span>
        </p>
      </div>
      <Textarea
        id={id}
        name="review"
        rows={9}
        maxLength={max}
        defaultValue={defaultValue}
        placeholder={REVIEW_PLACEHOLDER}
        onChange={(event) => setLength(event.target.value.length)}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy(hintId, countId, invalid && errorId)}
      />
      <Hint id={hintId}>
        The good, the bad and the bills. Other owners read these before they buy.
      </Hint>
      <FieldError id={errorId} errors={errors} />
    </div>
  );
}

/** The problem tags as tick-box chips. Ticked ones turn red, like the chips on a review. */
function ProblemPicker({
  tags,
  defaultSelected,
  errors,
}: {
  tags: ProblemTag[];
  defaultSelected: string[];
  errors?: string[];
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const invalid = Boolean(errors?.length);

  return (
    <fieldset aria-describedby={describedBy(hintId, invalid && errorId)}>
      <legend className="sr-only">Problems you ran into</legend>
      <p id={hintId} className="mb-4 text-sm text-ink-400">
        Optional. Tick anything that broke, wore out early or cost you real money. Leave them all
        clear if it never missed a beat.
      </p>
      <ul className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <li key={tag.slug}>
            <label
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium select-none",
                "bg-ink-900 text-ink-300 ring-1 ring-ink-700 transition ring-inset hover:brightness-125",
                "has-checked:bg-danger/15 has-checked:text-[#f59a92] has-checked:ring-danger/40",
                // The tick box itself is hidden, so the focus ring goes around the whole chip.
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
              )}
            >
              <input
                type="checkbox"
                name="problems"
                value={tag.slug}
                defaultChecked={defaultSelected.includes(tag.slug)}
                className="peer sr-only"
              />
              <CheckIcon className="hidden size-3.5 peer-checked:block" />
              {tag.label}
            </label>
          </li>
        ))}
      </ul>
      <FieldError id={errorId} errors={errors} />
    </fieldset>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path
        d="m3.5 8.5 3 3 6-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
