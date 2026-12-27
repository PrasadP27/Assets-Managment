import { IncomeFormPage } from "@/features/other-incomes/components/income-form-page"

export const instant = false

/** Dedicated page for creating a new other-income asset. */
export default function Page() {
  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-6 md:px-6 lg:px-8 lg:pb-8">
      <p className="subtext">
        Add property, shop, land, or lent asset details, agreements, and ownership
      </p>
      <IncomeFormPage />
    </div>
  )
}
