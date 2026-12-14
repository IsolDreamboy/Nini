import type { Prontuario, ResultadoTriagem } from './tipos';

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8019';

// Erro de validação (422): mensagens por campo, no formato "registro.cpf" -> "Formato inválido"
export class ErroDeValidacao extends Error {
  campos: Record<string, string>;

  constructor(campos: Record<string, string>) {
    super('Alguns campos não passaram na validação.');
    this.campos = campos;
  }
}

interface DetalheValidacao {
  loc: (string | number)[];
  msg: string;
  type: string;
}

// Traduz os tipos de erro do Pydantic para mensagens que o socorrista entende
function traduzir(detalhe: DetalheValidacao): string {
  switch (detalhe.type) {
    case 'missing':
      return 'Campo obrigatório.';
    case 'string_pattern_mismatch':
      return 'Formato inválido.';
    case 'greater_than':
    case 'greater_than_equal':
    case 'less_than':
    case 'less_than_equal':
      return 'Valor fora da faixa permitida.';
    case 'string_too_long':
      return 'Texto maior que o permitido.';
    case 'float_parsing':
    case 'int_parsing':
      return 'Informe um número.';
    case 'value_error':
      return detalhe.msg.toLowerCase().includes('email') ? 'E-mail inválido.' : detalhe.msg;
    default:
      return detalhe.msg;
  }
}

export async function processarTriagem(prontuario: Prontuario): Promise<ResultadoTriagem> {
  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}/api/v1/triagem/processar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prontuario),
    });
  } catch {
    throw new Error(`Não foi possível falar com a API em ${API_URL}. Confira se o servidor está rodando.`);
  }

  if (resposta.status === 422) {
    const corpo = await resposta.json();
    const campos: Record<string, string> = {};
    for (const detalhe of corpo.detail as DetalheValidacao[]) {
      // loc vem como ["body", "registro", "cpf"]: tira o "body"
      const caminho = detalhe.loc.slice(1).join('.');
      campos[caminho] = traduzir(detalhe);
    }
    throw new ErroDeValidacao(campos);
  }

  if (!resposta.ok) {
    const corpo = await resposta.json().catch(() => null);
    const detalhe = typeof corpo?.detail === 'string' ? corpo.detail : `Erro ${resposta.status}`;
    throw new Error(`A triagem não foi concluída. ${detalhe}`);
  }

  return resposta.json();
}
