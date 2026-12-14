import type { ReactNode } from 'react';

export type Situacao = { tipo: 'completo' } | { tipo: 'faltando'; quantos: number } | { tipo: 'opcional' } | { tipo: 'erro'; quantos: number };

interface Props {
  id: string;
  titulo: string;
  situacao: Situacao;
  children: ReactNode;
}

const SELO = {
  completo: 'bg-ok-clara text-ok',
  faltando: 'bg-moldura text-tinta-suave',
  opcional: 'bg-moldura text-tinta-suave',
  erro: 'bg-critico-clara text-critico',
};

export function textoDaSituacao(s: Situacao) {
  if (s.tipo === 'completo') return 'Completo';
  if (s.tipo === 'opcional') return 'Opcional';
  if (s.tipo === 'erro') return s.quantos === 1 ? '1 erro' : `${s.quantos} erros`;
  return s.quantos === 1 ? 'Falta 1 campo' : `Faltam ${s.quantos} campos`;
}

// Bloco do registro: cabeçalho fino com o estado de preenchimento, campos densos embaixo
export function Secao({ id, titulo, situacao, children }: Props) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-20 border-b border-linha px-5 py-5 last:border-b-0 sm:px-6">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 id={`${id}-titulo`} className="text-[17px] font-semibold">{titulo}</h2>
        <span className={`rounded-[4px] px-2 py-0.5 text-[12.5px] font-semibold ${SELO[situacao.tipo]}`}>{textoDaSituacao(situacao)}</span>
      </header>
      <div className="grid gap-4">{children}</div>
    </section>
  );
}
