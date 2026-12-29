import { ProfileView } from "@/features/directory/components/profile-view"

export const instant = false

/** Private profile route hosting account summary, saved Members, and Bank accounts. */
export default function Page() {
  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-6 md:px-6 lg:px-8 lg:pb-8">
      <ProfileView />
    </div>
  )
}
