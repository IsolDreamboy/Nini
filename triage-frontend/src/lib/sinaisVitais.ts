// Prévia dos alertas no formulário, para o socorrista ver na hora.
// MANTER IGUAL a app/services/sinais_vitais.py (o backend é quem vale).

export type Nivel = 'normal' | 'alterado' | 'critico';

export interface Avaliacao {
  nivel: Nivel;
  texto: string;
}

const NORMAL: Avaliacao = { nivel: 'normal', texto: '' };

export function avaliarFc(valor: string): Avaliacao {
  const fc = Number(valor);
  if (!valor || Number.isNaN(fc)) return NORMAL;
  if (fc > 130) return { nivel: 'critico', texto: 'Taquicardia importante' };
  if (fc > 100) return { nivel: 'alterado', texto: 'Taquicardia' };
  if (fc < 50) return { nivel: 'alterado', texto: 'Bradicardia' };
  return NORMAL;
}

export function avaliarPa(valor: string): Avaliacao {
  const partes = valor.split('/');
  const sistolica = Number(partes[0]);
  if (partes.length !== 2 || !partes[0] || Number.isNaN(sistolica)) return NORMAL;
  if (sistolica >= 180) return { nivel: 'critico', texto: 'Crise hipertensiva' };
  if (sistolica >= 140) return { nivel: 'alterado', texto: 'Hipertensão' };
  if (sistolica < 90) return { nivel: 'alterado', texto: 'Hipotensão' };
  return NORMAL;
}

export function avaliarSpo2(valor: string): Avaliacao {
  const spo2 = Number(valor);
  if (!valor || Number.isNaN(spo2)) return NORMAL;
  if (spo2 < 90) return { nivel: 'critico', texto: 'Hipoxemia importante' };
  if (spo2 < 95) return { nivel: 'alterado', texto: 'Saturação baixa' };
  return NORMAL;
}

export function avaliarTemperatura(valor: string): Avaliacao {
  const temp = Number(valor.replace(',', '.'));
  if (!valor || Number.isNaN(temp)) return NORMAL;
  if (temp >= 39) return { nivel: 'critico', texto: 'Febre alta' };
  if (temp >= 37.8) return { nivel: 'alterado', texto: 'Febre' };
  if (temp < 35) return { nivel: 'alterado', texto: 'Hipotermia' };
  return NORMAL;
}

export function avaliarGlicemia(valor: string): Avaliacao {
  const glicemia = Number(valor);
  if (!valor || Number.isNaN(glicemia)) return NORMAL;
  if (glicemia > 300) return { nivel: 'critico', texto: 'Hiperglicemia grave' };
  if (glicemia > 180) return { nivel: 'alterado', texto: 'Hiperglicemia' };
  if (glicemia < 70) return { nivel: 'alterado', texto: 'Hipoglicemia' };
  return NORMAL;
}
