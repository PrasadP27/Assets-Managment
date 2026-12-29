"use client";

import { BankSelect } from "@/components/bank-select";
import { FormDatePicker } from "@/components/form-date-picker";
import { FormSelect } from "@/components/form-select";
import { MemberMultiSelect, MemberSelect } from "@/components/member-select";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  Controller,
  useWatch,
  type Control,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import {
  AUTO_RENEWAL_INSTRUCTION_OPTIONS,
  COMPOUNDING_OPTIONS,
  FD_HOLDER_OPTIONS,
  FD_TYPE_OPTIONS,
  PAYOUT_OPTIONS,
  TENURE_UNIT_OPTIONS,
  type FdFormInput,
} from "../schemas";
import type { FdHolder, FdType } from "../types";

const FIELD_INPUT_CLASS =
  "h-11 bg-muted/60 px-3.5 text-sm placeholder:text-muted-foreground/70";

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

/** Renders the section heading for a group of FD fields. */
function SectionHeading({ title }: { title: string }) {
  return <h3 className="header-text text-foreground text-sm">{title}</h3>;
}

interface FdBasicFieldsProps {
  register: UseFormRegister<FdFormInput>;
  control: Control<FdFormInput>;
  uid: string;
  holder: FdHolder;
  setValue: UseFormSetValue<FdFormInput>;
  fdType: FdType;
  onFdTypeChange: (nextType: FdType) => void;
}

/** Renders Basic FD Details: name, optional FD number, FD type toggle, holder, and linked member(s). */
export function FdBasicFields({
  register,
  control,
  uid,
  holder,
  setValue,
  fdType,
  onFdTypeChange,
}: FdBasicFieldsProps) {
  const memberIds = useWatch({ control, name: "memberIds" }) ?? [];
  const memberNames = useWatch({ control, name: "memberNames" }) ?? [];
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
          <div className="bg-muted/60 grid h-11 grid-cols-2 gap-1 rounded-2xl p-1">
            {FD_TYPE_OPTIONS.map((option) => {
              const active = fdType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFdTypeChange(option.value)}
                  className={cn(
                    "focus-visible:outline-primary rounded-xl text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2",
                    active
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </Field>

        <Field id="fd-holder" label="FD holder" required>
          <Controller
            control={control}
            name="holder"
            render={({ field }) => (
              <FormSelect
                id="fd-holder"
                value={field.value ?? ""}
                onValueChange={(next) => {
                  field.onChange(next);
                  if (next === "self" && memberIds.length > 1) {
                    setValue("memberIds", memberIds.slice(0, 1), {
                      shouldDirty: true,
                    });
                    setValue("memberNames", memberNames.slice(0, 1), {
                      shouldDirty: true,
                    });
                  }
                }}
                options={FD_HOLDER_OPTIONS}
              />
            )}
          />
        </Field>
      </div>

      <Field
        id="fd-members"
        label={
          holder === "joint" ? "Joint members (optional)" : "Member (optional)"
        }
      >
        {holder === "joint" ? (
          <MemberMultiSelect
            id="fd-members"
            uid={uid}
            memberIds={memberIds}
            fallbackNames={memberNames}
            onChange={({ memberIds: nextIds, memberNames: nextNames }) => {
              setValue("memberIds", nextIds, { shouldDirty: true });
              setValue("memberNames", nextNames, { shouldDirty: true });
            }}
            placeholder="Select joint members"
          />
        ) : (
          <MemberSelect
            id="fd-members"
            uid={uid}
            memberId={memberIds[0] ?? null}
            fallbackName={memberNames[0] ?? ""}
            onChange={({ memberId, memberName }) => {
              setValue("memberIds", memberId ? [memberId] : [], {
                shouldDirty: true,
              });
              setValue("memberNames", memberId ? [memberName] : [], {
                shouldDirty: true,
              });
            }}
            placeholder="Select member"
          />
        )}
      </Field>
    </section>
  );
}

interface FdInvestmentFieldsProps {
  register: UseFormRegister<FdFormInput>;
  control: Control<FdFormInput>;
  uid: string;
  setValue: UseFormSetValue<FdFormInput>;
  fdType: FdType;
}

/** Renders Investment Details with conditional compounding or payout frequency. */
export function FdInvestmentFields({
  register,
  control,
  uid,
  setValue,
  fdType,
}: FdInvestmentFieldsProps) {
  const bankId = useWatch({ control, name: "bankId" }) ?? null;
  const bankName = useWatch({ control, name: "bank" }) ?? "";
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
          <Controller
            control={control}
            name="investmentDate"
            render={({ field }) => (
              <FormDatePicker
                id="fd-investment-date"
                value={field.value ?? ""}
                onValueChange={field.onChange}
              />
            )}
          />
        </Field>

        <div className="grid grid-cols-[1fr_7.5rem] gap-2">
          <Field id="fd-tenure" label="Period" required>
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
            <Controller
              control={control}
              name="tenureUnit"
              render={({ field }) => (
                <FormSelect
                  id="fd-tenure-unit"
                  value={field.value ?? ""}
                  onValueChange={field.onChange}
                  options={TENURE_UNIT_OPTIONS}
                />
              )}
            />
          </Field>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fdType === "cumulative" ? (
          <Field id="fd-compounding" label="Interest" required>
            <Controller
              control={control}
              name="compoundingFrequency"
              render={({ field }) => (
                <FormSelect
                  id="fd-compounding"
                  value={field.value ?? ""}
                  onValueChange={field.onChange}
                  options={COMPOUNDING_OPTIONS}
                />
              )}
            />
          </Field>
        ) : (
          <Field id="fd-payout" label="Interest payout frequency" required>
            <Controller
              control={control}
              name="interestPayoutFrequency"
              render={({ field }) => (
                <FormSelect
                  id="fd-payout"
                  value={field.value ?? ""}
                  onValueChange={field.onChange}
                  options={PAYOUT_OPTIONS}
                />
              )}
            />
          </Field>
        )}

        <Field id="fd-bank" label="Interest in bank">
          <BankSelect
            id="fd-bank"
            uid={uid}
            bankId={bankId}
            fallbackName={bankName}
            onChange={({ bankId: nextId, bankName: nextName }) => {
              setValue("bankId", nextId, { shouldDirty: true });
              setValue("bank", nextName, { shouldDirty: true });
            }}
            placeholder="Select bank"
          />
        </Field>
      </div>
    </section>
  );
}

interface FdMaturityFieldsProps {
  control: Control<FdFormInput>;
  autoRenewal: boolean;
  onAutoRenewalChange: (enabled: boolean) => void;
  onMaturityManualChange: () => void;
}

/** Renders Maturity Details with auto-renewal switch and conditional instructions. */
export function FdMaturityFields({
  control,
  autoRenewal,
  onAutoRenewalChange,
  onMaturityManualChange,
}: FdMaturityFieldsProps) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Maturity details" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="fd-maturity-date" label="Maturity date" required>
          <Controller
            control={control}
            name="maturityDate"
            render={({ field }) => (
              <FormDatePicker
                id="fd-maturity-date"
                value={field.value ?? ""}
                onValueChange={(next) => {
                  onMaturityManualChange();
                  field.onChange(next);
                }}
              />
            )}
          />
        </Field>

        <Field label="Auto renewal" required>
          <button
            type="button"
            role="switch"
            aria-checked={autoRenewal}
            onClick={() => onAutoRenewalChange(!autoRenewal)}
            className="bg-muted/60 text-foreground focus-visible:outline-primary flex h-11 w-full items-center justify-between rounded-2xl px-3.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span>{autoRenewal ? "On" : "Off"}</span>
            <span
              className={cn(
                "flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-150",
                autoRenewal
                  ? "bg-primary justify-end"
                  : "justify-start bg-neutral-400/40",
              )}
            >
              <span className="bg-card size-5 rounded-full shadow-xs" />
            </span>
          </button>
        </Field>
      </div>

      {autoRenewal ? (
        <Field
          id="fd-renewal-instruction"
          label="Renewal instructions"
          required
        >
          <Controller
            control={control}
            name="renewalInstruction"
            render={({ field }) => (
              <FormSelect
                id="fd-renewal-instruction"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                options={AUTO_RENEWAL_INSTRUCTION_OPTIONS}
              />
            )}
          />
        </Field>
      ) : null}
    </section>
  );
}
