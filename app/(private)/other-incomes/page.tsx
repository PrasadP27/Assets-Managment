import { OtherIncomesView } from "@/features/other-incomes/components/other-incomes-view"

export const instant = false

/** Private Other Incomes route rendering property/asset income cards and payout logs. */
export default function Page() {
  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-6 md:px-6 lg:px-8 lg:pb-8">
      <p className="subtext">
        Track rental properties, joint ownership shares, and payout logs
      </p>
      <OtherIncomesView />
    </div>
  )
}
