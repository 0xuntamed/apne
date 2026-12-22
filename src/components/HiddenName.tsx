/** A name you try to remember first: a blank line that shows it when tapped. */
export function HiddenName({
  name,
  shown,
  onToggle,
  big,
}: {
  name: string
  shown: boolean
  onToggle: () => void
  big?: boolean
}) {
  const size = big ? 'text-[3.75rem] leading-[1.05]' : 'text-[1.75rem] leading-tight'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? undefined : 'Show the name'}
      className={`block max-w-full break-words text-left font-medium ${size} ${
        shown ? 'fade border-b-[1.5px] border-transparent' : 'w-[5ch] border-b-[1.5px] border-soft'
      }`}
    >
      {shown ? name : <span aria-hidden="true">&nbsp;</span>}
    </button>
  )
}
