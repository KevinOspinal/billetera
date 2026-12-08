// Cifra que entra rodando, dígito por dígito. Funciona sin JavaScript.
export function Rolling({ text }: { text: string }) {
  return (
    <span key={text}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="whitespace-nowrap">
        {[...text].map((character, index) => (
          <span key={index} className="inline-block overflow-clip align-bottom">
            <span className="inline-block animate-rodar whitespace-pre" style={{ animationDelay: `${150 + index * 35}ms` }}>
              {character}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
