export const instant = false

/** Private SIPs route rendering the SIP overview layout. */
export default function Page() {
  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-6 md:px-6 lg:px-8 lg:pb-8">
      <p className="subtext">Monitor recurring mutual fund investments and upcoming dates</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="aspect-video rounded-3xl bg-card" />
        <div className="aspect-video rounded-3xl bg-card" />
        <div className="aspect-video rounded-3xl bg-card" />
      </div>
      <div className="min-h-64 flex-1 rounded-3xl bg-card" />
    </div>
  )
}
