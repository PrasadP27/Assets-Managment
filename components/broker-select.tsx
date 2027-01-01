"use client"

import { useState } from "react"
import { ChevronDownIcon, PlusIcon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { BrokerFormDialog } from "@/features/directory/components/broker-form-dialog"
import { useBrokers } from "@/features/directory/hooks"
import type { Broker } from "@/features/directory/types"
import {
  formatDematLabel,
  resolveBrokerName,
  resolveDematLabel,
} from "@/features/directory/utils"
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store"
import { cn } from "@/lib/utils"

const TRIGGER_CLASS =
  "flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-2xl bg-muted/60 px-3.5 text-left text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"

const CONTENT_CLASS =
  "no-scrollbar w-(--radix-dropdown-menu-trigger-width) min-w-52 rounded-2xl border-0 bg-popover p-1.5 shadow-[var(--shadow-popover)] ring-0 dark:bg-neutral-800"

export interface BrokerDematSelection {
  brokerId: string | null
  brokerName: string
  dematId: string | null
  dematAccount: string
}

interface BrokerDematSelectProps extends BrokerDematSelection {
  uid: string
  onChange: (next: BrokerDematSelection) => void
}

/** Cascading Broker -> Demat dropdown pair with inline create/add-demat support. */
export function BrokerDematSelect({
  uid,
  brokerId,
  brokerName,
  dematId,
  dematAccount,
  onChange,
}: BrokerDematSelectProps) {
  const { brokers, refresh } = useBrokers(uid)
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const [dialogMode, setDialogMode] = useState<"create" | "add_demat" | null>(
    null
  )

  const selectedBroker =
    (brokerId ? brokers.find((item) => item.id === brokerId) : undefined) ??
    null
  const demats = selectedBroker?.dematAccounts ?? []
  const brokerLabel = resolveBrokerName(brokers, brokerId, brokerName)
  const dematLabel = resolveDematLabel(brokers, brokerId, dematId, dematAccount)

  const handleBrokerChange = (value: string) => {
    if (!value) {
      onChange({
        brokerId: null,
        brokerName: "",
        dematId: null,
        dematAccount: "",
      })
      return
    }
    const found = brokers.find((item) => item.id === value)
    if (!found) return
    const onlyDemat =
      found.dematAccounts.length === 1 ? found.dematAccounts[0] : null
    onChange({
      brokerId: found.id,
      brokerName: found.brokerName,
      dematId: onlyDemat?.id ?? null,
      dematAccount: onlyDemat ? formatDematLabel(onlyDemat) : "",
    })
  }

  const handleDematChange = (value: string) => {
    if (!selectedBroker) return
    if (!value) {
      onChange({
        brokerId: selectedBroker.id,
        brokerName: selectedBroker.brokerName,
        dematId: null,
        dematAccount: "",
      })
      return
    }
    const found = selectedBroker.dematAccounts.find((item) => item.id === value)
    if (found) {
      onChange({
        brokerId: selectedBroker.id,
        brokerName: selectedBroker.brokerName,
        dematId: found.id,
        dematAccount: formatDematLabel(found),
      })
    }
  }

  const handleDialogSaved = (saved: Broker) => {
    const prevIds = new Set(
      selectedBroker?.dematAccounts.map((item) => item.id) ?? []
    )
    refresh()
    if (dialogMode === "add_demat") {
      const added =
        saved.dematAccounts.find((item) => !prevIds.has(item.id)) ??
        saved.dematAccounts.find((item) => item.id === dematId) ??
        null
      onChange({
        brokerId: saved.id,
        brokerName: saved.brokerName,
        dematId: added?.id ?? null,
        dematAccount: added ? formatDematLabel(added) : "",
      })
      return
    }
    const onlyDemat =
      saved.dematAccounts.length === 1 ? saved.dematAccounts[0] : null
    onChange({
      brokerId: saved.id,
      brokerName: saved.brokerName,
      dematId: onlyDemat?.id ?? null,
      dematAccount: onlyDemat ? formatDematLabel(onlyDemat) : "",
    })
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="share-broker"
            className="text-xs font-medium text-muted-foreground"
          >
            Broker name
          </label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                id="share-broker"
                type="button"
                className={cn(
                  TRIGGER_CLASS,
                  brokerLabel ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <span className="translate-y-[0.04em] truncate leading-none">
                  {brokerLabel || "Select broker"}
                </span>
                <ChevronDownIcon
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              data-lenis-prevent
              className={CONTENT_CLASS}
            >
              <DropdownMenuRadioGroup
                value={selectedBroker?.id ?? ""}
                onValueChange={handleBrokerChange}
              >
                <DropdownMenuRadioItem
                  value=""
                  className="rounded-xl py-2 pr-8 pl-3 text-sm text-muted-foreground"
                >
                  None
                </DropdownMenuRadioItem>
                {brokers.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-muted-foreground">
                    No saved brokers yet
                  </div>
                ) : (
                  brokers.map((broker) => (
                    <DropdownMenuRadioItem
                      key={broker.id}
                      value={broker.id}
                      className="rounded-xl py-2 pr-8 pl-3 text-sm"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">
                          {broker.brokerName}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {broker.dematAccounts.length}{" "}
                          {broker.dematAccounts.length === 1
                            ? "demat"
                            : "demats"}
                        </span>
                      </span>
                    </DropdownMenuRadioItem>
                  ))
                )}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => setDialogMode("create")}
                className="rounded-xl py-2 text-sm font-medium text-foreground"
              >
                <PlusIcon strokeWidth={2} />
                Add broker
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="share-demat"
            className="text-xs font-medium text-muted-foreground"
          >
            Demat account
          </label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                id="share-demat"
                type="button"
                disabled={!selectedBroker}
                className={cn(
                  TRIGGER_CLASS,
                  dematLabel ? "text-foreground" : "text-muted-foreground"
                )}
              >
                <span className="translate-y-[0.04em] truncate leading-none">
                  {selectedBroker
                    ? dematLabel || "Select demat account"
                    : brokerLabel
                      ? dematLabel || "Select saved broker"
                      : "Select broker first"}
                </span>
                <ChevronDownIcon
                  className="size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              data-lenis-prevent
              className={CONTENT_CLASS}
            >
              <DropdownMenuRadioGroup
                value={
                  dematId && demats.some((item) => item.id === dematId)
                    ? dematId
                    : ""
                }
                onValueChange={handleDematChange}
              >
                <DropdownMenuRadioItem
                  value=""
                  className="rounded-xl py-2 pr-8 pl-3 text-sm text-muted-foreground"
                >
                  None
                </DropdownMenuRadioItem>
                {demats.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-muted-foreground">
                    No demat accounts yet
                  </div>
                ) : (
                  demats.map((demat) => (
                    <DropdownMenuRadioItem
                      key={demat.id}
                      value={demat.id}
                      className="rounded-xl py-2 pr-8 pl-3 text-sm"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">
                          {demat.label || "Demat account"}
                        </span>
                        {demat.accountNumber ? (
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {maskAmount(demat.accountNumber, showAmounts)}
                          </span>
                        ) : null}
                      </span>
                    </DropdownMenuRadioItem>
                  ))
                )}
              </DropdownMenuRadioGroup>
              {selectedBroker ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => setDialogMode("add_demat")}
                    className="rounded-xl py-2 text-sm font-medium text-foreground"
                  >
                    <PlusIcon strokeWidth={2} />
                    Add demat
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <BrokerFormDialog
        open={dialogMode !== null}
        onOpenChange={(open) => {
          if (!open) setDialogMode(null)
        }}
        uid={uid}
        broker={dialogMode === "add_demat" ? selectedBroker : null}
        autoAppendDemat={dialogMode === "add_demat"}
        onSaved={handleDialogSaved}
      />
    </>
  )
}
