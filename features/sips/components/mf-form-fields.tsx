"use client"

import { Controller, type Control, type UseFormRegister } from "react-hook-form"
import { BankSelect } from "@/components/bank-select"
import { FormDatePicker } from "@/components/form-date-picker"
import { FormSelect } from "@/components/form-select"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  MF_PLAN_OPTIONS,
  MF_SIP_FREQUENCY_OPTIONS,
  MF_TYPE_OPTIONS,
  type MutualFundFormInput,
} from "../schemas"
import type { MfInvestmentType, MfPlanType } from "../types"
import {
  SIP_INPUT_CLASS,
  SegmentedToggle,
  SipField,
} from "./sip-form-ui"

interface MfCommonFieldsProps {
  register: UseFormRegister<MutualFundFormInput>
  planType: MfPlanType
  investmentType: MfInvestmentType
  onPlanTypeChange: (value: MfPlanType) => void
  onInvestmentTypeChange: (value: MfInvestmentType) => void
}

/** Renders shared Mutual Fund fields: name, plan type, folio, and investment type. */
export function MfCommonFields({
  register,
  planType,
  investmentType,
  onPlanTypeChange,
  onInvestmentTypeChange,
}: MfCommonFieldsProps) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="header-text text-sm text-foreground">Fund details</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField id="mf-name" label="Fund name" required>
          <Input
            id="mf-name"
            placeholder="Parag Parikh Flexi Cap"
            className={SIP_INPUT_CLASS}
            {...register("fundName")}
          />
        </SipField>
        <SipField id="mf-folio" label="Folio number">
          <Input
            id="mf-folio"
            placeholder="12345678/90"
            className={cn(SIP_INPUT_CLASS, "tabular-nums")}
            {...register("folioNumber")}
          />
        </SipField>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField label="Scheme type" required>
          <SegmentedToggle
            options={MF_PLAN_OPTIONS}
            value={planType}
            onChange={onPlanTypeChange}
          />
        </SipField>
        <SipField label="Investment type" required>
          <SegmentedToggle
            options={MF_TYPE_OPTIONS}
            value={investmentType}
            onChange={onInvestmentTypeChange}
          />
        </SipField>
      </div>
    </section>
  )
}

/** Renders SIP schedule fields when investment type is `sip`. */
export function MfSipFields({
  register,
  control,
}: {
  register: UseFormRegister<MutualFundFormInput>
  control: Control<MutualFundFormInput>
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="header-text text-sm text-foreground">SIP details</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField id="mf-sip-amount" label="Amount (INR)" required>
          <Input
            id="mf-sip-amount"
            type="number"
            inputMode="decimal"
            min="1"
            step="any"
            placeholder="5000"
            className={cn(SIP_INPUT_CLASS, "tabular-nums")}
            {...register("sipAmount", { valueAsNumber: true })}
          />
        </SipField>
        <SipField id="mf-sip-freq" label="Frequency" required>
          <Controller
            control={control}
            name="frequency"
            render={({ field }) => (
              <FormSelect
                id="mf-sip-freq"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                options={MF_SIP_FREQUENCY_OPTIONS}
              />
            )}
          />
        </SipField>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField id="mf-start-date" label="Start date" required>
          <Controller
            control={control}
            name="startDate"
            render={({ field }) => (
              <FormDatePicker
                id="mf-start-date"
                value={field.value ?? ""}
                onValueChange={field.onChange}
              />
            )}
          />
        </SipField>
        <SipField id="mf-end-date" label="End date (optional)">
          <Controller
            control={control}
            name="endDate"
            render={({ field }) => (
              <FormDatePicker
                id="mf-end-date"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                placeholder="No end date"
              />
            )}
          />
        </SipField>
      </div>
    </section>
  )
}

/** Renders Lump Sum fields (no frequency or end date; NAV & units optional). */
export function MfLumpSumFields({
  register,
  control,
  onUnitsManualChange,
}: {
  register: UseFormRegister<MutualFundFormInput>
  control: Control<MutualFundFormInput>
  onUnitsManualChange: () => void
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="header-text text-sm text-foreground">Lump sum details</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField id="mf-ls-amount" label="Amount (INR)" required>
          <Input
            id="mf-ls-amount"
            type="number"
            inputMode="decimal"
            min="1"
            step="any"
            placeholder="50000"
            className={cn(SIP_INPUT_CLASS, "tabular-nums")}
            {...register("investmentAmount", { valueAsNumber: true })}
          />
        </SipField>
        <SipField id="mf-ls-date" label="Investment date" required>
          <Controller
            control={control}
            name="investmentDate"
            render={({ field }) => (
              <FormDatePicker
                id="mf-ls-date"
                value={field.value ?? ""}
                onValueChange={field.onChange}
              />
            )}
          />
        </SipField>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField id="mf-ls-nav" label="Purchase NAV (optional)">
          <Input
            id="mf-ls-nav"
            type="number"
            inputMode="decimal"
            min="0.0001"
            step="any"
            placeholder="82.45"
            className={cn(SIP_INPUT_CLASS, "tabular-nums")}
            {...register("purchaseNav", { valueAsNumber: true })}
          />
        </SipField>
        <SipField id="mf-ls-units" label="Units (optional)">
          <Input
            id="mf-ls-units"
            type="number"
            inputMode="decimal"
            min="0.0001"
            step="any"
            placeholder="Auto-calculated"
            className={cn(SIP_INPUT_CLASS, "tabular-nums")}
            {...register("unitsPurchased", {
              valueAsNumber: true,
              onChange: onUnitsManualChange,
            })}
          />
        </SipField>
      </div>
    </section>
  )
}

/** Renders the optional linked bank account and active toggle for a Mutual Fund. */
export function MfBankField({
  uid,
  bankId,
  bankName,
  isActive,
  onChange,
  onActiveChange,
}: {
  uid: string
  bankId: string | null
  bankName: string
  isActive: boolean
  onChange: (next: { bankId: string | null; bankName: string }) => void
  onActiveChange: (active: boolean) => void
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="header-text text-sm text-foreground">Bank &amp; status</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField id="mf-bank" label="Bank (optional)">
          <BankSelect
            id="mf-bank"
            uid={uid}
            bankId={bankId}
            fallbackName={bankName}
            onChange={onChange}
            placeholder="Select bank"
          />
        </SipField>
        <SipField label="Status">
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            onClick={() => onActiveChange(!isActive)}
            className="flex h-11 w-full items-center justify-between rounded-2xl bg-muted/60 px-3.5 text-sm font-medium text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span>{isActive ? "Active" : "Not active"}</span>
            <span
              className={cn(
                "flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-150",
                isActive
                  ? "justify-end bg-primary"
                  : "justify-start bg-neutral-400/40"
              )}
            >
              <span className="size-5 rounded-full bg-card shadow-xs" />
            </span>
          </button>
        </SipField>
      </div>
    </section>
  )
}
