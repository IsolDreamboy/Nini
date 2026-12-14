import type { InputHTMLAttributes } from 'react';
import type { Avaliacao } from '../lib/sinaisVitais';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  rotulo: string;
  unidade: string;
  avaliacao: Avaliacao;
  erro?: string;
}

// Sinal vital: valor com a unidade colada e a leitura do valor logo abaixo
export function SinalVital({ id, rotulo, unidade, avaliacao, erro, value, ...input }: Props) {
  const preenchido = value !== undefined && value !== '';
  const leitura = !erro && preenchido && avaliacao.nivel !== 'normal';
  const critico = avaliacao.nivel === 'critico';

  return (
    <div>
      <label htmlFor={id} className="block text-[13.5px] font-semibold">
        {rotulo}<span className="text-critico" aria-hidden="true"> *</span>
      </label>
      <div data-destaque
        className={`mt-1 flex min-h-10 items-stretch rounded-[4px] border bg-white focus-within:border-acao focus-within:ring-2 focus-within:ring-acao/25 ${
          erro ? 'border-critico bg-critico-clara' : leitura ? (critico ? 'border-critico' : 'border-atencao') : 'border-linha-forte'
        }`}
      >
        <input
          id={id}
          name={id}
          required
          value={value}
          className="w-full min-w-0 bg-transparent px-2 text-[16px] font-semibold tabular-nums outline-none"
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : leitura ? `${id}-leitura` : undefined}
          {...input}
        />
        <span className="flex items-center border-l border-linha bg-moldura px-1.5 text-[12.5px] text-tinta-suave" aria-hidden="true">{unidade}</span>
      </div>
      {erro ? (
        <p id={`${id}-erro`} className="mt-1 text-[13px] font-semibold text-critico"><span className="sr-only">Erro: </span>{erro}</p>
      ) : (
        <p id={`${id}-leitura`} aria-live="polite" className={`mt-1 min-h-[18px] text-[13px] font-semibold ${critico ? 'text-critico' : 'text-atencao'}`}>
          {leitura ? avaliacao.texto : ''}
        </p>
      )}
    </div>
  );
}
