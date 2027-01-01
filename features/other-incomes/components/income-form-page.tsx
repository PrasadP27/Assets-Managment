"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { AnimatedCollapse } from "@/components/animated-collapse";
import { FormSelect } from "@/components/form-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toastFirstError } from "@/features/auth/components/auth-form-parts";
import { useAuthStore } from "@/features/auth/store";
import { getTodayIsoDate } from "@/features/fds/utils";
import {
    SIP_INPUT_CLASS,
    SegmentedToggle,
    SipField,
} from "@/features/sips/components/sip-form-ui";
import { formatInr, formatIsoDate } from "@/lib/format";
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks";
import { cn } from "@/lib/utils";
import {
    INCOME_TYPE_OPTIONS,
    OWNERSHIP_OPTIONS,
    otherIncomeSchema,
    type OtherIncomeFormInput,
} from "../schemas";
import {
    createOtherIncome,
    fetchOtherIncomeById,
    updateOtherIncome,
} from "../service";
import type { IncomeMode, OtherIncomeAsset, OwnershipType } from "../types";
import {
    getAgreementEndDate,
    getEqualOwnerShares,
    hasIncomeAssetChanges,
    rebalanceOwnerShares,
    toIncomeFormValues,
} from "../utils";
import {
  AgreementSection,
  IncomeArrangementSection,
} from "./income-form-sections";

/** Full-page form used for both creating (`/new`) and editing (`/[assetId]/edit`) income assets. */
export function IncomeFormPage({ assetId }: { assetId?: string }) {
  const uid = useAuthStore((state) => state.user?.uid ?? "");
  const router = useRouter();
  const revalidate = useRevalidate();
  const isEditing = Boolean(assetId);

  const detailKey = useMemo(
    () => ["other_income_detail", uid, assetId ?? ""] as const,
    [uid, assetId],
  );
  const assetQuery = useCachedQuery(
    detailKey,
    () => fetchOtherIncomeById(uid, assetId ?? ""),
    { enabled: Boolean(uid && assetId) },
  );
  const existingAsset: OtherIncomeAsset | null = isEditing
    ? (assetQuery.data ?? null)
    : null;

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    getValues,
    formState: { isSubmitting, isDirty },
  } = useForm<OtherIncomeFormInput>({
    resolver: zodResolver(otherIncomeSchema),
    defaultValues: toIncomeFormValues(existingAsset),
  });

  const { fields, replace } = useFieldArray({
    control,
    name: "jointHolders",
  });

  useEffect(() => {
    if (isEditing && existingAsset) {
      reset(toIncomeFormValues(existingAsset));
    }
  }, [isEditing, existingAsset, reset]);

  const isOnRent = useWatch({ control, name: "isOnRent" }) ?? false;
  const incomeMode = useWatch({ control, name: "incomeMode" }) ?? "none";
  const agreementMade = useWatch({ control, name: "agreementMade" }) ?? false;
  const agreementStartDate = useWatch({ control, name: "agreementStartDate" });
  const agreementPeriodMonths = useWatch({
    control,
    name: "agreementPeriodMonths",
  })
  const depositTaken = useWatch({ control, name: "depositTaken" }) ?? 0
  const ownershipType = useWatch({ control, name: "ownershipType" }) ?? "single"
  const jointHolders = useWatch({ control, name: "jointHolders" }) ?? []
  const recurringIncome = useWatch({ control, name: "recurringIncome" }) ?? 0
  const lumpSumAmount = useWatch({ control, name: "lumpSumAmount" }) ?? 0

  const jointSum = Number(
    jointHolders
      .reduce(
        (sum, holder) =>
          sum + (Number.isFinite(holder?.sharePercent) ? holder.sharePercent : 0),
        0,
      )
      .toFixed(2),
  );
  const expectedAmount =
    incomeMode === "recurring"
      ? Number.isFinite(recurringIncome)
        ? recurringIncome
        : 0
      : incomeMode === "lump_sum"
        ? Number.isFinite(lumpSumAmount)
          ? lumpSumAmount
          : 0
        : 0;
  const endDate = getAgreementEndDate({
    agreementMade: isOnRent && agreementMade,
    agreementStartDate: agreementStartDate ?? null,
    agreementPeriodMonths: agreementPeriodMonths ?? null,
  })

  const handleToggleRent = () => {
    const next = !isOnRent;
    setValue("isOnRent", next, { shouldDirty: true });
    if (!next) {
      setValue("hasIncome", false);
      setValue("incomeMode", "none");
      setValue("agreementMade", false);
      setValue("agreementStartDate", null);
      setValue("agreementPeriodMonths", null);
      setValue("depositTaken", 0);
    } else {
      setValue("hasIncome", true);
      setValue("incomeMode", "recurring");
      setValue("frequency", "monthly");
      setValue("incomeTiming", "start");
      setValue("incomeDay", null);
    }
  };

  const handleModeChange = (mode: Exclude<IncomeMode, "none">) => {
    setValue("incomeMode", mode, { shouldDirty: true });
    if (mode === "recurring") {
      setValue("lumpSumAmount", null);
      setValue("lumpSumDate", null);
      setValue("frequency", "monthly");
      setValue("incomeTiming", "start");
      setValue("incomeDay", null);
    } else {
      setValue("recurringIncome", null);
      setValue("incomeTiming", null);
      setValue("incomeDay", null);
      setValue("frequency", null);
    }
  };

  const handleToggleAgreement = () => {
    const next = !agreementMade;
    setValue("agreementMade", next, { shouldDirty: true });
    if (next) {
      setValue("agreementStartDate", getTodayIsoDate());
      setValue("agreementPeriodMonths", 11);
    } else {
      setValue("agreementStartDate", null)
      setValue("agreementPeriodMonths", null)
    }
  };

  const handleOwnershipChange = (next: OwnershipType) => {
    setValue("ownershipType", next, { shouldDirty: true });
    setValue("mySharePercent", 100);
    if (next === "single") {
      replace([]);
    } else if (fields.length === 0) {
      replace([
        { name: "", sharePercent: 50 },
        { name: "", sharePercent: 50 },
      ]);
    }
  };

  /** Re-applies an equal 100% split across all owners while preserving names. */
  const applyEqualSplit = (
    nextHolders: { name: string; sharePercent: number }[],
  ) => {
    const shares = getEqualOwnerShares(nextHolders.length);
    replace(
      nextHolders.map((holder, idx) => ({
        ...holder,
        sharePercent: shares[idx] ?? 0,
      })),
    );
  };

  /** Appends an owner and splits ownership equally across all owners. */
  const handleAddHolder = () => {
    const current = getValues("jointHolders") ?? [];
    applyEqualSplit([...current, { name: "", sharePercent: 0 }]);
  };

  /** Removes an owner, switches to Single if none remain, or re-splits remaining owners equally. */
  const handleRemoveHolder = (index: number) => {
    const current = getValues("jointHolders") ?? [];
    const remaining = current.filter((_, idx) => idx !== index);
    if (remaining.length === 0) {
      setValue("ownershipType", "single", { shouldDirty: true });
      setValue("mySharePercent", 100);
      replace([]);
      return;
    }
    applyEqualSplit(remaining);
  };

  /** Auto-adjusts the other owners' percentages so the split always totals 100%. */
  const handleShareChange = (index: number, rawValue: number) => {
    if (!Number.isFinite(rawValue)) return;
    const current = getValues("jointHolders") ?? [];
    const nextShares = rebalanceOwnerShares(current.length, index, rawValue);
    nextShares.forEach((share, idx) => {
      if (idx === index && rawValue === share) return;
      setValue(`jointHolders.${idx}.sharePercent`, share, {
        shouldDirty: true,
      });
    });
  };

  const backHref = isEditing ? `/other-incomes/${assetId}` : "/other-incomes";

  /** Resets all form fields and joint holders back to initial defaults. */
  const handleReset = () => {
    reset(toIncomeFormValues(existingAsset));
  };

  const onSubmit = async (values: OtherIncomeFormInput) => {
    try {
      if (existingAsset) {
        if (!hasIncomeAssetChanges(existingAsset, values)) {
          toast.info("No changes to save");
          reset(toIncomeFormValues(existingAsset));
          return;
        }
        await updateOtherIncome(uid, existingAsset, values);
        toast.success("Asset updated");
        await Promise.all([
          revalidate(["other_incomes", uid]),
          revalidate(detailKey),
        ]);
        router.push(`/other-incomes/${existingAsset.id}`);
      } else {
        const newId = await createOtherIncome(uid, values);
        toast.success("Asset added");
        await revalidate(["other_incomes", uid]);
        router.push(`/other-incomes/${newId}`);
      }
    } catch {
      toast.error(
        isEditing
          ? "Could not update asset. Please try again"
          : "Could not add asset. Please try again",
      );
    }
  };

  if (isEditing && assetQuery.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <div className="bg-card h-10 w-36 rounded-2xl" />
        <div className="bg-card h-80 rounded-3xl" />
      </div>
    );
  }

  if (isEditing && !assetQuery.isLoading && !existingAsset) {
    return (
      <div className="flex flex-col gap-5">
        <Link
          href="/other-incomes"
          className="bg-card font-display text-foreground hover:bg-muted focus-visible:outline-primary inline-flex h-10 w-fit shrink-0 items-center gap-1.5 rounded-2xl px-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <ChevronLeft className="size-4 shrink-0" strokeWidth={1.75} />
          <span className="translate-y-[0.06em] leading-none">Back</span>
        </Link>
        <div className="bg-card rounded-3xl p-12 text-center">
          <p className="subtext">Asset not found or removed</p>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, toastFirstError)}
      className="flex flex-col gap-5"
      noValidate
    >
      <div className="flex items-center justify-between gap-3">
        <Link
          href={backHref}
          className="bg-card font-display text-foreground hover:bg-muted focus-visible:outline-primary inline-flex h-10 w-fit shrink-0 items-center gap-1.5 rounded-2xl px-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <ChevronLeft className="size-4 shrink-0" strokeWidth={1.75} />
          <span className="translate-y-[0.06em] leading-none">Back</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="flex flex-col lg:col-span-8">
          <section className="bg-card flex flex-col gap-4 rounded-3xl p-5 md:p-6">
            <h2 className="header-text text-foreground text-base">
              Asset details
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SipField id="inc-name" label="Asset name" required>
                <Input
                  id="inc-name"
                  placeholder="Andheri Flat 4B"
                  className={SIP_INPUT_CLASS}
                  {...register("name")}
                />
              </SipField>
              <SipField id="inc-type" label="Type" required>
                <Controller
                  control={control}
                  name="type"
                  render={({ field }) => (
                    <FormSelect
                      id="inc-type"
                      value={field.value}
                      onValueChange={field.onChange}
                      options={INCOME_TYPE_OPTIONS}
                    />
                  )}
                />
              </SipField>
            </div>
            <SipField id="inc-address" label="Address">
              <Input
                id="inc-address"
                placeholder="Street, area, city"
                className={SIP_INPUT_CLASS}
                {...register("address")}
              />
            </SipField>
          </section>

          <div className="bg-card mt-5 rounded-3xl p-5 md:p-6">
            <IncomeArrangementSection
              register={register}
              control={control}
              setValue={setValue}
              isOnRent={isOnRent}
              incomeMode={incomeMode}
              onToggleRent={handleToggleRent}
              onModeChange={handleModeChange}
            />
          </div>

          <AnimatedCollapse show={isOnRent}>
            <div className="pt-5">
              <AgreementSection
                register={register}
                control={control}
                agreementMade={agreementMade}
                onToggleAgreement={handleToggleAgreement}
              />
            </div>
          </AnimatedCollapse>

          <section className="bg-card mt-5 flex flex-col rounded-3xl p-5 md:p-6">
            <h2 className="header-text text-foreground mb-4 text-base">
              Ownership
            </h2>
            <div className="grid grid-cols-1 items-end gap-x-3 sm:grid-cols-2">
              <SipField label="Ownership type" required>
                <SegmentedToggle
                  options={OWNERSHIP_OPTIONS}
                  value={ownershipType}
                  onChange={handleOwnershipChange}
                />
              </SipField>
            </div>
            <AnimatedCollapse show={ownershipType === "joint"}>
              <div className="pt-4">
                <div className="bg-muted/40 flex flex-col gap-3 rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">Share split</span>
                    <span
                      className={cn(
                        "font-display font-medium tabular-nums",
                        Math.abs(jointSum - 100) <= 0.01
                          ? "dark:text-primary text-emerald-900"
                          : "dark:text-tertiary text-rose-900",
                      )}
                    >
                      Total {jointSum}%
                    </span>
                  </div>
                  {fields.map((field, index) => (
                    <div
                      key={field.id}
                      className="grid grid-cols-[1fr_6.5rem_2.75rem] items-end gap-2"
                    >
                      <SipField
                        id={`holder-name-${index}`}
                        label={`Owner ${index + 1}`}
                        required
                      >
                        <Input
                          id={`holder-name-${index}`}
                          placeholder="Owner name"
                          className={SIP_INPUT_CLASS}
                          {...register(`jointHolders.${index}.name`)}
                        />
                      </SipField>
                      <SipField id={`holder-pct-${index}`} label="%" required>
                        <Input
                          id={`holder-pct-${index}`}
                          type="number"
                          inputMode="decimal"
                          min="0.01"
                          max="100"
                          step="0.01"
                          placeholder="50"
                          className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                          {...register(`jointHolders.${index}.sharePercent`, {
                            valueAsNumber: true,
                            onChange: (event) => {
                              handleShareChange(
                                index,
                                event.target.valueAsNumber,
                              );
                            },
                          })}
                        />
                      </SipField>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Remove owner"
                        onClick={() => handleRemoveHolder(index)}
                        className="bg-muted/60 text-muted-foreground hover:text-destructive size-11 rounded-2xl"
                      >
                        <Trash2Icon className="size-4" strokeWidth={1.75} />
                      </Button>
                    </div>
                  ))}
                  {fields.length < 10 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddHolder}
                      className="self-start rounded-xl"
                    >
                      <PlusIcon className="size-3.5 shrink-0" strokeWidth={2} />
                      <span className="translate-y-[0.06em] leading-none">
                        Add owner
                      </span>
                    </Button>
                  ) : null}
                </div>
              </div>
            </AnimatedCollapse>
          </section>
        </div>

        <aside className="bg-card flex flex-col gap-4 rounded-3xl p-5 md:p-6 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
          <h2 className="header-text text-foreground text-base">Summary</h2>
          <dl className="flex flex-col text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Status</dt>
              <dd className="text-foreground font-medium">
                {isOnRent ? "On rent / lent" : "Empty"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3">
              <dt className="text-muted-foreground">Payment type</dt>
              <dd className="text-foreground font-medium">
                {!isOnRent
                  ? "None"
                  : incomeMode === "recurring"
                    ? "Repeating"
                    : "Single payment"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3">
              <dt className="text-muted-foreground">Expected amount</dt>
              <dd className="font-display text-foreground font-medium tabular-nums">
                {isOnRent ? formatInr(expectedAmount, true) : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3">
              <dt className="text-muted-foreground">Deposit taken</dt>
              <dd className="font-display text-foreground font-medium tabular-nums">
                {formatInr(Number.isFinite(depositTaken) ? depositTaken : 0)}
              </dd>
            </div>
            <AnimatedCollapse show={Boolean(endDate)}>
              <div className="flex items-center justify-between gap-3 pt-3">
                <dt className="text-muted-foreground">Agreement ends</dt>
                <dd className="font-display text-foreground text-xs font-medium tabular-nums">
                  {endDate ? formatIsoDate(endDate) : ""}
                </dd>
              </div>
            </AnimatedCollapse>
          </dl>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting || !isDirty}
              onClick={handleReset}
              className="w-full px-4"
            >
              Reset
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || (isEditing && !isDirty)}
              className="bg-foreground text-background hover:bg-foreground/90 w-full px-4"
            >
              {isSubmitting ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : null}
              {isEditing ? "Save changes" : "Save asset"}
            </Button>
          </div>
        </aside>
      </div>
    </form>
  );
}
