"use client"

import { XIcon } from "lucide-react"
import {
  Controller,
  useWatch,
  type Control,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form"
import { AnimatedCollapse, AnimatedSwap } from "@/components/animated-collapse"
import { FormDatePicker } from "@/components/form-date-picker"
import { FormSelect } from "@/components/form-select"
import { Input } from "@/components/ui/input"
import {
  SIP_INPUT_CLASS,
  SegmentedToggle,
  SipField,
} from "@/features/sips/components/sip-form-ui"
import { cn } from "@/lib/utils"
import {
  INCOME_FREQUENCY_OPTIONS,
  INCOME_MODE_OPTIONS,
  getIncomeTimingOptions,
  type OtherIncomeFormInput,
} from "../schemas"
import type { IncomeFrequency, IncomeMode, IncomeScheduleTiming } from "../types"

const RENT_DAY_LABELS: Record<IncomeFrequency, string> = {
  monthly: "Which date of the month (1–31)",
  quarterly: "After which day (1–31)",
  half_yearly: "After which day (1–31)",
  yearly: "Which day (1–31)",
}

/** Borderless toggle row matching app surface contrast styling. */
export function SwitchRow({
  label,
  checked,
  onToggle,
}: {
  label: string
  checked: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="flex h-11 w-full items-center justify-between rounded-2xl bg-muted/60 px-3.5 text-sm font-medium text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span>{label}</span>
      <span
        className={cn(
          "flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-150",
          checked ? "justify-end bg-primary" : "justify-start bg-neutral-400/40"
        )}
      >
        <span className="size-5 rounded-full bg-card shadow-xs" />
      </span>
    </button>
  )
}

interface IncomeArrangementSectionProps {
  register: UseFormRegister<OtherIncomeFormInput>
  control: Control<OtherIncomeFormInput>
  setValue: UseFormSetValue<OtherIncomeFormInput>
  isOnRent: boolean
  incomeMode: IncomeMode
  onToggleRent: () => void
  onModeChange: (mode: Exclude<IncomeMode, "none">) => void
}

/** Conditional rent, income mode (repeating vs single payment), and deposit fields. */
export function IncomeArrangementSection({
  register,
  control,
  setValue,
  isOnRent,
  incomeMode,
  onToggleRent,
  onModeChange,
}: IncomeArrangementSectionProps) {
  const activeMode: Exclude<IncomeMode, "none"> =
    incomeMode === "lump_sum" ? "lump_sum" : "recurring"
  const frequency = useWatch({ control, name: "frequency" }) ?? "monthly"
  const incomeTiming = useWatch({ control, name: "incomeTiming" }) ?? "start"
  const timingOptions = getIncomeTimingOptions(frequency)
  const rentDayLabel = RENT_DAY_LABELS[frequency] ?? RENT_DAY_LABELS.monthly

  /** Clears custom day when switching to a preset timing option. */
  const handleTimingChange = (next: string) => {
    const timing = next as IncomeScheduleTiming
    setValue("incomeTiming", timing, { shouldDirty: true })
    if (timing !== "custom") {
      setValue("incomeDay", null, { shouldDirty: true })
    } else {
      setValue("incomeDay", 5, { shouldDirty: true })
    }
  }

  return (
    <section className="flex flex-col">
      <h3 className="header-text mb-3 text-sm text-foreground">
        Rent & income
      </h3>
      <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
        <SwitchRow
          label="On rent / lent out"
          checked={isOnRent}
          onToggle={onToggleRent}
        />
      </div>

      <AnimatedCollapse show={isOnRent}>
        <div className="pt-3">
          <div className="flex flex-col rounded-2xl bg-muted/40 p-4">
            <div className="flex flex-col pb-3">
              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
                <SipField label="Payment type" required>
                  <SegmentedToggle
                    options={INCOME_MODE_OPTIONS}
                    value={activeMode}
                    onChange={onModeChange}
                  />
                </SipField>

                <AnimatedSwap activeKey={activeMode}>
                  {activeMode === "recurring" ? (
                    <SipField
                      id="inc-recurring"
                      label="Current amount (INR)"
                      required
                    >
                      <Input
                        id="inc-recurring"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        placeholder="0"
                        className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                        {...register("recurringIncome", {
                          valueAsNumber: true,
                        })}
                      />
                    </SipField>
                  ) : (
                    <SipField
                      id="inc-lump"
                      label="Single payment (INR)"
                      required
                    >
                      <Input
                        id="inc-lump"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        placeholder="0"
                        className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                        {...register("lumpSumAmount", {
                          valueAsNumber: true,
                        })}
                      />
                    </SipField>
                  )}
                </AnimatedSwap>
              </div>

                <AnimatedSwap activeKey={activeMode} className="pt-3">
                  {activeMode === "recurring" ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <SipField id="inc-freq" label="Rent duration" required>
                        <Controller
                          control={control}
                          name="frequency"
                          render={({ field }) => (
                            <FormSelect
                              id="inc-freq"
                              value={field.value ?? ""}
                              onValueChange={field.onChange}
                              options={INCOME_FREQUENCY_OPTIONS}
                              placeholder="Select duration"
                            />
                          )}
                        />
                      </SipField>
                      <SipField
                        id={incomeTiming === "custom" ? "inc-day" : "inc-timing"}
                        label={
                          incomeTiming === "custom"
                            ? rentDayLabel
                            : "When rent is due"
                        }
                        required
                      >
                        {incomeTiming === "custom" ? (
                          <div className="flex items-center gap-1.5">
                            <Input
                              id="inc-day"
                              type="number"
                              inputMode="numeric"
                              min="1"
                              max="31"
                              step="1"
                              placeholder="5"
                              className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                              {...register("incomeDay", {
                                valueAsNumber: true,
                              })}
                            />
                            <button
                              type="button"
                              onClick={() => handleTimingChange("start")}
                              aria-label="Back to timing options"
                              title="Back to options"
                              className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              <XIcon className="size-4 shrink-0" strokeWidth={1.75} />
                            </button>
                          </div>
                        ) : (
                          <FormSelect
                            id="inc-timing"
                            value={incomeTiming}
                            onValueChange={handleTimingChange}
                            options={timingOptions}
                            placeholder="Select timing"
                          />
                        )}
                      </SipField>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <SipField
                        id="inc-lump-date"
                        label="Payment date (optional)"
                      >
                        <Controller
                          control={control}
                          name="lumpSumDate"
                          render={({ field }) => (
                            <FormDatePicker
                              id="inc-lump-date"
                              value={field.value ?? ""}
                              onValueChange={field.onChange}
                              placeholder="Select payment date"
                            />
                          )}
                        />
                      </SipField>
                    </div>
                  )}
                </AnimatedSwap>
              </div>

            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
              <SipField id="inc-deposit" label="Deposit taken (INR)">
                <Input
                  id="inc-deposit"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  placeholder="0"
                  className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                  {...register("depositTaken", { valueAsNumber: true })}
                />
              </SipField>
            </div>
          </div>
        </div>
      </AnimatedCollapse>
    </section>
  )
}

interface AgreementSectionProps {
  register: UseFormRegister<OtherIncomeFormInput>
  control: Control<OtherIncomeFormInput>
  agreementMade: boolean
  onToggleAgreement: () => void
}

/** Standalone agreement card shown when an asset is on rent / lent out. */
export function AgreementSection({
  register,
  control,
  agreementMade,
  onToggleAgreement,
}: AgreementSectionProps) {
  return (
    <section className="flex flex-col rounded-3xl bg-card p-5 md:p-6">
      <h2 className="header-text mb-4 text-base text-foreground">Agreement</h2>
      <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-2">
        <SwitchRow
          label="Agreement made"
          checked={agreementMade}
          onToggle={onToggleAgreement}
        />
      </div>

      <AnimatedCollapse show={agreementMade}>
        <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-2">
          <SipField id="inc-ag-start" label="Start date" required>
            <Controller
              control={control}
              name="agreementStartDate"
              render={({ field }) => (
                <FormDatePicker
                  id="inc-ag-start"
                  value={field.value ?? ""}
                  onValueChange={field.onChange}
                  placeholder="Select start date"
                />
              )}
            />
          </SipField>
          <SipField id="inc-ag-period" label="Period (months)" required>
            <Input
              id="inc-ag-period"
              type="number"
              inputMode="numeric"
              min="1"
              max="600"
              step="1"
              placeholder="11"
              className={cn(SIP_INPUT_CLASS, "tabular-nums")}
              {...register("agreementPeriodMonths", {
                valueAsNumber: true,
              })}
            />
          </SipField>
        </div>
      </AnimatedCollapse>
    </section>
  )
}
