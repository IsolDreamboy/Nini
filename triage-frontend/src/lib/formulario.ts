import type { Prontuario } from './tipos';

// Estado do formulário: tudo como texto (inputs trabalham com texto),
// convertido para o formato da API só na hora de enviar.
export interface Formulario {
  // Atendimento
  sintomas: string;
  alergias: string;
  frequencia_cardiaca: string;
  pressao_arterial: string;
  saturacao_de_oxigenio: string;
  temperatura_corporal: string;
  glicemia: string;
  // Paciente
  nome_completo: string;
  nome_social: string;
  cpf: string;
  rg: string;
  data_de_nascimento: string;
  sexo_biologico: string;
  etnia: string;
  email: string;
  telefone: string;
  cep: string;
  complemento_cep: string;
  uf: string;
  municipio: string;
  regiao: string;
  historico_de_deslocamento: string;
  // Histórico clínico
  diabetes: boolean;
  grupo_de_risco: boolean;
  historico_clinico_geral: string;
  historico_familiar: string;
  doencas_geneticas: string;
  medicamentos: string;
  cirurgias: string;
  status_vacinal: string;
  historico_de_viagens_recente: string;
  // Corpo e hábitos
  peso: string;
  altura: string;
  tipo_sanguineo: string;
  fator_rh: string;
  fumante: boolean;
  alcoolico: boolean;
  atividades_fisicas: string;
  habitos_alimentares: string;
  dados_demograficos: string;
  ocupacao_profissional: string;
}

export const FORMULARIO_VAZIO: Formulario = {
  sintomas: '',
  alergias: '',
  frequencia_cardiaca: '',
  pressao_arterial: '',
  saturacao_de_oxigenio: '',
  temperatura_corporal: '',
  glicemia: '',
  nome_completo: '',
  nome_social: '',
  cpf: '',
  rg: '',
  data_de_nascimento: '',
  sexo_biologico: 'Masculino',
  etnia: 'Não informada',
  email: '',
  telefone: '',
  cep: '',
  complemento_cep: '',
  uf: 'PR',
  municipio: '',
  regiao: 'Sul',
  historico_de_deslocamento: 'Nenhum',
  diabetes: false,
  grupo_de_risco: false,
  historico_clinico_geral: '',
  historico_familiar: '',
  doencas_geneticas: '',
  medicamentos: '',
  cirurgias: '',
  status_vacinal: 'Não informado',
  historico_de_viagens_recente: '',
  peso: '',
  altura: '',
  tipo_sanguineo: 'O',
  fator_rh: '+',
  fumante: false,
  alcoolico: false,
  atividades_fisicas: 'Não informado',
  habitos_alimentares: 'Não informado',
  dados_demograficos: 'Não informado',
  ocupacao_profissional: 'Não informada',
};

// Mesmo paciente do exemplo_prontuario.json (raiz do projeto)
export const PACIENTE_EXEMPLO: Formulario = {
  sintomas: 'Tosse com catarro amarelado há 4 dias, Febre, Falta de ar aos pequenos esforços, Dor no lado direito do peito ao respirar, Cansaço',
  alergias: 'Dipirona',
  frequencia_cardiaca: '112',
  pressao_arterial: '100/60',
  saturacao_de_oxigenio: '91',
  temperatura_corporal: '38.7',
  glicemia: '210',
  nome_completo: 'Paciente Teste da Silva',
  nome_social: '',
  cpf: '12345678909',
  rg: '123456789',
  data_de_nascimento: '1958-04-12',
  sexo_biologico: 'Masculino',
  etnia: 'Parda',
  email: 'paciente.teste@exemplo.com',
  telefone: '41999990000',
  cep: '80000000',
  complemento_cep: '',
  uf: 'PR',
  municipio: 'Curitiba',
  regiao: 'Sul',
  historico_de_deslocamento: 'Nenhum deslocamento recente',
  diabetes: true,
  grupo_de_risco: true,
  historico_clinico_geral: 'Hipertenso e diabético tipo 2 há 10 anos, DPOC leve',
  historico_familiar: 'Pai com infarto aos 60 anos',
  doencas_geneticas: '',
  medicamentos: 'Metformina 850mg, Losartana 50mg',
  cirurgias: 'Apendicectomia',
  status_vacinal: 'Gripe e COVID em dia; pneumocócica não tomou',
  historico_de_viagens_recente: '',
  peso: '88',
  altura: '1.72',
  tipo_sanguineo: 'O',
  fator_rh: '+',
  fumante: true,
  alcoolico: false,
  atividades_fisicas: 'Sedentário',
  habitos_alimentares: 'Alimentação rica em ultraprocessados',
  dados_demograficos: 'Aposentado, mora com a esposa',
  ocupacao_profissional: 'Aposentado (ex-motorista)',
};

const lista = (texto: string) =>
  texto.split(',').map((item) => item.trim()).filter(Boolean);

const opcional = (texto: string) => texto.trim() || null;

export function calcularImc(peso: string, altura: string): number | null {
  const p = Number(peso);
  const a = Number(altura);
  if (!p || !a) return null;
  return Math.round((p / (a * a)) * 100) / 100;
}

export function paraProntuario(f: Formulario): Prontuario {
  return {
    registro: {
      nome_completo: f.nome_completo.trim(),
      nome_social: opcional(f.nome_social),
      cpf: f.cpf.trim(),
      rg: f.rg.trim(),
      data_de_nascimento: f.data_de_nascimento,
      sexo_biologico: f.sexo_biologico,
      etnia: f.etnia,
      email: opcional(f.email),
      telefone: f.telefone.trim(),
      cep: f.cep.trim(),
      complemento_cep: opcional(f.complemento_cep),
      regiao: f.regiao,
      uf: f.uf.trim().toUpperCase(),
      municipio: f.municipio.trim(),
      historico_de_deslocamento: f.historico_de_deslocamento.trim() || 'Nenhum',
    },
    triagem: {
      alergias: lista(f.alergias),
      diabetes: f.diabetes,
      doencas_geneticas: opcional(f.doencas_geneticas),
      historico_familiar: f.historico_familiar.trim() || 'Não informado',
      historico_clinico_geral: f.historico_clinico_geral.trim() || 'Não informado',
      medicamento_em_uso: lista(f.medicamentos),
      cirurgia_previas: lista(f.cirurgias),
      status_vacinal: f.status_vacinal.trim() || 'Não informado',
      grupo_de_risco: f.grupo_de_risco,
      historico_de_viagens_recente: opcional(f.historico_de_viagens_recente),
    },
    antropometria: {
      peso: Number(f.peso),
      altura: Number(f.altura),
      imc: calcularImc(f.peso, f.altura) ?? 0,
      tipo_sanguineo: f.tipo_sanguineo,
      fator_rh: f.fator_rh,
    },
    estilo_de_vida: {
      fumante: f.fumante,
      alcoolico: f.alcoolico,
      atividades_fisicas: f.atividades_fisicas.trim() || 'Não informado',
      habitos_alimentares: f.habitos_alimentares.trim() || 'Não informado',
      dados_demograficos: f.dados_demograficos.trim() || 'Não informado',
      ocupacao_profissional: f.ocupacao_profissional.trim() || 'Não informada',
    },
    sinais_vitais: {
      frequencia_cardiaca: Number(f.frequencia_cardiaca),
      pressao_arterial: f.pressao_arterial.trim(),
      saturacao_de_oxigenio: Number(f.saturacao_de_oxigenio),
      temperatura_corporal: Number(f.temperatura_corporal.replace(',', '.')),
      glicemia: Number(f.glicemia),
    },
    sintomas: {
      sintomas: lista(f.sintomas),
    },
  };
}

// Caminho do campo na API (como vem no erro 422) -> nome do campo no formulário
export const CAMPO_DA_API: Record<string, keyof Formulario> = {
  'registro.nome_completo': 'nome_completo',
  'registro.cpf': 'cpf',
  'registro.rg': 'rg',
  'registro.data_de_nascimento': 'data_de_nascimento',
  'registro.email': 'email',
  'registro.telefone': 'telefone',
  'registro.cep': 'cep',
  'registro.uf': 'uf',
  'registro.municipio': 'municipio',
  'antropometria.peso': 'peso',
  'antropometria.altura': 'altura',
  'sinais_vitais.frequencia_cardiaca': 'frequencia_cardiaca',
  'sinais_vitais.pressao_arterial': 'pressao_arterial',
  'sinais_vitais.saturacao_de_oxigenio': 'saturacao_de_oxigenio',
  'sinais_vitais.temperatura_corporal': 'temperatura_corporal',
  'sinais_vitais.glicemia': 'glicemia',
  'sintomas.sintomas': 'sintomas',
};
