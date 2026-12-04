// Logo du Centre TEORA (dessin au trait doré)
export function Logo({ className = 'h-16 w-auto', color = '#c9a45c' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 200 140" className={className} fill="none" stroke={color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" role="img" aria-label="Centre TEORA">
      <path d="M8 72C34-16 166-16 192 72C162 146 38 146 8 72Z" />
      <path d="M100 6Q66 26 70 92M100 6Q134 26 130 92" />
      <path d="M100 6C84 44 85 84 94 112M100 6C116 44 115 84 106 112" />
      <path d="M8 72Q72 70 100 129M192 72Q128 70 100 129" />
      <path d="M100 129C90 111 91 97 100 85C109 97 110 111 100 129Z" />
      <path d="M100 129C86 115 72 109 56 110C66 123 84 129 100 129ZM100 129C114 115 128 109 144 110C134 123 116 129 100 129Z" />
    </svg>
  )
}
