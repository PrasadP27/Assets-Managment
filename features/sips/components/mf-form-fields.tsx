"use client"

import { Controller, type Control, type UseFormRegister } from "react-hook-form"
import { FormDatePicker } from "@/components/form-date-picker"
import { FormSelect } from "@/components/form-select"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  MF_PLAN_OPTIONS,
  MF_SIP_FREQUENCY_OPTIONS,
  MF_STATUS_OPTIONS,
  MF_TX_TYPE_OPTIONS,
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
      <SipField id="mf-name" label="Fund name" required>
        <Input
          id="mf-name"
          placeholder="Parag Parikh Flexi Cap"
          className={SIP_INPUT_CLASS}
          {...register("fundName")}
        />
      </SipField>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField label="Plan type" required>
          <SegmentedToggle
            options={MF_PLAN_OPTIONS}
            value={planType}
            onChange={onPlanTypeChange}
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

      <SipField label="Investment type" required>
        <SegmentedToggle
          options={MF_TYPE_OPTIONS}
          value={investmentType}
          onChange={onInvestmentTypeChange}
        />
      </SipField>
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
        <SipField id="mf-sip-amount" label="SIP amount (INR)" required>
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SipField id="mf-installment-day" label="Installment day (1–31)" required>
          <Input
            id="mf-installment-day"
            type="number"
            inputMode="numeric"
            min="1"
            max="31"
            step="1"
            placeholder="5"
            className={cn(SIP_INPUT_CLASS, "tabular-nums")}
            {...register("installmentDay", { valueAsNumber: true })}
          />
        </SipField>
        <SipField id="mf-status" label="Status" required>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <FormSelect
                id="mf-status"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                options={MF_STATUS_OPTIONS}
              />
            )}
          />
        </SipField>
      </div>
    </section>
  )
}

/** Renders Lump Sum fields with auto-calculated editable units. */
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
        <SipField id="mf-ls-amount" label="Investment amount (INR)" required>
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
        <SipField id="mf-ls-nav" label="Purchase NAV (INR)" required>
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
        <SipField id="mf-ls-units" label="Units purchased" required>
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

/** Renders the optional initial transaction toggle and fields when adding a fund. */
export function MfInitialTxFields({
  register,
  control,
  enabled,
  onToggle,
  onUnitsManualChange,
}: {
  register: UseFormRegister<MutualFundFormInput>
  control: Control<MutualFundFormInput>
  enabled: boolean
  onToggle: (next: boolean) => void
  onUnitsManualChange: () => void
}) {
  return (
    <section className="flex flex-col gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={() => onToggle(!enabled)}
        className="flex h-11 w-full items-center justify-between rounded-2xl bg-muted/60 px-3.5 text-sm font-medium text-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span>Log initial transaction (optional)</span>
        <span
          className={cn(
            "flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-150",
            enabled
              ? "justify-end bg-primary"
              : "justify-start bg-neutral-400/40"
          )}
        >
          <span className="size-5 rounded-full bg-card shadow-xs" />
        </span>
      </button>

      {enabled ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-muted/40 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SipField id="mf-tx-type" label="Transaction type" required>
              <Controller
                control={control}
                name="txType"
                render={({ field }) => (
                  <FormSelect
                    id="mf-tx-type"
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    options={MF_TX_TYPE_OPTIONS}
                  />
                )}
              />
            </SipField>
            <SipField id="mf-tx-date" label="Transaction date" required>
              <Controller
                control={control}
                name="txDate"
                render={({ field }) => (
                  <FormDatePicker
                    id="mf-tx-date"
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                  />
                )}
              />
            </SipField>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SipField id="mf-tx-amount" label="Amount (INR)" required>
              <Input
                id="mf-tx-amount"
                type="number"
                inputMode="decimal"
                min="1"
                step="any"
                placeholder="5000"
                className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                {...register("txAmount", { valueAsNumber: true })}
              />
            </SipField>
            <SipField id="mf-tx-nav" label="NAV (INR)" required>
              <Input
                id="mf-tx-nav"
                type="number"
                inputMode="decimal"
                min="0.0001"
                step="any"
                placeholder="82.45"
                className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                {...register("txNav", { valueAsNumber: true })}
              />
            </SipField>
            <SipField id="mf-tx-units" label="Units" required>
              <Input
                id="mf-tx-units"
                type="number"
                inputMode="decimal"
                min="0.0001"
                step="any"
                placeholder="Auto"
                className={cn(SIP_INPUT_CLASS, "tabular-nums")}
                {...register("txUnits", {
                  valueAsNumber: true,
                  onChange: onUnitsManualChange,
                })}
              />
            </SipField>
          </div>

          <SipField id="mf-tx-ref" label="Transaction reference">
            <Input
              id="mf-tx-ref"
              placeholder="Order or folio ref"
              className={cn(SIP_INPUT_CLASS, "tabular-nums")}
              {...register("txReference")}
            />
          </SipField>

          <SipField id="mf-tx-notes" label="Notes">
            <textarea
              id="mf-tx-notes"
              rows={2}
              placeholder="Additional information"
              className="w-full min-w-0 resize-none rounded-2xl border-0 bg-muted/60 px-3.5 py-2.5 text-sm text-foreground outline-none transition-[color,box-shadow,background-color] duration-150 placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring/40"
              {...register("txNotes")}
            />
          </SipField>
        </div>
      ) : null}
    </section>
  )
}
