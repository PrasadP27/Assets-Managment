"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BankFormDialog } from "@/features/directory/components/bank-form-dialog";
import { useBanks } from "@/features/directory/hooks";
import type { BankAccount } from "@/features/directory/types";
import { formatBankLabel, resolveBankName } from "@/features/directory/utils";
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store";
import { cn } from "@/lib/utils";
import { ChevronDownIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

interface BankSelectProps {
  id?: string;
  uid: string;
  bankId?: string | null;
  fallbackName?: string;
  onChange: (next: { bankId: string | null; bankName: string }) => void;
  placeholder?: string;
  allowClear?: boolean;
  className?: string;
}

/** Reusable bank dropdown backed by saved banks with inline quick-create dialog. */
export function BankSelect({
  id,
  uid,
  bankId = null,
  fallbackName = "",
  onChange,
  placeholder = "Select bank",
  allowClear = true,
  className,
}: BankSelectProps) {
  const { banks, refresh } = useBanks(uid);
  const showAmounts = usePrivacyStore((state) => state.showAmounts);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const displayLabel = resolveBankName(banks, bankId, fallbackName);
  const selectedValue =
    bankId && banks.some((b) => b.id === bankId) ? bankId : "";

  const handleSelect = (value: string) => {
    if (!value) {
      onChange({ bankId: null, bankName: "" });
      return;
    }
    const found = banks.find((b) => b.id === value);
    if (found) onChange({ bankId: found.id, bankName: formatBankLabel(found) });
  };

  const handleCreated = (created: BankAccount) => {
    refresh();
    onChange({ bankId: created.id, bankName: formatBankLabel(created) });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            id={id}
            type="button"
            className={cn(
              "bg-muted/60 hover:bg-muted focus-visible:outline-primary flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-2xl px-3.5 text-left text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2",
              displayLabel ? "text-foreground" : "text-muted-foreground",
              className,
            )}
          >
            <span className="translate-y-[0.04em] truncate leading-none">
              {displayLabel || placeholder}
            </span>
            <ChevronDownIcon
              className="text-muted-foreground size-4 shrink-0"
              strokeWidth={1.75}
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          data-lenis-prevent
          className="bg-popover w-(--radix-dropdown-menu-trigger-width) min-w-52 rounded-2xl border-0 p-1.5 shadow-[var(--shadow-popover)] ring-0"
        >
          <DropdownMenuRadioGroup
            value={selectedValue}
            onValueChange={handleSelect}
          >
            {allowClear ? (
              <DropdownMenuRadioItem
                value=""
                className="text-muted-foreground rounded-xl py-2 pr-8 pl-3 text-sm"
              >
                None
              </DropdownMenuRadioItem>
            ) : null}
            {banks.length === 0 ? (
              <div className="text-muted-foreground px-3 py-2 text-xs">
                No saved banks yet
              </div>
            ) : (
              banks.map((bank) => (
                <DropdownMenuRadioItem
                  key={bank.id}
                  value={bank.id}
                  className="rounded-xl py-2 pr-8 pl-3 text-sm"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">
                      {formatBankLabel(bank)}
                    </span>
                    {bank.accountNumber ? (
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {maskAmount(bank.accountNumber, showAmounts)}
                      </span>
                    ) : null}
                  </span>
                </DropdownMenuRadioItem>
              ))
            )}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => setIsCreateOpen(true)}
            className="text-foreground rounded-xl py-2 text-sm font-medium"
          >
            <PlusIcon strokeWidth={2} />
            Add bank
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <BankFormDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        uid={uid}
        onSaved={handleCreated}
      />
    </>
  );
}
