import { SharesTable } from "@/features/shares/components/shares-table"

export const instant = false

/** Private Shares route rendering the equity holdings table and filters. */
export default function Page() {
  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-6 md:px-6 lg:px-8 lg:pb-8">
      <p className="subtext">Track equity holdings, average buy price, and returns</p>
      <SharesTable />
    </div>
  )
}
