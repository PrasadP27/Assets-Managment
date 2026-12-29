"use client"

import { useRef, useState } from "react"
import { ChevronDownIcon } from "lucide-react"
import { Controller, type Control, type UseFormRegister } from "react-hook-form"
import { FormDatePicker } from "@/components/form-date-picker"
import { FormSelect } from "@/components/form-select"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  EXCHANGE_OPTIONS,
  INVESTMENT_TYPE_OPTIONS,
  PORTFOLIO_CATEGORY_OPTIONS,
  type ShareFormInput,
} from "../schemas"
import type { ShareExchange, ShareHolding } from "../types"

const FIELD_INPUT_CLASS =
  "h-11 bg-muted/60 px-3.5 text-sm placeholder:text-muted-foreground/70"
const TOTAL_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
})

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

/** Renders the section heading for a group of share fields. */
function SectionHeading({ title }: { title: string }) {
  return <h3 className="header-text text-sm text-foreground">{title}</h3>
}

interface StockNameComboboxProps {
  register: UseFormRegister<ShareFormInput>
  suggestions: ShareHolding[]
  hasExistingStocks: boolean
  onSelectSuggestion?: (share: ShareHolding) => void
}

/** Searchable stock name input with dropdown suggestions for existing holdings. */
function StockNameCombobox({
  register,
  suggestions,
  hasExistingStocks,
  onSelectSuggestion,
}: StockNameComboboxProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const canSuggest = Boolean(onSelectSuggestion) && hasExistingStocks
  const registration = register("scriptName")

  const handleToggle = () => {
    setOpen((prev) => !prev)
    containerRef.current?.querySelector("input")?.focus()
  }

  return (
    <div ref={containerRef} className="relative">
      <Input
        id="share-name"
        autoComplete="off"
        role={canSuggest ? "combobox" : undefined}
        aria-expanded={canSuggest ? open : undefined}
        aria-controls={canSuggest ? "share-name-listbox" : undefined}
        aria-autocomplete={canSuggest ? "list" : undefined}
        placeholder="Tata Consultancy Services"
        className={cn(FIELD_INPUT_CLASS, canSuggest && "pr-9")}
        {...registration}
        onFocus={() => {
          if (canSuggest) setOpen(true)
        }}
        onBlur={(event) => {
          registration.onBlur(event)
          setOpen(false)
        }}
        onChange={(event) => {
          registration.onChange(event)
          if (canSuggest) setOpen(true)
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false)
        }}
      />
      {canSuggest ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle existing stocks list"
          onMouseDown={(event) => event.preventDefault()}
          onClick={handleToggle}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronDownIcon
            className={cn(
              "size-4 transition-transform duration-150",
              open && "rotate-180"
            )}
            strokeWidth={1.75}
          />
        </button>
      ) : null}

      {canSuggest && open ? (
        <ul
          id="share-name-listbox"
          role="listbox"
          className="absolute top-full right-0 left-0 z-30 mt-1.5 max-h-48 overflow-y-auto rounded-2xl bg-popover p-1.5 shadow-[var(--shadow-popover)]"
        >
          {suggestions.length > 0 ? (
            suggestions.map((item) => (
              <li key={item.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onSelectSuggestion?.(item)
                    setOpen(false)
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm text-foreground transition-colors duration-150 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <span className="truncate font-medium">
                    {item.scriptName}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {item.exchange} · {item.qty} qty
                  </span>
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-xs text-muted-foreground">
              No existing match — will add as new stock
            </li>
          )}
        </ul>
      ) : null}
    </div>
  )
}

interface ShareBasicFieldsProps {
  register: UseFormRegister<ShareFormInput>
  exchange: ShareExchange
  onExchangeChange: (nextExchange: ShareExchange) => void
  suggestions?: ShareHolding[]
  hasExistingStocks?: boolean
  onSelectSuggestion?: (share: ShareHolding) => void
}

/** Renders stock name searchable dropdown and NSE/BSE segmented exchange toggle. */
export function ShareBasicFields({
  register,
  exchange,
  onExchangeChange,
  suggestions = [],
  hasExistingStocks = false,
  onSelectSuggestion,
}: ShareBasicFieldsProps) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Basic share details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_10rem]">
        <Field id="share-name" label="Stock name" required>
          <StockNameCombobox
            register={register}
            suggestions={suggestions}
            hasExistingStocks={hasExistingStocks}
            onSelectSuggestion={onSelectSuggestion}
          />
        </Field>
        <Field label="Exchange" required>
          <div className="grid h-11 grid-cols-2 gap-1 rounded-2xl bg-muted/60 p-1">
            {EXCHANGE_OPTIONS.map((option) => {
              const active = exchange === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onExchangeChange(option.value)}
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
      </div>
    </section>
  )
}

interface MergePreview {
  existingQty: number
  newQty: number
  newAvgPrice: number
  newTotalInvestment: number
}

interface SharePurchaseFieldsProps {
  register: UseFormRegister<ShareFormInput>
  control: Control<ShareFormInput>
  totalInvestment: number
  mergePreview?: MergePreview | null
}

/** Renders purchase fields with live total investment and optional merge summary. */
export function SharePurchaseFields({
  register,
  control,
  totalInvestment,
  mergePreview = null,
}: SharePurchaseFieldsProps) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Purchase / investment details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field id="share-qty" label="Quantity" required>
          <Input
            id="share-qty"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            placeholder="25"
            className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
            {...register("qty", { valueAsNumber: true })}
          />
        </Field>
        <Field id="share-price" label="Purchase price (INR)" required>
          <Input
            id="share-price"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            placeholder="3680"
            className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
            {...register("purchasePrice", { valueAsNumber: true })}
          />
        </Field>
        <Field id="share-date" label="Purchase date" required>
          <Controller
            control={control}
            name="purchaseDate"
            render={({ field }) => (
              <FormDatePicker
                id="share-date"
                value={field.value ?? ""}
                onValueChange={field.onChange}
              />
            )}
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="share-brokerage" label="Brokerage charges (INR)">
          <Input
            id="share-brokerage"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0"
            className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
            {...register("brokerageCharges", { valueAsNumber: true })}
          />
        </Field>
        <Field id="share-other-charges" label="Other charges (INR)">
          <Input
            id="share-other-charges"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0"
            className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
            {...register("otherCharges", { valueAsNumber: true })}
          />
        </Field>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3">
        <div className="flex flex-col">
          <span className="text-xs font-medium text-muted-foreground">
            {mergePreview ? "New lot total" : "Total investment"}
          </span>
          <span className="text-[11px] text-muted-foreground/80">
            Quantity × purchase price + charges
          </span>
        </div>
        <span className="font-display text-lg font-medium text-foreground tabular-nums">
          {TOTAL_FORMATTER.format(totalInvestment)}
        </span>
      </div>

      {mergePreview ? (
        <div className="flex flex-col gap-2 rounded-2xl bg-primary-soft px-4 py-3 text-emerald-900 dark:text-primary">
          <span className="text-xs font-medium">
            Matches existing holding — will update qty & average price
          </span>
          <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
            <div className="flex flex-col">
              <span className="opacity-75">New qty</span>
              <span className="font-display text-sm font-medium">
                {mergePreview.existingQty} → {mergePreview.newQty}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="opacity-75">New avg price</span>
              <span className="font-display text-sm font-medium">
                {TOTAL_FORMATTER.format(mergePreview.newAvgPrice)}
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className="opacity-75">New total</span>
              <span className="font-display text-sm font-medium">
                {TOTAL_FORMATTER.format(mergePreview.newTotalInvestment)}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

/** Renders optional broker, demat account, investment type, category, and notes. */
export function ShareAdditionalFields({
  register,
  control,
}: {
  register: UseFormRegister<ShareFormInput>
  control: Control<ShareFormInput>
}) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Additional investment details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="share-broker" label="Broker name">
          <Input
            id="share-broker"
            placeholder="Zerodha, Groww, Angel One"
            className={FIELD_INPUT_CLASS}
            {...register("brokerName")}
          />
        </Field>
        <Field id="share-demat" label="Demat account">
          <Input
            id="share-demat"
            placeholder="Account or broker ref"
            className={cn(FIELD_INPUT_CLASS, "tabular-nums")}
            {...register("dematAccount")}
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="share-type" label="Investment type">
          <Controller
            control={control}
            name="investmentType"
            render={({ field }) => (
              <FormSelect
                id="share-type"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                options={[{ value: "", label: "Select type" }, ...INVESTMENT_TYPE_OPTIONS]}
                placeholder="Select type"
              />
            )}
          />
        </Field>
        <Field id="share-category" label="Portfolio category">
          <Controller
            control={control}
            name="portfolioCategory"
            render={({ field }) => (
              <FormSelect
                id="share-category"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                options={[{ value: "", label: "Select category" }, ...PORTFOLIO_CATEGORY_OPTIONS]}
                placeholder="Select category"
              />
            )}
          />
        </Field>
      </div>

      <Field id="share-notes" label="Notes">
        <textarea
          id="share-notes"
          rows={2}
          placeholder="Additional information"
          className="w-full min-w-0 resize-none rounded-2xl border-0 bg-muted/60 px-3.5 py-2.5 text-sm text-foreground outline-none transition-[color,box-shadow,background-color] duration-150 placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring/40"
          {...register("notes")}
        />
      </Field>
    </section>
  )
}
