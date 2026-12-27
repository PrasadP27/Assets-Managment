"use client"

import type { UseFormRegister } from "react-hook-form"
import { Input } from "@/components/ui/input"
import {
  SIP_INPUT_CLASS,
  SIP_SELECT_CLASS,
  SegmentedToggle,
  SipField,
} from "@/features/sips/components/sip-form-ui"
import { formatInr } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  INCOME_FREQUENCY_OPTIONS,
  INCOME_MODE_OPTIONS,
  type OtherIncomeFormInput,
} from "../schemas"
import type { IncomeMode } from "../types"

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
  isOnRent: boolean
  hasIncome: boolean
  incomeMode: IncomeMode
  agreementMade: boolean
  mySharePercent: number
  isJoint: boolean
  expectedAmount: number
  onToggleRent: () => void
  onToggleIncome: () => void
  onModeChange: (mode: Exclude<IncomeMode, "none">) => void
  onToggleAgreement: () => void
}

/** Conditional rent, income mode (repeating vs single payment), agreement, and deposit fields. */
export function IncomeArrangementSection({
  register,
  isOnRent,
  hasIncome,
  incomeMode,
  agreementMade,
  mySharePercent,
  isJoint,
  expectedAmount,
  onToggleRent,
  onToggleIncome,
  onModeChange,
  onToggleAgreement,
}: IncomeArrangementSectionProps) {
  const activeMode: Exclude<IncomeMode, "none"> =
    incomeMode === "lump_sum" ? "lump_sum" : "recurring"

  return (
    <section className="flex flex-col gap-3">
      <h3 className="header-text text-sm text-foreground">Rent & agreement</h3>
      <SwitchRow
        label="On rent / lent out"
        checked={isOnRent}
        onToggle={onToggleRent}
      />

      {isOnRent ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-muted/40 p-4">
          <SwitchRow
            label="Generates income"
            checked={hasIncome}
            onToggle={onToggleIncome}
          />

          {hasIncome ? (
            <>
              <SipField label="Payment type" required>
                <SegmentedToggle
                  options={INCOME_MODE_OPTIONS}
                  value={activeMode}
                  onChange={onModeChange}
                />
              </SipField>

              {activeMode === "recurring" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <SipField id="inc-recurring" label="Current amount (INR)" required>
                    <Input
                      id="inc-recurring"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      step="any"
                      placeholder="25000"
                      className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                      {...register("recurringIncome", { valueAsNumber: true })}
                    />
                  </SipField>
                  <SipField id="inc-day" label="Repeat day (1–31)" required>
                    <Input
                      id="inc-day"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="31"
                      step="1"
                      placeholder="5"
                      className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                      {...register("incomeDay", { valueAsNumber: true })}
                    />
                  </SipField>
                  <SipField id="inc-freq" label="Duration / repeat" required>
                    <select
                      id="inc-freq"
                      className={SIP_SELECT_CLASS}
                      {...register("frequency")}
                    >
                      {INCOME_FREQUENCY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </SipField>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <SipField id="inc-lump" label="Single payment (INR)" required>
                    <Input
                      id="inc-lump"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      step="any"
                      placeholder="200000"
                      className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                      {...register("lumpSumAmount", { valueAsNumber: true })}
                    />
                  </SipField>
                  <SipField id="inc-lump-date" label="Payment date (optional)">
                    <Input
                      id="inc-lump-date"
                      type="date"
                      className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                      {...register("lumpSumDate")}
                    />
                  </SipField>
                </div>
              )}

              {isJoint && expectedAmount > 0 ? (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-primary-soft px-4 py-2.5 text-xs text-emerald-900 dark:text-primary">
                  <span>Your share ({mySharePercent}%)</span>
                  <span className="font-display text-sm font-medium tabular-nums">
                    {formatInr((expectedAmount * mySharePercent) / 100, true)}
                  </span>
                </div>
              ) : null}
            </>
          ) : null}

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

          <SwitchRow
            label="Agreement made"
            checked={agreementMade}
            onToggle={onToggleAgreement}
          />

          {agreementMade ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <SipField id="inc-ag-start" label="Start date" required>
                <Input
                  id="inc-ag-start"
                  type="date"
                  className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                  {...register("agreementStartDate")}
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
                  {...register("agreementPeriodMonths", { valueAsNumber: true })}
                />
              </SipField>
              <SipField id="inc-ag-remind" label="Remind after (months)">
                <Input
                  id="inc-ag-remind"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="600"
                  step="1"
                  placeholder="10"
                  className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                  {...register("remindAfterMonths", {
                    setValueAs: (val) =>
                      val === "" || val === null || val === undefined
                        ? null
                        : Number(val),
                  })}
                />
              </SipField>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
