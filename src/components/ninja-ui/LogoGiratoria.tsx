/** D3 · estrela ninja simples (até chegar a logo oficial). Gira devagar; para com movimento reduzido. */
export function LogoGiratoria({ tamanho = 28 }: { tamanho?: number }) {
  return <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" className="ninja-logo-gira" role="img" aria-label="NINJA PROMAX">
    <path d="M16 1 L19 13 L31 16 L19 19 L16 31 L13 19 L1 16 L13 13 Z" fill="var(--acc)" />
    <circle cx="16" cy="16" r="3" fill="#050508" />
  </svg>;
}
