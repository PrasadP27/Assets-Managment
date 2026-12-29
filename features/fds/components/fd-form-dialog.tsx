"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormDialog, FormSectionDivider } from "@/components/form-dialog";
import { toastFirstError } from "@/features/auth/components/auth-form-parts";
import { fdSchema, type FdFormInput } from "../schemas";
import { createFd, updateFd } from "../service";
import type { FdType, FixedDeposit } from "../types";
import { calculateMaturityDate, toFdFormValues } from "../utils";
import {
  FdBasicFields,
  FdInvestmentFields,
  FdMaturityFields,
} from "./fd-form-fields";

interface FdFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  uid: string;
  fd: FixedDeposit | null;
  onSaved: () => void;
}

/** Borderless modal dialog reused for adding and editing Fixed Deposits. */
export function FdFormDialog({
  open,
  onOpenChange,
  uid,
  fd,
  onSaved,
}: FdFormDialogProps) {
  const isEditing = Boolean(fd);
  const isMaturityManualRef = useRef(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = useForm<FdFormInput>({
    resolver: zodResolver(fdSchema),
    defaultValues: toFdFormValues(fd),
  });

  const fdType = useWatch({ control, name: "fdType" }) ?? "cumulative";
  const holder = useWatch({ control, name: "holder" }) ?? "self";
  const autoRenewal = useWatch({ control, name: "autoRenewal" }) ?? false;
  const investmentDate = useWatch({ control, name: "investmentDate" });
  const tenure = useWatch({ control, name: "tenure" });
  const tenureUnit = useWatch({ control, name: "tenureUnit" });

  useEffect(() => {
    if (!open) return;
    isMaturityManualRef.current = Boolean(fd);
    reset(toFdFormValues(fd));
  }, [open, fd, reset]);

  useEffect(() => {
    if (!open || isMaturityManualRef.current) return;
    if (
      !investmentDate ||
      !tenureUnit ||
      !Number.isInteger(tenure) ||
      tenure < 1
    ) {
      return;
    }
    const nextMaturity = calculateMaturityDate(
      investmentDate,
      tenure,
      tenureUnit,
    );
    if (nextMaturity) {
      setValue("maturityDate", nextMaturity, { shouldDirty: false });
    }
  }, [open, investmentDate, tenure, tenureUnit, setValue]);

  const handleFdTypeChange = (nextType: FdType) => {
    setValue("fdType", nextType, { shouldDirty: true });
    if (nextType === "cumulative") {
      setValue("compoundingFrequency", "quarterly");
      setValue("interestPayoutFrequency", null);
    } else {
      setValue("compoundingFrequency", null);
      setValue("interestPayoutFrequency", "quarterly");
    }
  };

  const handleAutoRenewalChange = (enabled: boolean) => {
    setValue("autoRenewal", enabled, { shouldDirty: true });
    setValue(
      "renewalInstruction",
      enabled ? "renew_principal" : "do_not_renew",
      { shouldDirty: true },
    );
  };

  const onSubmit = async (values: FdFormInput) => {
    try {
      if (fd) {
        await updateFd(uid, fd.id, values);
        toast.success("FD updated");
      } else {
        await createFd(uid, values);
        toast.success("FD added");
      }
      onSaved();
      onOpenChange(false);
    } catch {
      toast.error(
        fd
          ? "Could not update FD. Please try again"
          : "Could not add FD. Please try again",
      );
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit FD" : "Add FD"}
      description={
        isEditing
          ? "Update details for this fixed deposit"
          : "Record your fixed deposit to track maturity and returns"
      }
      formId="fd-form"
      onSubmit={handleSubmit(onSubmit, toastFirstError)}
      submitLabel={isEditing ? "Save changes" : "Add FD"}
      isSubmitting={isSubmitting}
    >
      <FdBasicFields
        register={register}
        control={control}
        uid={uid}
        holder={holder}
        setValue={setValue}
        fdType={fdType}
        onFdTypeChange={handleFdTypeChange}
      />
      <FormSectionDivider />
      <FdInvestmentFields
        register={register}
        control={control}
        uid={uid}
        setValue={setValue}
        fdType={fdType}
      />
      <FormSectionDivider />
      <FdMaturityFields
        control={control}
        autoRenewal={autoRenewal}
        onAutoRenewalChange={handleAutoRenewalChange}
        onMaturityManualChange={() => {
          isMaturityManualRef.current = true;
        }}
      />
    </FormDialog>
  );
}
