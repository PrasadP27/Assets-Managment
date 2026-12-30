"use client";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MemberFormDialog } from "@/features/directory/components/member-form-dialog";
import { useMembers } from "@/features/directory/hooks";
import { MEMBER_RELATION_LABELS } from "@/features/directory/schemas";
import type { Member } from "@/features/directory/types";
import {
  resolveMemberName,
  resolveMemberNames,
} from "@/features/directory/utils";
import { cn } from "@/lib/utils";
import { ChevronDownIcon, PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";

interface MemberSelectProps {
  id?: string;
  uid: string;
  memberId?: string | null;
  fallbackName?: string;
  onChange: (next: { memberId: string | null; memberName: string }) => void;
  placeholder?: string;
  allowClear?: boolean;
  compact?: boolean;
  className?: string;
}

/** Single-select member dropdown with inline quick-create dialog. */
export function MemberSelect({
  id,
  uid,
  memberId = null,
  fallbackName = "",
  onChange,
  placeholder = "Select member",
  allowClear = true,
  compact = false,
  className,
}: MemberSelectProps) {
  const { members, refresh } = useMembers(uid);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const displayLabel = resolveMemberName(members, memberId, fallbackName);
  const selectedValue =
    memberId && members.some((m) => m.id === memberId) ? memberId : "";

  const handleSelect = (value: string) => {
    if (!value) {
      onChange({ memberId: null, memberName: "" });
      return;
    }
    const found = members.find((m) => m.id === value);
    if (found) onChange({ memberId: found.id, memberName: found.name });
  };

  const handleCreated = (created: Member) => {
    refresh();
    onChange({ memberId: created.id, memberName: created.name });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            id={id}
            type="button"
            aria-label={compact ? placeholder : undefined}
            className={cn(
              compact
                ? "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-primary flex size-11 shrink-0 items-center justify-center rounded-2xl transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2"
                : "bg-muted/60 hover:bg-muted focus-visible:outline-primary flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-2xl px-3.5 text-left text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2",
              !compact &&
                (displayLabel ? "text-foreground" : "text-muted-foreground"),
              className,
            )}
          >
            {compact ? (
              <ChevronDownIcon className="size-4" strokeWidth={1.75} />
            ) : (
              <>
                <span className="translate-y-[0.04em] truncate leading-none">
                  {displayLabel || placeholder}
                </span>
                <ChevronDownIcon
                  className="text-muted-foreground size-4 shrink-0"
                  strokeWidth={1.75}
                />
              </>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={compact ? "end" : "start"}
          data-lenis-prevent
          className={cn(
            "bg-popover min-w-52 rounded-2xl border-0 p-1.5 shadow-[var(--shadow-popover)] ring-0",
            !compact && "w-(--radix-dropdown-menu-trigger-width)",
          )}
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
            {members.length === 0 ? (
              <div className="text-muted-foreground px-3 py-2 text-xs">
                No saved members yet
              </div>
            ) : (
              members.map((member) => (
                <DropdownMenuRadioItem
                  key={member.id}
                  value={member.id}
                  className="rounded-xl py-2 pr-8 pl-3 text-sm"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{member.name}</span>
                    <span className="text-muted-foreground text-xs">
                      {MEMBER_RELATION_LABELS[member.relation]}
                    </span>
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
            Add member
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <MemberFormDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        uid={uid}
        onSaved={handleCreated}
      />
    </>
  );
}

interface MemberMultiSelectProps {
  id?: string;
  uid: string;
  memberIds: string[];
  fallbackNames?: string[];
  onChange: (next: { memberIds: string[]; memberNames: string[] }) => void;
  placeholder?: string;
  className?: string;
}

/** Multi-select member dropdown with removable chips and inline quick-create dialog. */
export function MemberMultiSelect({
  id,
  uid,
  memberIds,
  fallbackNames = [],
  onChange,
  placeholder = "Select members",
  className,
}: MemberMultiSelectProps) {
  const { members, refresh } = useMembers(uid);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const resolvedNames = resolveMemberNames(members, memberIds, fallbackNames);

  const toggleMember = (member: Member) => {
    const exists = memberIds.includes(member.id);
    const nextIds = exists
      ? memberIds.filter((item) => item !== member.id)
      : [...memberIds, member.id];
    const nextNames = nextIds.map((itemId, idx) => {
      const live = members.find((m) => m.id === itemId);
      if (live) return live.name;
      const prevIdx = memberIds.indexOf(itemId);
      return prevIdx >= 0
        ? (fallbackNames[prevIdx] ?? "")
        : (fallbackNames[idx] ?? "");
    });
    onChange({ memberIds: nextIds, memberNames: nextNames });
  };

  const removeAt = (removeIdx: number) => {
    const nextIds = memberIds.filter((_, idx) => idx !== removeIdx);
    const nextNames = fallbackNames.filter((_, idx) => idx !== removeIdx);
    onChange({ memberIds: nextIds, memberNames: nextNames });
  };

  const handleCreated = (created: Member) => {
    refresh();
    onChange({
      memberIds: [...memberIds, created.id],
      memberNames: [...resolvedNames, created.name],
    });
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            id={id}
            type="button"
            className={cn(
              "bg-muted/60 hover:bg-muted focus-visible:outline-primary flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-2xl px-3.5 text-left text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2",
              resolvedNames.length > 0
                ? "text-foreground"
                : "text-muted-foreground",
            )}
          >
            <span className="translate-y-[0.04em] truncate leading-none">
              {resolvedNames.length > 0
                ? `${resolvedNames.length} selected`
                : placeholder}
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
          {members.length === 0 ? (
            <div className="text-muted-foreground px-3 py-2 text-xs">
              No saved members yet
            </div>
          ) : (
            members.map((member) => (
              <DropdownMenuCheckboxItem
                key={member.id}
                checked={memberIds.includes(member.id)}
                onCheckedChange={() => toggleMember(member)}
                onSelect={(event) => event.preventDefault()}
                className="rounded-xl py-2 pr-8 pl-3 text-sm"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">{member.name}</span>
                  <span className="text-muted-foreground text-xs">
                    {MEMBER_RELATION_LABELS[member.relation]}
                  </span>
                </span>
              </DropdownMenuCheckboxItem>
            ))
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => setIsCreateOpen(true)}
            className="text-foreground rounded-xl py-2 text-sm font-medium"
          >
            <PlusIcon strokeWidth={2} />
            Add member
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {resolvedNames.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {resolvedNames.map((name, idx) => (
            <span
              key={`${memberIds[idx] ?? name}-${idx}`}
              className="bg-muted text-foreground inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium"
            >
              <span>{name}</span>
              <button
                type="button"
                aria-label={`Remove ${name}`}
                onClick={() => removeAt(idx)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <XIcon className="size-3" strokeWidth={2} />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <MemberFormDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        uid={uid}
        onSaved={handleCreated}
      />
    </div>
  );
}
