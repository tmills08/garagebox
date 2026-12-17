"use client";

import { useId, useState, type ChangeEvent, type ReactNode } from "react";
import { CarPoster } from "@/components/car-poster";
import { describedBy } from "@/components/log/ownership-fields";
import { Button } from "@/components/ui/button";
import { FieldError, Label, Select } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { pluralize } from "@/lib/format";
// Type-only import: erased when compiled, so none of the server code ends up in the browser.
import type { PickerMake, PickerModel, PickerModelsResponse, PickerYear } from "@/lib/data/picker";
import type { VehicleSummary, VehicleType } from "@/lib/types";

/** The car the form is about, as far as the rest of the form needs to know. */
export type ChosenVehicle = {
  modelYearId: number;
  year: number;
  makeName: string;
  modelName: string;
};

/** A make's models once loaded, or where loading has got to. */
type ModelList = PickerModel[] | "loading" | "failed";

/** What the preview card shows. `year` is missing while only the model is chosen. */
type Preview = {
  makeName: string;
  modelName: string;
  vehicleType: VehicleType;
  year?: number;
  imageUrl: string | null;
};

function toChosen(make: PickerMake, model: PickerModel, year: PickerYear): ChosenVehicle {
  return {
    modelYearId: year.modelYearId,
    year: year.year,
    makeName: make.name,
    modelName: model.name,
  };
}

/**
 * Choose the car: Make → Model → Year, three ordinary <select>s. The makes come with the page;
 * picking a make fetches its models (with their years) from /api/catalogue/models. The chosen
 * model-year's id goes in a hidden input named `modelYearId`.
 *
 * With `initialVehicle` (from /log?vehicle=123, or the log being edited) the car is shown already
 * chosen, with a "Change car" button that brings up the three lists, set to that car.
 */
export function VehiclePicker({
  makes,
  initialVehicle,
  errors,
  onVehicleChange,
}: {
  makes: PickerMake[];
  initialVehicle: VehicleSummary | null;
  errors?: string[];
  /** Called when the choice changes: the car, or null while it's incomplete. */
  onVehicleChange: (vehicle: ChosenVehicle | null) => void;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const invalid = Boolean(errors?.length);

  const [picking, setPicking] = useState(initialVehicle === null);
  // True once "Change car" is pressed, so the Make list takes focus when it appears (the button
  // that had focus is gone by then). Never on page load.
  const [focusMake, setFocusMake] = useState(false);
  const [makeSlug, setMakeSlug] = useState(initialVehicle?.makeSlug ?? "");
  const [modelId, setModelId] = useState(initialVehicle ? String(initialVehicle.modelId) : "");
  const [modelYearId, setModelYearId] = useState(
    initialVehicle ? String(initialVehicle.modelYearId) : "",
  );
  // Models already fetched, by make slug, so switching back to a make doesn't fetch it again.
  const [modelLists, setModelLists] = useState<Partial<Record<string, ModelList>>>({});

  const make = makes.find((option) => option.slug === makeSlug);
  const modelList = makeSlug ? modelLists[makeSlug] : undefined;
  const models = Array.isArray(modelList) ? modelList : [];
  const model = models.find((option) => String(option.id) === modelId);
  const year = model?.years.find((option) => String(option.modelYearId) === modelYearId);

  // The car we started with, while it's still the one chosen (its photo, if any, can be shown).
  const startedWith =
    initialVehicle && modelYearId === String(initialVehicle.modelYearId) ? initialVehicle : null;

  let preview: Preview | null = null;
  if (make && model) {
    preview = {
      makeName: make.name,
      modelName: model.name,
      vehicleType: model.vehicleType,
      year: year?.year,
      imageUrl: startedWith?.imageUrl ?? null,
    };
  } else if (startedWith) {
    // After "Change car", while that make's models are still loading.
    preview = {
      makeName: startedWith.makeName,
      modelName: startedWith.modelName,
      vehicleType: startedWith.vehicleType,
      year: startedWith.year,
      imageUrl: startedWith.imageUrl,
    };
  }

  function loadModels(slug: string) {
    setModelLists((lists) => ({ ...lists, [slug]: "loading" }));
    fetch(`/api/catalogue/models?make=${encodeURIComponent(slug)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`Loading models failed with status ${response.status}`);
        const body = (await response.json()) as PickerModelsResponse;
        setModelLists((lists) => ({ ...lists, [slug]: body.models }));
      })
      .catch(() => {
        setModelLists((lists) => ({ ...lists, [slug]: "failed" }));
      });
  }

  /** Fetches a make's models unless they're already here (or on their way). */
  function ensureModels(slug: string) {
    const current = modelLists[slug];
    if (current === undefined || current === "failed") loadModels(slug);
  }

  function startPicking() {
    setPicking(true);
    setFocusMake(true);
    if (makeSlug) ensureModels(makeSlug);
  }

  function handleMakeChange(event: ChangeEvent<HTMLSelectElement>) {
    const slug = event.target.value;
    setMakeSlug(slug);
    setModelId("");
    setModelYearId("");
    onVehicleChange(null);
    if (slug) ensureModels(slug);
  }

  function handleModelChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextId = event.target.value;
    const nextModel = models.find((option) => String(option.id) === nextId);
    // A model sold for a single year leaves nothing to choose, so pick that year straight away.
    const onlyYear = nextModel?.years.length === 1 ? nextModel.years[0] : undefined;
    setModelId(nextId);
    setModelYearId(onlyYear ? String(onlyYear.modelYearId) : "");
    onVehicleChange(make && nextModel && onlyYear ? toChosen(make, nextModel, onlyYear) : null);
  }

  function handleYearChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextId = event.target.value;
    const nextYear = model?.years.find((option) => String(option.modelYearId) === nextId);
    setModelYearId(nextId);
    onVehicleChange(make && model && nextYear ? toChosen(make, model, nextYear) : null);
  }

  if (!picking && initialVehicle) {
    return (
      <div>
        <input type="hidden" name="modelYearId" value={initialVehicle.modelYearId} />
        <CarPreview
          preview={{
            makeName: initialVehicle.makeName,
            modelName: initialVehicle.modelName,
            vehicleType: initialVehicle.vehicleType,
            year: initialVehicle.year,
            imageUrl: initialVehicle.imageUrl,
          }}
          action={
            <Button variant="secondary" size="sm" onClick={startPicking}>
              Change car
            </Button>
          }
        />
        <FieldError id={errorId} errors={errors} />
      </div>
    );
  }

  // Which list an error points at: the first one still to be filled in.
  const firstMissing = !makeSlug ? "make" : !model ? "model" : "year";
  const errorProps = (list: "make" | "model" | "year") => ({
    "aria-invalid": invalid && firstMissing === list ? true : undefined,
    "aria-describedby": describedBy(invalid && errorId),
  });

  const loading = makeSlug !== "" && (modelList === undefined || modelList === "loading");

  let modelPlaceholder = "Choose a model";
  if (!makeSlug) modelPlaceholder = "Pick a make first";
  else if (loading) modelPlaceholder = "Loading models…";
  else if (modelList === "failed") modelPlaceholder = "Couldn't load models";
  else if (models.length === 0) modelPlaceholder = "No models listed";

  // Read out by screen readers, since the Model list changes out of sight.
  let status = "";
  if (make && loading) status = `Loading ${make.name} models…`;
  else if (make && Array.isArray(modelList)) {
    status = `${make.name}: ${pluralize(modelList.length, "model")} to choose from.`;
  }

  return (
    <div>
      <input type="hidden" name="modelYearId" value={modelYearId} />

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor={`${id}-make`}>Make</Label>
          <Select
            id={`${id}-make`}
            value={makeSlug}
            onChange={handleMakeChange}
            required
            autoFocus={focusMake}
            {...errorProps("make")}
          >
            <option value="">Choose a make</option>
            {makes.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor={`${id}-model`}>Model</Label>
          <Select
            id={`${id}-model`}
            value={modelId}
            onChange={handleModelChange}
            required
            disabled={models.length === 0}
            {...errorProps("model")}
          >
            <option value="">{modelPlaceholder}</option>
            {models.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor={`${id}-year`}>Year</Label>
          <Select
            id={`${id}-year`}
            value={modelYearId}
            onChange={handleYearChange}
            required
            disabled={!model}
            {...errorProps("year")}
          >
            <option value="">{model ? "Choose a year" : "Year"}</option>
            {model?.years.map((option) => (
              <option key={option.modelYearId} value={option.modelYearId}>
                {option.year}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {modelList === "failed" && make && (
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-danger">
          We couldn&apos;t load {make.name}&apos;s models.
          <Button variant="ghost" size="sm" onClick={() => loadModels(make.slug)}>
            Try again
          </Button>
        </p>
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
      <FieldError id={errorId} errors={errors} />

      {preview && <CarPreview preview={preview} className="mt-5" />}
    </div>
  );
}

/** A small poster and the car's name: the choice so far, with room for a button. */
function CarPreview({
  preview,
  action,
  className,
}: {
  preview: Preview;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-4 rounded-xl bg-ink-900 p-3 ring-1 ring-ink-800 ring-inset sm:gap-5",
        className,
      )}
    >
      <CarPoster
        variant="thumb"
        makeName={preview.makeName}
        modelName={preview.modelName}
        year={preview.year}
        vehicleType={preview.vehicleType}
        imageUrl={preview.imageUrl}
        className="w-28 shrink-0 sm:w-36"
      />
      <div className="min-w-0">
        <p className="font-display text-xl leading-tight text-ink-50 sm:text-2xl">
          {preview.makeName} {preview.modelName}
          {preview.year !== undefined && <span className="text-ink-400"> {preview.year}</span>}
        </p>
        {preview.year === undefined && (
          <p className="mt-1 text-sm text-ink-400">Now pick the year.</p>
        )}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}
