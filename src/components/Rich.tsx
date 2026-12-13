// Texte avec **gras**.
export function Rich({ text, inline }: { text: string; inline?: boolean }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/).map((part, i) => (part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part))
  return inline ? <>{parts}</> : <p>{parts}</p>
}
