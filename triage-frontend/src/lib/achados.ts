import type { Formulario } from './formulario';
import type { Avaliacao } from './sinaisVitais';
import { avaliarFc, avaliarGlicemia, avaliarPa, avaliarSpo2, avaliarTemperatura } from './sinaisVitais';

// Achado do sistema: um valor fora da faixa, ligado ao campo de onde veio
export interface Achado {
  campo: keyof Formulario;
  rotulo: string;
  valor: string;
  avaliacao: Avaliacao;
}

const VITAIS: { campo: keyof Formulario; rotulo: string; unidade: string; avaliar: (v: string) => Avaliacao }[] = [
  { campo: 'pressao_arterial', rotulo: 'Pressão arterial', unidade: 'mmHg', avaliar: avaliarPa },
  { campo: 'frequencia_cardiaca', rotulo: 'Frequência cardíaca', unidade: 'bpm', avaliar: avaliarFc },
  { campo: 'saturacao_de_oxigenio', rotulo: 'Saturação de O₂', unidade: '%', avaliar: avaliarSpo2 },
  { campo: 'temperatura_corporal', rotulo: 'Temperatura', unidade: '°C', avaliar: avaliarTemperatura },
  { campo: 'glicemia', rotulo: 'Glicemia', unidade: 'mg/dL', avaliar: avaliarGlicemia },
];

export function listarAchados(f: Formulario): Achado[] {
  return VITAIS.flatMap(({ campo, rotulo, unidade, avaliar }) => {
    const valor = String(f[campo]);
    const avaliacao = avaliar(valor);
    if (avaliacao.nivel === 'normal') return [];
    return [{ campo, rotulo, valor: `${valor.replace('.', ',')} ${unidade}`, avaliacao }];
  }).sort((a, b) => (a.avaliacao.nivel === b.avaliacao.nivel ? 0 : a.avaliacao.nivel === 'critico' ? -1 : 1));
}

// Idade em anos completos, igual a app/services/sinais_vitais.py
export function calcularIdade(data: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return null;
  const [ano, mes, dia] = data.split('-').map(Number);
  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  if (hoje.getMonth() + 1 < mes || (hoje.getMonth() + 1 === mes && hoje.getDate() < dia)) idade -= 1;
  return idade >= 0 && idade < 130 ? idade : null;
}

// Leva o profissional até o campo e pisca o destaque (achado -> origem)
export function irParaCampo(id: string) {
  const campo = document.getElementById(id);
  if (!campo) return;
  const alvo = (campo.closest('[data-destaque]') as HTMLElement | null) ?? campo;
  const semAnimacao = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  alvo.scrollIntoView({ behavior: semAnimacao ? 'auto' : 'smooth', block: 'center' });
  campo.focus({ preventScroll: true });
  alvo.classList.remove('destacar');
  void alvo.offsetWidth;
  alvo.classList.add('destacar');
}
