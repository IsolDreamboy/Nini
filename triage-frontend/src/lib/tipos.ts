// Formato que a API (app/models/register.py) espera e devolve.

export type CorManchester = 'Vermelho' | 'Laranja' | 'Amarelo' | 'Verde' | 'Azul';

export interface Prontuario {
  registro: {
    nome_completo: string;
    nome_social: string | null;
    cpf: string;
    rg: string;
    data_de_nascimento: string;
    sexo_biologico: string;
    etnia: string;
    email: string | null;
    telefone: string;
    cep: string;
    complemento_cep: string | null;
    regiao: string;
    uf: string;
    municipio: string;
    historico_de_deslocamento: string;
  };
  triagem: {
    alergias: string[];
    diabetes: boolean;
    doencas_geneticas: string | null;
    historico_familiar: string;
    historico_clinico_geral: string;
    medicamento_em_uso: string[];
    cirurgia_previas: string[];
    status_vacinal: string;
    grupo_de_risco: boolean;
    historico_de_viagens_recente: string | null;
  };
  antropometria: {
    peso: number;
    altura: number;
    imc: number;
    tipo_sanguineo: string;
    fator_rh: string;
  };
  estilo_de_vida: {
    fumante: boolean;
    alcoolico: boolean;
    atividades_fisicas: string;
    habitos_alimentares: string;
    dados_demograficos: string;
    ocupacao_profissional: string;
  };
  sinais_vitais: {
    frequencia_cardiaca: number;
    pressao_arterial: string;
    saturacao_de_oxigenio: number;
    temperatura_corporal: number;
    glicemia: number;
  };
  sintomas: {
    sintomas: string[];
  };
}

export interface ResultadoTriagem {
  status: string;
  paciente_id: string;
  triage_result: {
    manchester_cor: CorManchester;
    pontuacao_de_risco: number;
    resumo_clinico: string;
    acao_recomendada: string;
  };
}
