"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo } from "react"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowLeftIcon, Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { MemberSelect } from "@/components/member-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toastFirstError } from "@/features/auth/components/auth-form-parts"
import { useAuthStore } from "@/features/auth/store"
import { getTodayIsoDate } from "@/features/fds/utils"
import {
  SIP_INPUT_CLASS,
  SIP_SELECT_CLASS,
  SegmentedToggle,
  SipField,
} from "@/features/sips/components/sip-form-ui"
import { formatInr, formatIsoDate } from "@/lib/format"
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks"
import { cn } from "@/lib/utils"
import {
  INCOME_TYPE_OPTIONS,
  OWNERSHIP_OPTIONS,
  otherIncomeSchema,
  type OtherIncomeFormInput,
} from "../schemas"
import {
  createOtherIncome,
  fetchOtherIncomeById,
  updateOtherIncome,
} from "../service"
import type { IncomeMode, OtherIncomeAsset, OwnershipType } from "../types"
import { getAgreementDates, toIncomeFormValues } from "../utils"
import { IncomeArrangementSection } from "./income-form-sections"

/** Full-page form used for both creating (`/new`) and editing (`/[assetId]/edit`) income assets. */
export function IncomeFormPage({ assetId }: { assetId?: string }) {
  const uid = useAuthStore((state) => state.user?.uid ?? "")
  const router = useRouter()
  const revalidate = useRevalidate()
  const isEditing = Boolean(assetId)

  const detailKey = useMemo(
    () => ["other_income_detail", uid, assetId ?? ""] as const,
    [uid, assetId]
  )
  const assetQuery = useCachedQuery(
    detailKey,
    () => fetchOtherIncomeById(uid, assetId ?? ""),
    { enabled: Boolean(uid && assetId) }
  )
  const existingAsset: OtherIncomeAsset | null = isEditing
    ? (assetQuery.data ?? null)
    : null

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<OtherIncomeFormInput>({
    resolver: zodResolver(otherIncomeSchema),
    defaultValues: toIncomeFormValues(existingAsset),
  })

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "jointHolders",
  })

  useEffect(() => {
    if (isEditing && existingAsset) {
      reset(toIncomeFormValues(existingAsset))
    }
  }, [isEditing, existingAsset, reset])

  const isOnRent = useWatch({ control, name: "isOnRent" }) ?? false
  const hasIncome = useWatch({ control, name: "hasIncome" }) ?? false
  const incomeMode = useWatch({ control, name: "incomeMode" }) ?? "none"
  const agreementMade = useWatch({ control, name: "agreementMade" }) ?? false
  const agreementStartDate = useWatch({ control, name: "agreementStartDate" })
  const agreementPeriodMonths = useWatch({
    control,
    name: "agreementPeriodMonths",
  })
  const remindAfterMonths = useWatch({ control, name: "remindAfterMonths" })
  const depositTaken = useWatch({ control, name: "depositTaken" }) ?? 0
  const ownershipType = useWatch({ control, name: "ownershipType" }) ?? "single"
  const mySharePercent = useWatch({ control, name: "mySharePercent" }) ?? 100
  const jointHolders = useWatch({ control, name: "jointHolders" }) ?? []
  const recurringIncome = useWatch({ control, name: "recurringIncome" }) ?? 0
  const lumpSumAmount = useWatch({ control, name: "lumpSumAmount" }) ?? 0

  const jointSum = jointHolders.reduce(
    (sum, holder) =>
      sum + (Number.isFinite(holder?.sharePercent) ? holder.sharePercent : 0),
    0
  )
  const shareTotal = Number(
    ((Number.isFinite(mySharePercent) ? mySharePercent : 0) + jointSum).toFixed(2)
  )
  const expectedAmount =
    incomeMode === "recurring"
      ? Number.isFinite(recurringIncome)
        ? recurringIncome
        : 0
      : incomeMode === "lump_sum"
        ? Number.isFinite(lumpSumAmount)
          ? lumpSumAmount
          : 0
        : 0
  const myShareAmount =
    (expectedAmount * (ownershipType === "joint" ? mySharePercent : 100)) / 100
  const { endDate, reminderDate } = getAgreementDates({
    agreementMade: isOnRent && agreementMade,
    agreementStartDate: agreementStartDate ?? null,
    agreementPeriodMonths: agreementPeriodMonths ?? null,
    remindAfterMonths: remindAfterMonths ?? null,
  })

  const handleToggleRent = () => {
    const next = !isOnRent
    setValue("isOnRent", next, { shouldDirty: true })
    if (!next) {
      setValue("hasIncome", false)
      setValue("incomeMode", "none")
      setValue("agreementMade", false)
      setValue("depositTaken", 0)
    } else if (!hasIncome) {
      setValue("hasIncome", true)
      setValue("incomeMode", "recurring")
      setValue("frequency", "monthly")
      setValue("incomeDay", 5)
    }
  }

  const handleToggleIncome = () => {
    const next = !hasIncome
    setValue("hasIncome", next, { shouldDirty: true })
    if (next) {
      setValue("incomeMode", "recurring")
      setValue("frequency", "monthly")
      setValue("incomeDay", 5)
    } else {
      setValue("incomeMode", "none")
      setValue("recurringIncome", null)
      setValue("incomeDay", null)
      setValue("frequency", null)
      setValue("lumpSumAmount", null)
      setValue("lumpSumDate", null)
    }
  }

  const handleModeChange = (mode: Exclude<IncomeMode, "none">) => {
    setValue("incomeMode", mode, { shouldDirty: true })
    if (mode === "recurring") {
      setValue("lumpSumAmount", null)
      setValue("lumpSumDate", null)
      setValue("frequency", "monthly")
      setValue("incomeDay", 5)
    } else {
      setValue("recurringIncome", null)
      setValue("incomeDay", null)
      setValue("frequency", null)
    }
  }

  const handleToggleAgreement = () => {
    const next = !agreementMade
    setValue("agreementMade", next, { shouldDirty: true })
    if (next) {
      setValue("agreementStartDate", getTodayIsoDate())
      setValue("agreementPeriodMonths", 11)
    } else {
      setValue("agreementStartDate", null)
      setValue("agreementPeriodMonths", null)
      setValue("remindAfterMonths", null)
    }
  }

  const handleOwnershipChange = (next: OwnershipType) => {
    setValue("ownershipType", next, { shouldDirty: true })
    if (next === "single") {
      setValue("mySharePercent", 100)
      replace([])
    } else if (fields.length === 0) {
      setValue("mySharePercent", 50)
      append({ name: "", sharePercent: 50 })
    }
  }

  const backHref = isEditing ? `/other-incomes/${assetId}` : "/other-incomes"

  const onSubmit = async (values: OtherIncomeFormInput) => {
    try {
      if (existingAsset) {
        await updateOtherIncome(uid, existingAsset, values)
        toast.success("Asset updated")
        await Promise.all([
          revalidate(["other_incomes", uid]),
          revalidate(detailKey),
        ])
        router.push(`/other-incomes/${existingAsset.id}`)
      } else {
        const newId = await createOtherIncome(uid, values)
        toast.success("Asset added")
        await revalidate(["other_incomes", uid])
        router.push(`/other-incomes/${newId}`)
      }
    } catch {
      toast.error(
        isEditing
          ? "Could not update asset. Please try again"
          : "Could not add asset. Please try again"
      )
    }
  }

  if (isEditing && assetQuery.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <div className="h-10 w-36 rounded-2xl bg-card" />
        <div className="h-80 rounded-3xl bg-card" />
      </div>
    )
  }

  if (isEditing && !assetQuery.isLoading && !existingAsset) {
    return (
      <div className="flex flex-col gap-5">
        <Link
          href="/other-incomes"
          className="inline-flex h-10 w-fit items-center gap-2 rounded-2xl bg-card px-4 font-display text-sm font-medium text-foreground hover:bg-muted"
        >
          <ArrowLeftIcon className="size-4" strokeWidth={1.75} />
          Back to assets
        </Link>
        <div className="rounded-3xl bg-card p-12 text-center">
          <p className="subtext">Asset not found or removed</p>
        </div>
      </div>
    )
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
          className="inline-flex h-10 items-center gap-2 rounded-2xl bg-card px-4 font-display text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeftIcon className="size-4" strokeWidth={1.75} />
          {isEditing ? "Back to history" : "Back to assets"}
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-8">
          <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 md:p-6">
            <h2 className="header-text text-base text-foreground">
              Asset details
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_11rem]">
              <SipField id="inc-name" label="Asset name" required>
                <Input
                  id="inc-name"
                  placeholder="Andheri Flat 4B"
                  className={SIP_INPUT_CLASS}
                  {...register("name")}
                />
              </SipField>
              <SipField id="inc-type" label="Type" required>
                <select
                  id="inc-type"
                  className={SIP_SELECT_CLASS}
                  {...register("type")}
                >
                  {INCOME_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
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

          <div className="rounded-3xl bg-card p-5 md:p-6">
            <IncomeArrangementSection
              register={register}
              isOnRent={isOnRent}
              hasIncome={hasIncome}
              incomeMode={incomeMode}
              agreementMade={agreementMade}
              mySharePercent={mySharePercent}
              isJoint={ownershipType === "joint"}
              expectedAmount={expectedAmount}
              onToggleRent={handleToggleRent}
              onToggleIncome={handleToggleIncome}
              onModeChange={handleModeChange}
              onToggleAgreement={handleToggleAgreement}
            />
          </div>

          <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 md:p-6">
            <h2 className="header-text text-base text-foreground">Ownership</h2>
            <SegmentedToggle
              options={OWNERSHIP_OPTIONS}
              value={ownershipType}
              onChange={handleOwnershipChange}
            />
            {ownershipType === "joint" ? (
              <div className="flex flex-col gap-3 rounded-2xl bg-muted/40 p-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">Share split</span>
                  <span
                    className={cn(
                      "font-display font-medium tabular-nums",
                      Math.abs(shareTotal - 100) <= 0.01
                        ? "text-emerald-900 dark:text-primary"
                        : "text-rose-900 dark:text-tertiary"
                    )}
                  >
                    Total {shareTotal}%
                  </span>
                </div>
                <SipField id="inc-my-share" label="Your share (%)" required>
                  <Input
                    id="inc-my-share"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    max="99.99"
                    step="0.01"
                    className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                    {...register("mySharePercent", { valueAsNumber: true })}
                  />
                </SipField>
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="grid grid-cols-[1fr_6.5rem_2.75rem] items-end gap-2"
                  >
                    <SipField
                      id={`holder-name-${index}`}
                      label="Joint holder"
                      required
                    >
                      <div className="flex items-center gap-1.5">
                        <Input
                          id={`holder-name-${index}`}
                          placeholder="Holder name"
                          className={SIP_INPUT_CLASS}
                          {...register(`jointHolders.${index}.name`, {
                            onChange: () => {
                              setValue(`jointHolders.${index}.memberId`, null, {
                                shouldDirty: true,
                              })
                            },
                          })}
                        />
                        <MemberSelect
                          uid={uid}
                          compact
                          memberId={jointHolders[index]?.memberId ?? null}
                          fallbackName={jointHolders[index]?.name ?? ""}
                          placeholder="Pick saved member"
                          onChange={({ memberId, memberName }) => {
                            setValue(`jointHolders.${index}.memberId`, memberId, {
                              shouldDirty: true,
                            })
                            setValue(`jointHolders.${index}.name`, memberName, {
                              shouldDirty: true,
                            })
                          }}
                        />
                      </div>
                    </SipField>
                    <SipField id={`holder-pct-${index}`} label="%" required>
                      <Input
                        id={`holder-pct-${index}`}
                        type="number"
                        inputMode="decimal"
                        min="0.01"
                        max="99.99"
                        step="0.01"
                        placeholder="50"
                        className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                        {...register(`jointHolders.${index}.sharePercent`, {
                          valueAsNumber: true,
                        })}
                      />
                    </SipField>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove holder"
                      onClick={() => remove(index)}
                      className="size-11 rounded-2xl bg-muted/60 text-muted-foreground hover:text-destructive"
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
                    onClick={() => append({ memberId: null, name: "", sharePercent: 0 })}
                    className="self-start rounded-xl"
                  >
                    <PlusIcon className="size-3.5" strokeWidth={2} />
                    Add holder
                  </Button>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>

        <aside className="flex flex-col gap-4 rounded-3xl bg-card p-5 lg:sticky lg:top-6 lg:col-span-4 md:p-6">
          <h2 className="header-text text-base text-foreground">Summary</h2>
          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Status</dt>
              <dd className="font-medium text-foreground">
                {isOnRent ? "On rent / lent" : "Empty"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Payment type</dt>
              <dd className="font-medium text-foreground">
                {!isOnRent || !hasIncome
                  ? "None"
                  : incomeMode === "recurring"
                    ? "Repeating"
                    : "Single payment"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Your share</dt>
              <dd className="font-display font-medium text-foreground tabular-nums">
                {expectedAmount > 0 ? formatInr(myShareAmount, true) : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Deposit taken</dt>
              <dd className="font-display font-medium text-foreground tabular-nums">
                {formatInr(Number.isFinite(depositTaken) ? depositTaken : 0)}
              </dd>
            </div>
            {endDate ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Agreement ends</dt>
                <dd className="font-display text-xs font-medium text-foreground tabular-nums">
                  {formatIsoDate(endDate)}
                </dd>
              </div>
            ) : null}
            {reminderDate ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Reminder date</dt>
                <dd className="font-display text-xs font-medium text-foreground tabular-nums">
                  {formatIsoDate(reminderDate)}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="flex flex-col gap-2 pt-2">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-foreground text-background hover:bg-foreground/90"
            >
              {isSubmitting ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : null}
              {isEditing ? "Save changes" : "Save & view history"}
            </Button>
            <Button type="button" variant="outline" asChild className="w-full">
              <Link href={backHref}>Cancel</Link>
            </Button>
          </div>
        </aside>
      </div>
    </form>
  )
}
