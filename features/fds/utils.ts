import type { DefaultValues } from "react-hook-form";
import { FD_HOLDER_LABELS, type FdFormInput } from "./schemas";
import type { FdStatus, FixedDeposit, TenureUnit } from "./types";

const MATURING_WINDOW_DAYS = 60;
const MS_PER_DAY = 86_400_000;

/** Formats a UTC date as `YYYY-MM-DD`. */
function toIsoDateUtc(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Parses a `YYYY-MM-DD` string into a UTC epoch timestamp, or `null` if invalid. */
function parseIsoDateUtc(isoDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month, day);
  const date = new Date(timestamp);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return timestamp;
}

/** Returns today's local calendar date as `YYYY-MM-DD`. */
export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Adds tenure to an ISO investment date with month-end clamping. */
export function calculateMaturityDate(
  investmentDate: string,
  tenure: number,
  tenureUnit: TenureUnit,
): string {
  const startMs = parseIsoDateUtc(investmentDate);
  if (startMs === null || !Number.isInteger(tenure) || tenure < 1) {
    return "";
  }

  const start = new Date(startMs);
  if (tenureUnit === "days") {
    return toIsoDateUtc(new Date(startMs + tenure * MS_PER_DAY));
  }

  const totalMonths =
    start.getUTCFullYear() * 12 +
    start.getUTCMonth() +
    (tenureUnit === "years" ? tenure * 12 : tenure);
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;
  const maxDay = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0),
  ).getUTCDate();
  const targetDay = Math.min(start.getUTCDate(), maxDay);

  return toIsoDateUtc(new Date(Date.UTC(targetYear, targetMonth, targetDay)));
}

/** Formats an FD period such as `1 year` or `6 months`. */
export function formatFdPeriod(
  fd: Pick<FixedDeposit, "tenure" | "tenureUnit">,
): string {
  const unit = fd.tenure === 1 ? fd.tenureUnit.slice(0, -1) : fd.tenureUnit;
  return `${fd.tenure} ${unit}`;
}

/** Derives FD status from its maturity date relative to today. */
export function getFdStatus(
  maturityDate: string,
  todayIso: string = getTodayIsoDate(),
): FdStatus {
  const maturityMs = parseIsoDateUtc(maturityDate);
  const todayMs = parseIsoDateUtc(todayIso);
  if (maturityMs === null || todayMs === null) return "active";

  if (maturityMs < todayMs) return "matured";
  if (maturityMs - todayMs <= MATURING_WINDOW_DAYS * MS_PER_DAY) {
    return "maturing";
  }
  return "active";
}

/** Builds default form values for creating or editing a Fixed Deposit. */
export function toFdFormValues(
  fd?: FixedDeposit | null,
): DefaultValues<FdFormInput> {
  if (fd) {
    return {
      name: fd.name,
      bankId: fd.bankId ?? null,
      bank: fd.bank ?? "",
      fdNumber: fd.fdNumber,
      fdType: fd.fdType,
      holder: fd.holder,
      memberIds: fd.memberIds ?? [],
      memberNames: fd.memberNames ?? [],
      principal: fd.principal,
      investmentDate: fd.investmentDate,
      interestRate: fd.interestRate,
      tenure: fd.tenure,
      tenureUnit: fd.tenureUnit,
      compoundingFrequency: fd.compoundingFrequency,
      interestPayoutFrequency: fd.interestPayoutFrequency,
      maturityDate: fd.maturityDate,
      autoRenewal: fd.autoRenewal,
      renewalInstruction: fd.renewalInstruction,
    };
  }

  const investmentDate = getTodayIsoDate();
  return {
    name: "",
    bankId: null,
    bank: "",
    fdNumber: "",
    fdType: "cumulative",
    holder: "self",
    memberIds: [],
    memberNames: [],
    principal: undefined,
    investmentDate,
    interestRate: undefined,
    tenure: 1,
    tenureUnit: "years",
    compoundingFrequency: "quarterly",
    interestPayoutFrequency: null,
    maturityDate: calculateMaturityDate(investmentDate, 1, "years"),
    autoRenewal: false,
    renewalInstruction: "do_not_renew",
  };
}

/** Normalizes conditional fields before writing an FD record to Firestore. */
export function buildFdPayload(input: FdFormInput) {
  const isCumulative = input.fdType === "cumulative";
  return {
    name: input.name.trim(),
    bankId: input.bankId ?? null,
    bank: input.bank.trim(),
    fdNumber: input.fdNumber.trim(),
    fdType: input.fdType,
    holder: input.holder,
    memberIds: input.memberIds ?? [],
    memberNames: input.memberNames ?? [],
    principal: input.principal,
    investmentDate: input.investmentDate,
    interestRate: input.interestRate,
    tenure: input.tenure,
    tenureUnit: input.tenureUnit,
    compoundingFrequency: isCumulative ? input.compoundingFrequency : null,
    interestPayoutFrequency: isCumulative
      ? null
      : input.interestPayoutFrequency,
    maturityDate: input.maturityDate,
    autoRenewal: input.autoRenewal,
    renewalInstruction: input.autoRenewal
      ? input.renewalInstruction
      : ("do_not_renew" as const),
  };
}

/** Applies search, derived-status filter, and sort order to an FD list. */
export function filterAndSortFds(
  rows: FixedDeposit[],
  search: string,
  statuses: FdStatus[],
  sort: string,
): FixedDeposit[] {
  const query = search.trim().toLowerCase();
  const filtered = rows.filter((fd) => {
    const status = getFdStatus(fd.maturityDate);
    const matchesStatus = statuses.length === 0 || statuses.includes(status);
    const holderLabel = FD_HOLDER_LABELS[fd.holder].toLowerCase();
    const matchesQuery =
      !query ||
      fd.name.toLowerCase().includes(query) ||
      (fd.bank ?? "").toLowerCase().includes(query) ||
      (fd.memberNames ?? []).some((n) => n.toLowerCase().includes(query)) ||
      fd.fdNumber.toLowerCase().includes(query) ||
      holderLabel.includes(query);
    return matchesStatus && matchesQuery;
  });

  if (sort === "principal_desc") {
    return [...filtered].sort((a, b) => b.principal - a.principal);
  }
  if (sort === "rate_desc") {
    return [...filtered].sort((a, b) => b.interestRate - a.interestRate);
  }
  if (sort === "maturity_asc") {
    return [...filtered].sort((a, b) =>
      a.maturityDate.localeCompare(b.maturityDate),
    );
  }
  return filtered;
}
