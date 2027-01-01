import { IncomeDetailView } from "@/features/other-incomes/components/income-detail-view"

export const instant = false

/** Dedicated details route for a single other-income asset. */
export default async function Page({
  params,
}: {
  params: Promise<{ assetId: string }>
}) {
  const { assetId } = await params
  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-6 md:px-6 lg:px-8 lg:pb-8">
      <IncomeDetailView assetId={assetId} />
    </div>
  )
}
