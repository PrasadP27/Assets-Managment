"use client"

import { useState } from "react"
import { MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import { RefreshButton } from "@/components/refresh-button"
import { UserAvatar } from "@/components/private-header"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuthStore } from "@/features/auth/store"
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store"
import { cn } from "@/lib/utils"
import { useBanks, useBrokers, useMembers } from "../hooks"
import { MEMBER_RELATION_LABELS } from "../schemas"
import type { BankAccount, Broker, DirectoryTab, Member } from "../types"
import { BankFormDialog } from "./bank-form-dialog"
import { BrokerFormDialog } from "./broker-form-dialog"
import {
  DeleteDirectoryDialog,
  type DeleteDirectoryTarget,
} from "./delete-directory-dialog"
import { MemberFormDialog } from "./member-form-dialog"

/** Shared Edit/Delete menu rendered on directory cards. */
function DirectoryCardMenu({
  label,
  onEdit,
  onDelete,
}: {
  label: string
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${label}`}
          className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36 min-w-36 ring-0">
        <DropdownMenuItem onSelect={onEdit}>
          <PencilIcon strokeWidth={1.75} />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          <Trash2Icon strokeWidth={1.75} />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Profile page displaying account summary plus reusable Members and Banks directories. */
export function ProfileView() {
  const user = useAuthStore((state) => state.user)
  const uid = user?.uid ?? ""
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const membersQuery = useMembers(uid)
  const banksQuery = useBanks(uid)
  const brokersQuery = useBrokers(uid)

  const [tab, setTab] = useState<DirectoryTab>("members")
  const [isMemberOpen, setIsMemberOpen] = useState(false)
  const [editingMember, setEditingMember] = useState<Member | null>(null)
  const [isBankOpen, setIsBankOpen] = useState(false)
  const [editingBank, setEditingBank] = useState<BankAccount | null>(null)
  const [isBrokerOpen, setIsBrokerOpen] = useState(false)
  const [editingBroker, setEditingBroker] = useState<Broker | null>(null)
  const [deleteTarget, setDeleteTarget] =
    useState<DeleteDirectoryTarget | null>(null)

  const members = membersQuery.members
  const banks = banksQuery.banks
  const brokers = brokersQuery.brokers
  const isMembersTab = tab === "members"
  const isBanksTab = tab === "banks"
  const isBrokersTab = tab === "brokers"
  const isLoading = isMembersTab
    ? membersQuery.isLoading
    : isBanksTab
      ? banksQuery.isLoading
      : brokersQuery.isLoading
  const isRefreshing =
    (membersQuery.isFetching && !membersQuery.isLoading) ||
    (banksQuery.isFetching && !banksQuery.isLoading) ||
    (brokersQuery.isFetching && !brokersQuery.isLoading)

  const handleRefresh = () => {
    membersQuery.refresh()
    banksQuery.refresh()
    brokersQuery.refresh()
  }

  const handlePrimaryAdd = () => {
    if (isMembersTab) {
      setEditingMember(null)
      setIsMemberOpen(true)
    } else if (isBanksTab) {
      setEditingBank(null)
      setIsBankOpen(true)
    } else {
      setEditingBroker(null)
      setIsBrokerOpen(true)
    }
  }

  const tabs: { value: DirectoryTab; label: string; count: number }[] = [
    { value: "members", label: "Members", count: members.length },
    { value: "banks", label: "Banks", count: banks.length },
    { value: "brokers", label: "Brokers", count: brokers.length },
  ]

  return (
    <div className="flex flex-col gap-6">
      <section className="flex items-center gap-4 rounded-3xl bg-card p-5 md:p-6">
        <UserAvatar size={64} className="size-16 shrink-0" />
        <div className="min-w-0">
          <h2 className="header-text truncate text-xl">
            {user?.displayName || user?.email || "Account"}
          </h2>
          {user?.displayName && user?.email ? (
            <p className="truncate text-sm text-muted-foreground">
              {user.email}
            </p>
          ) : null}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Profile directories"
          className="inline-flex h-11 items-center gap-1 rounded-2xl bg-card p-1"
        >
          {tabs.map((item) => {
            const active = tab === item.value
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.value)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  active
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{item.label}</span>
                <span className="tabular-nums opacity-75">{item.count}</span>
              </button>
            )
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <RefreshButton
            onClick={handleRefresh}
            isRefreshing={isRefreshing}
            ariaLabel="Refresh directory"
          />
          <button
            type="button"
            onClick={handlePrimaryAdd}
            className="flex h-11 shrink-0 items-center gap-2 rounded-2xl bg-foreground px-4 font-display text-sm font-medium whitespace-nowrap text-background transition-[background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:opacity-90 active:scale-[0.97]"
          >
            <PlusIcon className="size-4 shrink-0" strokeWidth={2} />
            <span className="leading-none translate-y-[0.06em]">
              {isMembersTab
                ? "Add member"
                : isBanksTab
                  ? "Add bank"
                  : "Add broker"}
            </span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-36 rounded-3xl bg-card" />
          ))}
        </div>
      ) : null}

      {!isLoading && isMembersTab && members.length === 0 ? (
        <div className="rounded-3xl bg-card p-12 text-center">
          <p className="subtext">
            No members yet. Add family or joint members to link across assets
          </p>
        </div>
      ) : null}

      {!isLoading && isBanksTab && banks.length === 0 ? (
        <div className="rounded-3xl bg-card p-12 text-center">
          <p className="subtext">
            No bank accounts yet. Add one to reuse across FDs and RDs
          </p>
        </div>
      ) : null}

      {!isLoading && isBrokersTab && brokers.length === 0 ? (
        <div className="rounded-3xl bg-card p-12 text-center">
          <p className="subtext">
            No brokers yet. Add a broker and its demat accounts to reuse across Shares
          </p>
        </div>
      ) : null}

      {!isLoading && isMembersTab && members.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {members.map((member) => (
            <article
              key={member.id}
              className="flex flex-col gap-3 rounded-3xl bg-card p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="header-text truncate text-base">
                    {member.name}
                  </h3>
                  <div className="mt-1.5">
                    <StatusPill tone="neutral">
                      {MEMBER_RELATION_LABELS[member.relation]}
                    </StatusPill>
                  </div>
                </div>
                <DirectoryCardMenu
                  label={member.name}
                  onEdit={() => {
                    setEditingMember(member)
                    setIsMemberOpen(true)
                  }}
                  onDelete={() => setDeleteTarget({ kind: "member", item: member })}
                />
              </div>
              {member.pan || member.phone ? (
                <div className="grid grid-cols-2 gap-3 rounded-2xl bg-muted/50 px-3.5 py-2.5 text-xs tabular-nums">
                  <div>
                    <p className="text-muted-foreground">PAN</p>
                    <p className="font-medium text-foreground">
                      {member.pan || "—"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-muted-foreground">Phone</p>
                    <p className="font-medium text-foreground">
                      {member.phone || "—"}
                    </p>
                  </div>
                </div>
              ) : null}
              {member.notes ? (
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {member.notes}
                </p>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}

      {!isLoading && isBanksTab && banks.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {banks.map((bank) => (
            <article
              key={bank.id}
              className="flex flex-col gap-3 rounded-3xl bg-card p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="header-text truncate text-base">
                    {bank.bankName}
                  </h3>
                  {bank.label ? (
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {bank.label}
                    </p>
                  ) : null}
                </div>
                <DirectoryCardMenu
                  label={bank.bankName}
                  onEdit={() => {
                    setEditingBank(bank)
                    setIsBankOpen(true)
                  }}
                  onDelete={() => setDeleteTarget({ kind: "bank", item: bank })}
                />
              </div>
              <div className="rounded-2xl bg-muted/50 px-3.5 py-2.5 text-xs tabular-nums">
                <p className="text-muted-foreground">Account number</p>
                <p className="font-display text-sm font-medium text-foreground">
                  {bank.accountNumber
                    ? maskAmount(bank.accountNumber, showAmounts)
                    : "—"}
                </p>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {!isLoading && isBrokersTab && brokers.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {brokers.map((broker) => (
            <article
              key={broker.id}
              className="flex flex-col gap-3 rounded-3xl bg-card p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="header-text truncate text-base">
                    {broker.brokerName}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    {broker.dematAccounts.length}{" "}
                    {broker.dematAccounts.length === 1 ? "demat" : "demats"}
                  </p>
                </div>
                <DirectoryCardMenu
                  label={broker.brokerName}
                  onEdit={() => {
                    setEditingBroker(broker)
                    setIsBrokerOpen(true)
                  }}
                  onDelete={() =>
                    setDeleteTarget({ kind: "broker", item: broker })
                  }
                />
              </div>
              {broker.dematAccounts.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {broker.dematAccounts.map((demat) => (
                    <div
                      key={demat.id}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-muted/50 px-3.5 py-2.5 text-xs"
                    >
                      <span className="truncate font-medium text-foreground">
                        {demat.label || "Demat account"}
                      </span>
                      <span className="shrink-0 font-display font-medium text-muted-foreground tabular-nums">
                        {demat.accountNumber
                          ? maskAmount(demat.accountNumber, showAmounts)
                          : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground">
                  No demat accounts yet
                </p>
              )}
            </article>
          ))}
        </div>
      ) : null}

      <MemberFormDialog
        open={isMemberOpen}
        onOpenChange={(open) => {
          setIsMemberOpen(open)
          if (!open) setEditingMember(null)
        }}
        uid={uid}
        member={editingMember}
        onSaved={membersQuery.refresh}
      />

      <BankFormDialog
        open={isBankOpen}
        onOpenChange={(open) => {
          setIsBankOpen(open)
          if (!open) setEditingBank(null)
        }}
        uid={uid}
        bank={editingBank}
        onSaved={banksQuery.refresh}
      />

      <BrokerFormDialog
        open={isBrokerOpen}
        onOpenChange={(open) => {
          setIsBrokerOpen(open)
          if (!open) setEditingBroker(null)
        }}
        uid={uid}
        broker={editingBroker}
        onSaved={brokersQuery.refresh}
      />

      <DeleteDirectoryDialog
        target={deleteTarget}
        uid={uid}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        onDeleted={(kind) => {
          if (kind === "bank") banksQuery.refresh()
          else if (kind === "broker") brokersQuery.refresh()
          else membersQuery.refresh()
        }}
      />
    </div>
  )
}
