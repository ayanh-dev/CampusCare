export function AmbientCanvas() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-pearl">
      <div className="orb absolute -top-[18%] -left-[10%] size-[62vmax] rounded-full bg-orb-sky opacity-90 blur-[110px]" />
      <div
        className="orb absolute top-[22%] -right-[14%] size-[52vmax] rounded-full bg-orb-mint opacity-90 blur-[120px]"
        style={{ animationDelay: '-8s' }}
      />
      <div
        className="orb absolute -bottom-[22%] left-[18%] size-[50vmax] rounded-full bg-orb-sand opacity-90 blur-[120px]"
        style={{ animationDelay: '-14s' }}
      />
    </div>
  )
}
