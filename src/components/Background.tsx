/** Sfondo: tinta del tema con tre macchie di colore sfocate che si muovono piano. Il vetro (carte, barre, fogli) le sfoca e le rifrange. */
export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg">
      <div className="absolute -left-24 -top-24 h-80 w-80 animate-float1 rounded-full blur-3xl" style={{ background: 'rgb(var(--blob-a))' }} />
      <div className="absolute -right-28 top-1/3 h-96 w-96 animate-float2 rounded-full blur-3xl" style={{ background: 'rgb(var(--blob-b))' }} />
      <div className="absolute left-1/3 top-1/4 h-64 w-64 animate-float2 rounded-full blur-3xl" style={{ background: 'rgb(var(--blob-a))' }} />
      <div className="absolute -bottom-28 left-1/4 h-80 w-80 animate-float3 rounded-full blur-3xl" style={{ background: 'rgb(var(--blob-c))' }} />
    </div>
  )
}
