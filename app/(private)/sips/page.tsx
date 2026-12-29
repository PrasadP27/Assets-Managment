import { SipsView } from "@/features/sips/components/sips-view"

export const instant = false

/** Private SIPs route rendering the RD and Mutual Fund cards overview. */
export default function Page() {
  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-6 md:px-6 lg:px-8 lg:pb-8">
      <SipsView />
    </div>
  )
}
