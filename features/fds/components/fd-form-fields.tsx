"use client"

import type { UseFormRegister } from "react-hook-form"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  AUTO_RENEWAL_INSTRUCTION_OPTIONS,
  COMPOUNDING_OPTIONS,
  FD_HOLDER_OPTIONS,
  FD_TYPE_OPTIONS,
  PAYOUT_OPTIONS,
  TENURE_UNIT_OPTIONS,
  type FdFormInput,
} from "../schemas"
import type { FdType } from "../types"

const FIELD_INPUT_CLASS = "h-11 bg-muted/60 px-3.5 text-sm placeholder:text-muted-foreground/70"
const FIELD_SELECT_CLASS =
  "h-11 w-full min-w-0 appearance-none rounded-2xl border-0 bg-muted/60 px-3.5 text-sm text-foreground outline-none transition-[color,box-shadow,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring/40"

/** Renders a labeled form control wrapper on the 4px spacing grid. */
function Field({
  id,
  label,
  required = false,
  children,
}: {
  id?: string
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
        {required ? <span className="ml-0.5 text-tertiary">*</span> : null}
      </label>
      {children}
    </div>
  )
}

/** Renders the section heading for a group of FD fields. */
function SectionHeading({ title }: { title: string }) {
  return <h3 className="header-text text-sm text-foreground">{title}</h3>
}

interface FdBasicFieldsProps {
  register: UseFormRegister<FdFormInput>
  fdType: FdType
  onFdTypeChange: (nextType: FdType) => void
}

/** Renders Basic FD Details: name, optional FD number, FD type toggle, and holder. */
export function FdBasicFields({
  register,
  fdType,
  onFdTypeChange,
}: FdBasicFieldsProps) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Basic FD details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="fd-name" label="FD name" required>
          <Input
            id="fd-name"
            placeholder="HDFC Tax Saver"
            className={FIELD_INPUT_CLASS}
            {...register("name")}
          />
        </Field>
        <Field id="fd-number" label="FD number">
          <Input
            id="fd-number"
            placeholder="FD-884210"
            className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
            {...register("fdNumber")}
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="FD type" required>
          <div className="grid h-11 grid-cols-2 gap-1 rounded-2xl bg-muted/60 p-1">
            {FD_TYPE_OPTIONS.map((option) => {
              const active = fdType === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFdTypeChange(option.value)}
                  className={cn(
                    "rounded-xl text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    active
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </Field>

        <Field id="fd-holder" label="FD holder" required>
          <select
            id="fd-holder"
            className={FIELD_SELECT_CLASS}
            {...register("holder")}
          >
            {FD_HOLDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </section>
  )
}

interface FdInvestmentFieldsProps {
  register: UseFormRegister<FdFormInput>
  fdType: FdType
}

/** Renders Investment Details with conditional compounding or payout frequency. */
export function FdInvestmentFields({
  register,
  fdType,
}: FdInvestmentFieldsProps) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Investment details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="fd-principal" label="Principal amount (INR)" required>
          <Input
            id="fd-principal"
            type="number"
            inputMode="decimal"
            min="1"
            step="any"
            placeholder="100000"
            className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
            {...register("principal", { valueAsNumber: true })}
          />
        </Field>
        <Field id="fd-rate" label="Interest rate (%)" required>
          <Input
            id="fd-rate"
            type="number"
            inputMode="decimal"
            min="0.01"
            max="50"
            step="0.01"
            placeholder="7.25"
            className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
            {...register("interestRate", { valueAsNumber: true })}
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="fd-investment-date" label="Investment date" required>
          <Input
            id="fd-investment-date"
            type="date"
            className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
            {...register("investmentDate")}
          />
        </Field>

        <div className="grid grid-cols-[1fr_7.5rem] gap-2">
          <Field id="fd-tenure" label="Tenure" required>
            <Input
              id="fd-tenure"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              placeholder="1"
              className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
              {...register("tenure", { valueAsNumber: true })}
            />
          </Field>
          <Field id="fd-tenure-unit" label="Unit" required>
            <select
              id="fd-tenure-unit"
              className={FIELD_SELECT_CLASS}
              {...register("tenureUnit")}
            >
              {TENURE_UNIT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {fdType === "cumulative" ? (
        <Field id="fd-compounding" label="Compounding frequency" required>
          <select
            id="fd-compounding"
            className={FIELD_SELECT_CLASS}
            {...register("compoundingFrequency")}
          >
            {COMPOUNDING_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      ) : (
        <Field id="fd-payout" label="Interest payout frequency" required>
          <select
            id="fd-payout"
            className={FIELD_SELECT_CLASS}
            {...register("interestPayoutFrequency")}
          >
            {PAYOUT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      )}
    </section>
  )
}

interface FdMaturityFieldsProps {
  register: UseFormRegister<FdFormInput>
  autoRenewal: boolean
  onAutoRenewalChange: (enabled: boolean) => void
  onMaturityManualChange: () => void
}

/** Renders Maturity Details with auto-renewal switch and conditional instructions. */
export function FdMaturityFields({
  register,
  autoRenewal,
  onAutoRenewalChange,
  onMaturityManualChange,
}: FdMaturityFieldsProps) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Maturity details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="fd-maturity-date" label="Maturity date" required>
          <Input
            id="fd-maturity-date"
            type="date"
            className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
            {...register("maturityDate", {
              onChange: onMaturityManualChange,
            })}
          />
        </Field>

        <Field label="Auto renewal" required>
          <button
            type="button"
            role="switch"
            aria-checked={autoRenewal}
            onClick={() => onAutoRenewalChange(!autoRenewal)}
            className="flex h-11 w-full items-center justify-between rounded-2xl bg-muted/60 px-3.5 text-sm font-medium text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span>{autoRenewal ? "On" : "Off"}</span>
            <span
              className={cn(
                "flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-150",
                autoRenewal ? "bg-primary justify-end" : "bg-neutral-400/40 justify-start"
              )}
            >
              <span className="size-5 rounded-full bg-card shadow-xs" />
            </span>
          </button>
        </Field>
      </div>

      {autoRenewal ? (
        <Field id="fd-renewal-instruction" label="Renewal instructions" required>
          <select
            id="fd-renewal-instruction"
            className={FIELD_SELECT_CLASS}
            {...register("renewalInstruction")}
          >
            {AUTO_RENEWAL_INSTRUCTION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
    </section>
  )
}
