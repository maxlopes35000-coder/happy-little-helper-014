#!/usr/bin/env bash
# Operação Elite — verificação SOMENTE LEITURA de um arquivo de exportação do banco.
# Não conecta em banco nenhum, não restaura, não envia dados para a rede.
# Uso: bash scripts/verify-dump.sh <arquivo-export> [lista-de-tabelas-da-origem]
set -euo pipefail

DUMP="${1:-}"
ORIGEM="${2:-docs/auditoria-elite/origem-tabelas.txt}"

if [ -z "$DUMP" ]; then
  echo "Uso: bash scripts/verify-dump.sh <arquivo-export> [lista-de-tabelas-da-origem]"
  exit 64
fi
if [ ! -f "$DUMP" ]; then
  echo "ARQUIVO_NAO_ENCONTRADO: $DUMP"
  exit 66
fi
if [ ! -r "$DUMP" ]; then
  echo "ARQUIVO_NAO_LEIVEL: $DUMP"
  exit 77
fi

echo "== 1. Identificação do arquivo (somente leitura) =="
echo "caminho: $DUMP"
echo "tamanho_bytes: $(wc -c < "$DUMP" | tr -d ' ')"
file "$DUMP" || true
echo "sha256: $(sha256sum "$DUMP" | cut -d' ' -f1)"

echo
echo "== 2. Leitura do índice interno (pg_restore --list) =="
LIST="$(mktemp)"
TABELAS_DUMP="$(mktemp)"
trap 'rm -f "$LIST" "$TABELAS_DUMP"' EXIT
if ! pg_restore --list "$DUMP" > "$LIST" 2>/tmp/verify-dump-err.txt; then
  echo "FALHA: pg_restore não conseguiu ler o índice."
  cat /tmp/verify-dump-err.txt || true
  echo "PROVAVEL_CAUSA: o arquivo não é um archive PostgreSQL (pg_dump -Fc) ou está incompleto."
  exit 1
fi
grep -c '' "$LIST" | sed 's/^/linhas_no_indice: /'

echo
echo "== 3. Conteúdo do índice, por tipo de objeto =="
python3 - "$LIST" "$TABELAS_DUMP" <<'PY'
import re, sys
from collections import Counter

# Tipos que o pg_dump escreve no índice, do mais específico para o mais geral.
TIPOS = [
    "TEXT SEARCH CONFIGURATION", "TEXT SEARCH DICTIONARY", "TEXT SEARCH FOLDER",
    "TEXT SEARCH PARSER", "TEXT SEARCH TEMPLATE", "TABLE DATA", "SEQUENCE DATA",
    "LARGE OBJECT DATA", "USER MAPPING", "MATERIALIZED VIEW", "FK CONSTRAINT",
    "CHECK CONSTRAINT", "UNIQUE CONSTRAINT", "PRIMARY KEY CONSTRAINT",
    "EXCLUSION CONSTRAINT", "ROW SECURITY", "COMPOSITE TYPE", "LARGE OBJECT",
    "DEFAULT", "ACL", "TABLE",
    "INDEX", "SEQUENCE", "POLICY", "TRIGGER", "FUNCTION", "PROCEDURE", "VIEW",
    "SCHEMA", "EXTENSION", "TYPE", "CONSTRAINT", "COMMENT", "DOMAIN", "AGGREGATE",
    "OPERATOR", "RULE", "CAST", "COLLATION", "LANGUAGE", "PUBLICATION",
    "SUBSCRIPTION", "SERVER", "TRANSFORM", "BLOB", "ENUM", "RANGE",
]

tipos = Counter()
tabelas = set()
tabelas_fora = Counter()
nao_reconhecidas = 0
for linha in open(sys.argv[1], encoding="utf-8", errors="ignore"):
    if not linha.strip() or linha.lstrip().startswith(";"):
        continue
    achou = False
    for tipo in TIPOS:
        padrao = re.compile(
            r"^\s*(\d+);\s+(\d+)\s+(\d+)\s+" + re.escape(tipo) + r"\s+(\S+)\s+(.+?)\s+(\S+)\s*$"
        )
        m = padrao.match(linha)
        if m:
            tipos[tipo] += 1
            if tipo == "TABLE":
                if m.group(4) == "public":
                    tabelas.add(m.group(5))
                else:
                    tabelas_fora[m.group(4)] += 1
            achou = True
            break
    if not achou:
        nao_reconhecidas += 1

print("objetos_por_tipo:")
for tipo, qtd in sorted(tipos.items(), key=lambda x: -x[1]):
    print(f"  {tipo}: {qtd}")
if nao_reconhecidas:
    print(f"  NAO_RECONHECIDAS: {nao_reconhecidas}")
if tabelas_fora:
    print("tabelas_fora_do_schema_public:")
    for schema, qtd in sorted(tabelas_fora.items()):
        print(f"  {schema}: {qtd}")
open(sys.argv[2], "w", encoding="utf-8").write("\n".join(sorted(tabelas)) + ("\n" if tabelas else ""))
print(f"tabelas_no_export: {len(tabelas)}")
PY

echo
echo "== 4. Comparação com a lista da origem =="
if [ -f "$ORIGEM" ]; then
  python3 - "$ORIGEM" "$TABELAS_DUMP" <<'PY'
import re, sys
origem = set(re.findall(r"table_name:([A-Za-z0-9_]+)", open(sys.argv[1], encoding="utf-8", errors="ignore").read()))
dump = set(l.strip() for l in open(sys.argv[2], encoding="utf-8") if l.strip())
print(f"tabelas_na_origem: {len(origem)}")
print(f"tabelas_no_export: {len(dump)}")
faltando = sorted(origem - dump)
sobrando = sorted(dump - origem)
print(f"faltando_no_export: {len(faltando)}")
for t in faltando:
    print(f"  FALTA {t}")
print(f"extras_no_export: {len(sobrando)}")
for t in sobrando:
    print(f"  EXTRA {t}")
if not faltando and not sobrando:
    print("RESULTADO: mesmas tabelas na origem e no export (ainda não prova conteúdo).")
else:
    print("RESULTADO: divergencia de tabelas — investigar antes de restaurar.")
PY
else
  echo "LISTA_DA_ORIGEM_AUSENTE: $ORIGEM — comparação não executada."
fi

echo
echo "== 5. Avisos =="
echo "Este script NÃO restaura nada e NÃO prova que os dados estão corretos."
echo "Depois de restaurar em ambiente isolado, rode docs/migracao/validacao-pos-restauracao.sql."
