import type { ReactNode } from 'react';

interface Props {
  id: string;
  rotulo: string;
  erro?: string;
  dica?: string;
  obrigatorio?: boolean;
  className?: string;
  children: ReactNode;
}

export function Campo({ id, rotulo, erro, dica, obrigatorio, className = '', children }: Props) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[13.5px] font-semibold">
        {rotulo}
        {obrigatorio && <span className="text-critico" aria-hidden="true"> *</span>}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-erro`} className="mt-1 text-[13px] font-semibold text-critico"><span className="sr-only">Erro: </span>{erro}</p>
      ) : (
        dica && <p id={`${id}-dica`} className="mt-1 text-[13px] text-tinta-suave">{dica}</p>
      )}
    </div>
  );
}
