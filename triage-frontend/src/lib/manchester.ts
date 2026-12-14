import type { CorManchester } from './tipos';

// Etiqueta de cor do resultado (o profissional já conhece o significado de cada cor)
export const ETIQUETA_DA_COR: Record<CorManchester, string> = {
  Vermelho: 'bg-risco-vermelho text-white',
  Laranja: 'bg-risco-laranja text-tinta',
  Amarelo: 'bg-risco-amarelo text-tinta',
  Verde: 'bg-risco-verde text-white',
  Azul: 'bg-risco-azul text-white',
};
