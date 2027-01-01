"use client";

import {
  BrokerDematSelect,
  type BrokerDematSelection,
} from "@/components/broker-select";
import { FormDatePicker } from "@/components/form-date-picker";
import { FormSelect } from "@/components/form-select";
import { SegmentedControl } from "@/components/segmented-control";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ChevronDownIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Controller,
  type Control,
  type UseFormRegister,
} from "react-hook-form";
import {
  EXCHANGE_OPTIONS,
  INVESTMENT_TYPE_OPTIONS,
  type ShareFormInput,
} from "../schemas";
import type { ShareExchange, ShareHolding, StockCatalogEntry } from "../types";

const FIELD_INPUT_CLASS =
  "h-11 bg-muted/60 px-3.5 text-sm placeholder:text-muted-foreground/70";
const TOTAL_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

/** Renders a labeled form control wrapper on the 4px spacing grid. */
function Field({
  id,
  label,
  required = false,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-muted-foreground text-xs font-medium">
        {label}
        {required ? <span className="text-tertiary ml-0.5">*</span> : null}
      </label>
      {children}
    </div>
  );
}

/** Renders the section heading for a group of share fields. */
function SectionHeading({ title }: { title: string }) {
  return <h3 className="header-text text-foreground text-sm">{title}</h3>;
}

interface StockNameComboboxProps {
  register: UseFormRegister<ShareFormInput>;
  exchange: ShareExchange;
  suggestions: ShareHolding[];
  hasExistingStocks: boolean;
  catalogSuggestions: StockCatalogEntry[];
  hasCatalog: boolean;
  onSelectSuggestion?: (share: ShareHolding) => void;
  onSelectCatalogEntry?: (entry: StockCatalogEntry) => void;
}

type ComboboxOption =
  | { kind: "holding"; key: string; item: ShareHolding }
  | { kind: "catalog"; key: string; entry: StockCatalogEntry };

/** Searchable stock name input combining existing holdings and local NSE/BSE scripts. */
function StockNameCombobox({
  register,
  exchange,
  suggestions,
  hasExistingStocks,
  catalogSuggestions,
  hasCatalog,
  onSelectSuggestion,
  onSelectCatalogEntry,
}: StockNameComboboxProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const showHoldings = Boolean(onSelectSuggestion) && hasExistingStocks;
  const showCatalog = Boolean(onSelectCatalogEntry) && hasCatalog;
  const canSuggest = showHoldings || showCatalog;
  const registration = register("scriptName");

  const holdingsOptions: ComboboxOption[] = showHoldings
    ? suggestions.map((item) => ({
        kind: "holding",
        key: `h-${item.id}`,
        item,
      }))
    : [];
  const catalogOptions: ComboboxOption[] = showCatalog
    ? catalogSuggestions.map((entry) => ({
        kind: "catalog",
        key: `c-${exchange}-${(exchange === "NSE" ? entry.nse : entry.bse) ?? entry.name}`,
        entry,
      }))
    : [];
  const options: ComboboxOption[] = [...holdingsOptions, ...catalogOptions];
  const safeActiveIndex =
    activeIndex >= 0 && activeIndex < options.length ? activeIndex : -1;

  useEffect(() => {
    if (!open || safeActiveIndex < 0) return;
    optionRefs.current[safeActiveIndex]?.scrollIntoView({ block: "nearest" });
  }, [open, safeActiveIndex]);

  const closeDropdown = () => {
    setOpen(false);
    setActiveIndex(-1);
  };

  const selectOption = (option: ComboboxOption) => {
    if (option.kind === "holding") {
      onSelectSuggestion?.(option.item);
    } else {
      onSelectCatalogEntry?.(option.entry);
    }
    closeDropdown();
  };

  const handleToggle = () => {
    if (open) {
      closeDropdown();
    } else {
      setOpen(true);
      setActiveIndex(-1);
    }
    containerRef.current?.querySelector("input")?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!canSuggest) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(options.length > 0 ? 0 : -1);
        return;
      }
      setActiveIndex(
        options.length === 0 ? -1 : (safeActiveIndex + 1) % options.length,
      );
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(options.length > 0 ? options.length - 1 : -1);
        return;
      }
      setActiveIndex(
        options.length === 0
          ? -1
          : safeActiveIndex <= 0
            ? options.length - 1
            : safeActiveIndex - 1,
      );
      return;
    }
    if (event.key === "Enter" && open && safeActiveIndex >= 0) {
      event.preventDefault();
      selectOption(options[safeActiveIndex]);
      return;
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      closeDropdown();
    }
  };

  const renderOption = (option: ComboboxOption, index: number) => {
    const isActive = index === safeActiveIndex;
    const label =
      option.kind === "holding" ? option.item.scriptName : option.entry.name;
    const meta =
      option.kind === "holding"
        ? [option.item.symbol, option.item.exchange, `${option.item.qty} qty`]
            .filter(Boolean)
            .join(" · ")
        : ((exchange === "NSE" ? option.entry.nse : option.entry.bse) ?? "");

    return (
      <li
        key={option.key}
        id={`share-name-option-${index}`}
        role="option"
        aria-selected={isActive}
      >
        <button
          ref={(el) => {
            optionRefs.current[index] = el;
          }}
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onMouseEnter={() => setActiveIndex(index)}
          onClick={() => selectOption(option)}
          className={cn(
            "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors duration-150 focus-visible:outline-none",
            isActive
              ? "bg-muted text-foreground dark:bg-neutral-700/80"
              : "text-foreground hover:bg-muted dark:hover:bg-neutral-700/80",
          )}
        >
          <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
          {meta ? (
            <span
              className={cn(
                "text-muted-foreground shrink-0 rounded-lg px-2 py-0.5 text-xs font-medium tabular-nums",
                isActive
                  ? "bg-card dark:bg-neutral-850"
                  : "bg-muted/80 dark:bg-neutral-850/70",
              )}
            >
              {meta}
            </span>
          ) : null}
        </button>
      </li>
    );
  };

  return (
    <div ref={containerRef} className="relative">
      <Input
        id="share-name"
        autoComplete="off"
        role={canSuggest ? "combobox" : undefined}
        aria-expanded={canSuggest ? open : undefined}
        aria-controls={canSuggest ? "share-name-listbox" : undefined}
        aria-autocomplete={canSuggest ? "list" : undefined}
        aria-activedescendant={
          canSuggest && open && safeActiveIndex >= 0
            ? `share-name-option-${safeActiveIndex}`
            : undefined
        }
        placeholder="Tata Consultancy Services"
        className={cn(FIELD_INPUT_CLASS, canSuggest && "pr-9")}
        {...registration}
        onClick={() => {
          if (canSuggest) setOpen(true);
        }}
        onBlur={(event) => {
          registration.onBlur(event);
          closeDropdown();
        }}
        onChange={(event) => {
          registration.onChange(event);
          if (canSuggest) {
            setOpen(true);
            setActiveIndex(-1);
          }
        }}
        onKeyDown={handleKeyDown}
      />
      {canSuggest ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle stocks list"
          onMouseDown={(event) => event.preventDefault()}
          onClick={handleToggle}
          className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 transition-colors"
        >
          <ChevronDownIcon
            className={cn(
              "size-4 transition-transform duration-150",
              open && "rotate-180",
            )}
            strokeWidth={1.75}
          />
        </button>
      ) : null}

      {canSuggest && open ? (
        <ul
          id="share-name-listbox"
          role="listbox"
          data-lenis-prevent
          className="no-scrollbar bg-popover absolute top-full right-0 left-0 z-50 mt-2 max-h-64 overflow-y-auto overscroll-contain rounded-2xl p-2 shadow-[var(--shadow-popover)] dark:bg-neutral-800"
        >
          {holdingsOptions.length > 0 ? (
            <>
              <li
                role="presentation"
                className="text-muted-foreground px-3 pt-1 pb-1.5 text-xs font-medium"
              >
                Your holdings
              </li>
              {holdingsOptions.map((option, index) =>
                renderOption(option, index),
              )}
            </>
          ) : null}

          {holdingsOptions.length > 0 && catalogOptions.length > 0 ? (
            <li
              role="separator"
              className="bg-border/60 my-2 h-px dark:bg-neutral-700"
            />
          ) : null}

          {catalogOptions.length > 0 ? (
            <>
              <li
                role="presentation"
                className="text-muted-foreground px-3 pt-1 pb-1.5 text-xs font-medium"
              >
                All scripts ({exchange})
              </li>
              {catalogOptions.map((option, idx) =>
                renderOption(option, holdingsOptions.length + idx),
              )}
            </>
          ) : null}

          {options.length === 0 ? (
            <li
              role="presentation"
              className="text-muted-foreground px-3 py-2.5 text-xs"
            >
              No match — will add as entered
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

interface ShareBasicFieldsProps {
  register: UseFormRegister<ShareFormInput>;
  exchange: ShareExchange;
  onExchangeChange: (nextExchange: ShareExchange) => void;
  suggestions?: ShareHolding[];
  hasExistingStocks?: boolean;
  catalogSuggestions?: StockCatalogEntry[];
  hasCatalog?: boolean;
  onSelectSuggestion?: (share: ShareHolding) => void;
  onSelectCatalogEntry?: (entry: StockCatalogEntry) => void;
}

/** Renders stock name searchable dropdown, exchange toggle, and optional ticker symbol. */
export function ShareBasicFields({
  register,
  exchange,
  onExchangeChange,
  suggestions = [],
  hasExistingStocks = false,
  catalogSuggestions = [],
  hasCatalog = false,
  onSelectSuggestion,
  onSelectCatalogEntry,
}: ShareBasicFieldsProps) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Basic share details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_10rem]">
        <Field id="share-name" label="Stock name" required>
          <StockNameCombobox
            register={register}
            exchange={exchange}
            suggestions={suggestions}
            hasExistingStocks={hasExistingStocks}
            catalogSuggestions={catalogSuggestions}
            hasCatalog={hasCatalog}
            onSelectSuggestion={onSelectSuggestion}
            onSelectCatalogEntry={onSelectCatalogEntry}
          />
        </Field>
        <Field label="Exchange" required>
          <SegmentedControl
            ariaLabel="Exchange"
            options={EXCHANGE_OPTIONS}
            value={exchange}
            onChange={onExchangeChange}
            variant="muted"
            size="lg"
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="share-symbol" label="Ticker symbol (NSE / BSE code)">
          <Input
            id="share-symbol"
            autoComplete="off"
            placeholder={exchange === "NSE" ? "TCS" : "532540"}
            className={cn(FIELD_INPUT_CLASS, "uppercase tabular-nums")}
            {...register("symbol")}
          />
        </Field>
      </div>
    </section>
  );
}

interface MergePreview {
  existingQty: number;
  newQty: number;
  newAvgPrice: number;
}

interface SharePurchaseFieldsProps {
  register: UseFormRegister<ShareFormInput>;
  control: Control<ShareFormInput>;
  mergePreview?: MergePreview | null;
}

/** Renders quantity, purchase price, date, and optional merge summary. */
export function SharePurchaseFields({
  register,
  control,
  mergePreview = null,
}: SharePurchaseFieldsProps) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Purchase / investment details" />
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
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
        <Field id="share-price" label="Purchase price per share (INR)" required>
          <Input
            id="share-price"
            type="number"
            inputMode="decimal"
            min="0"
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

      {mergePreview ? (
        <div className="bg-primary-soft dark:text-primary flex flex-col gap-2 rounded-2xl px-4 py-3 text-emerald-900">
          <span className="text-xs font-medium">
            Matches existing holding — will update qty & average price
          </span>
          <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
            <div className="flex flex-col">
              <span className="opacity-75">New qty</span>
              <span className="font-display text-sm font-medium">
                {mergePreview.existingQty} → {mergePreview.newQty}
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className="opacity-75">New avg price</span>
              <span className="font-display text-sm font-medium">
                {TOTAL_FORMATTER.format(mergePreview.newAvgPrice)}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

/** Renders optional linked broker & demat selectors, investment type, and notes. */
export function ShareAdditionalFields({
  uid,
  register,
  control,
  brokerId,
  brokerName,
  dematId,
  dematAccount,
  onBrokerDematChange,
}: {
  uid: string;
  register: UseFormRegister<ShareFormInput>;
  control: Control<ShareFormInput>;
  brokerId: string | null;
  brokerName: string;
  dematId: string | null;
  dematAccount: string;
  onBrokerDematChange: (next: BrokerDematSelection) => void;
}) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Additional investment details" />
      <BrokerDematSelect
        uid={uid}
        brokerId={brokerId}
        brokerName={brokerName}
        dematId={dematId}
        dematAccount={dematAccount}
        onChange={onBrokerDematChange}
      />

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
                options={[
                  { value: "", label: "Select type" },
                  ...INVESTMENT_TYPE_OPTIONS,
                ]}
                placeholder="Select type"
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
          className="bg-muted/60 text-foreground placeholder:text-muted-foreground/70 focus-visible:ring-ring/40 w-full min-w-0 resize-none rounded-2xl border-0 px-3.5 py-2.5 text-sm transition-[color,box-shadow,background-color] duration-150 outline-none focus-visible:ring-2"
          {...register("notes")}
        />
      </Field>
    </section>
  );
}
