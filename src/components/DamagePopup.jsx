// Renders a stack of ephemeral damage popups that float up and fade.
// `hits` is an array of {id, amount, crit}; parent is responsible for pruning old ones.
export default function DamagePopup({ hits }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-start justify-center overflow-visible">
      {hits.map((hit) => (
        <span
          key={hit.id}
          className={`absolute top-1/2 font-hud font-bold text-lg ${hit.crit ? 'text-gold' : 'text-boss'}`}
          style={{ animation: 'float-up 1.1s ease-out forwards', textShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
        >
          {hit.crit ? `CRIT -${hit.amount}` : `-${hit.amount}`}
        </span>
      ))}
    </div>
  )
}
