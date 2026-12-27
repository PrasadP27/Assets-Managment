import { FdsTable } from "@/features/fds/components/fds-table"

export const instant = false

/** Private Fixed Deposits route rendering the FD table and filters. */
export default function Page() {
  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-6 md:px-6 lg:px-8 lg:pb-8">
      <p className="subtext">Track bank deposits, interest rates, and maturity dates</p>
      <FdsTable />
    </div>
  )
}
