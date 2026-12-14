import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react';
import { Campo } from './components/Campo';
import { FaixaPaciente } from './components/FaixaPaciente';
import { Resultado } from './components/Resultado';
import { Secao } from './components/Secao';
import type { Situacao } from './components/Secao';
import { SinalVital } from './components/SinalVital';
import { estiloInput, estiloMarcacao } from './components/estilos';
import { irParaCampo, listarAchados } from './lib/achados';
import { ErroDeValidacao, processarTriagem } from './lib/api';
import { CAMPO_DA_API, FORMULARIO_VAZIO, PACIENTE_EXEMPLO, calcularImc, paraProntuario } from './lib/formulario';
import type { Formulario } from './lib/formulario';
import { avaliarFc, avaliarGlicemia, avaliarPa, avaliarSpo2, avaliarTemperatura } from './lib/sinaisVitais';
import type { ResultadoTriagem } from './lib/tipos';

type CampoTexto = { [K in keyof Formulario]: Formulario[K] extends string ? K : never }[keyof Formulario];
type CampoMarcacao = { [K in keyof Formulario]: Formulario[K] extends boolean ? K : never }[keyof Formulario];
type Erros = Partial<Record<keyof Formulario, string>>;

// Nome de cada campo no resumo de erros
const ROTULOS: Partial<Record<keyof Formulario, string>> = {
  sintomas: 'Queixas e sintomas',
  frequencia_cardiaca: 'Frequência cardíaca',
  pressao_arterial: 'Pressão arterial',
  saturacao_de_oxigenio: 'Saturação de O₂',
  temperatura_corporal: 'Temperatura',
  glicemia: 'Glicemia',
  nome_completo: 'Nome completo',
  cpf: 'CPF',
  rg: 'RG',
  data_de_nascimento: 'Data de nascimento',
  email: 'E-mail',
  telefone: 'Telefone',
  cep: 'CEP',
  uf: 'UF',
  municipio: 'Município',
  peso: 'Peso',
  altura: 'Altura',
};

// Seções do registro e os campos obrigatórios de cada uma
const SECOES: { id: string; titulo: string; obrigatorios: (keyof Formulario)[] }[] = [
  { id: 'sec-sinais', titulo: 'Sinais vitais', obrigatorios: ['pressao_arterial', 'frequencia_cardiaca', 'saturacao_de_oxigenio', 'temperatura_corporal', 'glicemia'] },
  { id: 'sec-queixa', titulo: 'Queixa', obrigatorios: ['sintomas'] },
  { id: 'sec-paciente', titulo: 'Identificação', obrigatorios: ['nome_completo', 'data_de_nascimento', 'cpf'] },
  { id: 'sec-historico', titulo: 'Histórico clínico', obrigatorios: [] },
  { id: 'sec-corpo', titulo: 'Corpo e hábitos', obrigatorios: ['peso', 'altura'] },
];

// Etapas da Nini, com o tempo médio medido nos testes locais (CPU)
const ETAPAS = [
  { nome: 'Agente A analisa o prontuário', media: '3 min' },
  { nome: 'Agente B analisa o prontuário', media: '2 min' },
  { nome: 'Juiz compara os dois pareceres', media: '4 a 5 min' },
  { nome: 'Nini classifica e aplica o piso de segurança', media: '2 a 3 min' },
];

const formatarTempo = (segundos: number) =>
  `${String(Math.floor(segundos / 60)).padStart(2, '0')}:${String(segundos % 60).padStart(2, '0')}`;

export default function App() {
  const [form, setForm] = useState<Formulario>(FORMULARIO_VAZIO);
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [resultado, setResultado] = useState<ResultadoTriagem | null>(null);
  const problemaRef = useRef<HTMLDivElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Cronômetro enquanto a triagem roda
  useEffect(() => {
    if (!carregando) return;
    setSegundos(0);
    const intervalo = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(intervalo);
  }, [carregando]);

  function atualizar<K extends keyof Formulario>(campo: K, valor: Formulario[K]) {
    setForm((atual) => ({ ...atual, [campo]: valor }));
    if (erros[campo]) {
      setErros((atuais) => {
        const novos = { ...atuais };
        delete novos[campo];
        return novos;
      });
    }
  }

  // Liga um input de texto ao estado: valor, onChange e acessibilidade dos erros
  const texto = (campo: CampoTexto) => ({
    id: campo,
    name: campo,
    value: form[campo],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => atualizar(campo, e.target.value),
    'aria-invalid': erros[campo] ? true : undefined,
    'aria-describedby': erros[campo] ? `${campo}-erro` : undefined,
    className: estiloInput,
  });

  const marcacao = (campo: CampoMarcacao) => ({
    id: campo,
    name: campo,
    type: 'checkbox' as const,
    checked: form[campo],
    onChange: (e: ChangeEvent<HTMLInputElement>) => atualizar(campo, e.target.checked),
    className: estiloMarcacao,
  });

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setCarregando(true);
    setResultado(null);
    setErros({});
    setErroGeral(null);
    painelRef.current?.focus();

    try {
      setResultado(await processarTriagem(paraProntuario(form)));
      painelRef.current?.focus();
    } catch (erro) {
      if (erro instanceof ErroDeValidacao) {
        const porCampo: Erros = {};
        const semCampo: string[] = [];
        for (const [caminho, mensagem] of Object.entries(erro.campos)) {
          const campo = CAMPO_DA_API[caminho];
          if (campo) porCampo[campo] = mensagem;
          else semCampo.push(`${caminho}: ${mensagem}`);
        }
        setErros(porCampo);
        setErroGeral(semCampo.length ? semCampo.join('; ') : null);
      } else {
        setErroGeral(erro instanceof Error ? erro.message : 'Erro desconhecido ao registrar.');
      }
      requestAnimationFrame(() => {
        problemaRef.current?.scrollIntoView({ block: 'start' });
        problemaRef.current?.focus({ preventScroll: true });
      });
    } finally {
      setCarregando(false);
    }
  }

  function novoRegistro() {
    setForm(FORMULARIO_VAZIO);
    setResultado(null);
    setErros({});
    setErroGeral(null);
    window.scrollTo({ top: 0 });
  }

  // Ctrl + Enter registra de qualquer campo
  function atalho(evento: KeyboardEvent<HTMLFormElement>) {
    if (evento.ctrlKey && evento.key === 'Enter') {
      evento.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  const imc = calcularImc(form.peso, form.altura);
  const achados = listarAchados(form);
  const listaDeErros = Object.entries(erros) as [keyof Formulario, string][];
  const temProblema = listaDeErros.length > 0 || erroGeral !== null;
  const bloqueado = carregando || resultado !== null;

  const situacoes = SECOES.map((s) => {
    const comErro = s.obrigatorios.filter((c) => erros[c]).length + (s.id === 'sec-paciente' ? listaDeErros.filter(([c]) => ['rg', 'email', 'telefone', 'cep', 'uf', 'municipio'].includes(c)).length : 0);
    const faltando = s.obrigatorios.filter((c) => String(form[c]).trim() === '').length;
    const situacao: Situacao =
      comErro > 0 ? { tipo: 'erro', quantos: comErro }
      : s.obrigatorios.length === 0 ? { tipo: 'opcional' }
      : faltando > 0 ? { tipo: 'faltando', quantos: faltando }
      : { tipo: 'completo' };
    return { ...s, situacao };
  });
  const situacaoDe = (id: string) => situacoes.find((s) => s.id === id)!.situacao;
  const totalFaltando = situacoes.reduce((soma, s) => soma + (s.situacao.tipo === 'faltando' ? s.situacao.quantos : 0), 0);

  return (
    <div className="min-h-screen">
      <a href="#registro" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-destaque focus:px-4 focus:py-2 focus:font-semibold">
        Pular para o registro
      </a>

      <header className="sticky top-0 z-30 bg-barra text-white">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-4 px-4 sm:px-6">
          <p className="text-[20px] font-bold tracking-tight">Nini</p>
          <p className="border-l border-white/25 pl-4 text-[15px] text-white/85">Registro de pacientes</p>
          <button
            type="button"
            onClick={novoRegistro}
            disabled={carregando}
            className="ml-auto rounded-[4px] border border-white/30 px-3 py-1.5 text-[14px] font-medium hover:bg-white/10 disabled:opacity-40"
          >
            {resultado ? 'Novo registro' : 'Limpar'}
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)_360px] lg:items-start">
        <div className="lg:sticky lg:top-[76px]">
          <FaixaPaciente form={form} secoes={situacoes} />
        </div>

        <main id="registro" className="min-w-0">
          <div ref={problemaRef} tabIndex={-1} className="scroll-mt-20 outline-none">
            {temProblema && (
              <div role="alert" className="mb-5 rounded-[4px] border-2 border-critico bg-white px-5 py-4">
                <h2 className="text-[17px] font-semibold text-critico">Não foi possível registrar</h2>
                {listaDeErros.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {listaDeErros.map(([campo, mensagem]) => (
                      <li key={campo}>
                        <button type="button" onClick={() => irParaCampo(campo)} className="text-left font-medium text-critico underline underline-offset-2">
                          {ROTULOS[campo] ?? campo}: {mensagem}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {erroGeral && <p className="mt-2">{erroGeral}</p>}
              </div>
            )}
          </div>

          <div className="rounded-[6px] border border-linha bg-painel">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-linha px-5 py-4 sm:px-6">
              <h1 className="text-[22px] font-semibold">Registro do paciente</h1>
              {import.meta.env.DEV && !bloqueado && (
                <button
                  type="button"
                  onClick={() => { setForm(PACIENTE_EXEMPLO); setErros({}); }}
                  className="text-[13.5px] font-medium text-acao underline underline-offset-2"
                >
                  Usar paciente de exemplo
                </button>
              )}
            </div>

            <form id="triagem" ref={formRef} onSubmit={enviar} onKeyDown={atalho}>
              <fieldset disabled={bloqueado}>
                <legend className="sr-only">Dados do paciente</legend>

                <Secao id="sec-sinais" titulo="Sinais vitais" situacao={situacaoDe('sec-sinais')}>
                  <div className="grid gap-x-4 gap-y-1 sm:grid-cols-3 xl:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]">
                    <SinalVital
                      id="pressao_arterial" rotulo="Pressão arterial" unidade="mmHg" placeholder="120/80"
                      inputMode="numeric" pattern="\d{2,3}/\d{2,3}" title="Sistólica/diastólica, ex.: 120/80"
                      value={form.pressao_arterial} onChange={(e) => atualizar('pressao_arterial', e.target.value)}
                      avaliacao={avaliarPa(form.pressao_arterial)} erro={erros.pressao_arterial}
                    />
                    <SinalVital
                      id="frequencia_cardiaca" rotulo="Freq. cardíaca" unidade="bpm"
                      type="number" min={20} max={250}
                      value={form.frequencia_cardiaca} onChange={(e) => atualizar('frequencia_cardiaca', e.target.value)}
                      avaliacao={avaliarFc(form.frequencia_cardiaca)} erro={erros.frequencia_cardiaca}
                    />
                    <SinalVital
                      id="saturacao_de_oxigenio" rotulo="Saturação O₂" unidade="%"
                      type="number" min={0} max={100}
                      value={form.saturacao_de_oxigenio} onChange={(e) => atualizar('saturacao_de_oxigenio', e.target.value)}
                      avaliacao={avaliarSpo2(form.saturacao_de_oxigenio)} erro={erros.saturacao_de_oxigenio}
                    />
                    <SinalVital
                      id="temperatura_corporal" rotulo="Temperatura" unidade="°C"
                      type="number" step="0.1" min={30} max={45}
                      value={form.temperatura_corporal} onChange={(e) => atualizar('temperatura_corporal', e.target.value)}
                      avaliacao={avaliarTemperatura(form.temperatura_corporal)} erro={erros.temperatura_corporal}
                    />
                    <SinalVital
                      id="glicemia" rotulo="Glicemia" unidade="mg/dL"
                      type="number" min={10} max={1000}
                      value={form.glicemia} onChange={(e) => atualizar('glicemia', e.target.value)}
                      avaliacao={avaliarGlicemia(form.glicemia)} erro={erros.glicemia}
                    />
                  </div>
                </Secao>

                <Secao id="sec-queixa" titulo="Queixa" situacao={situacaoDe('sec-queixa')}>
                  <Campo id="sintomas" rotulo="Queixas e sintomas" obrigatorio erro={erros.sintomas} dica="Separe por vírgula. Ex.: dor no peito, falta de ar, sudorese">
                    <textarea {...texto('sintomas')} required rows={3} />
                  </Campo>
                  <Campo id="alergias" rotulo="Alergias" dica="Separe por vírgula. Deixe em branco se não houver.">
                    <input {...texto('alergias')} />
                  </Campo>
                </Secao>

                <Secao id="sec-paciente" titulo="Identificação" situacao={situacaoDe('sec-paciente')}>
                  <div className="grid gap-4 sm:grid-cols-6">
                    <Campo id="nome_completo" rotulo="Nome completo" obrigatorio erro={erros.nome_completo} className="sm:col-span-4">
                      <input {...texto('nome_completo')} required autoComplete="off" />
                    </Campo>
                    <Campo id="data_de_nascimento" rotulo="Nascimento" obrigatorio erro={erros.data_de_nascimento} className="sm:col-span-2">
                      <input {...texto('data_de_nascimento')} type="date" required />
                    </Campo>
                    <Campo id="nome_social" rotulo="Nome social" className="sm:col-span-4">
                      <input {...texto('nome_social')} />
                    </Campo>
                    <Campo id="sexo_biologico" rotulo="Sexo biológico" className="sm:col-span-2">
                      <select {...texto('sexo_biologico')}>
                        <option>Masculino</option>
                        <option>Feminino</option>
                      </select>
                    </Campo>
                    <Campo id="cpf" rotulo="CPF" obrigatorio erro={erros.cpf} dica="11 números" className="sm:col-span-2">
                      <input {...texto('cpf')} required inputMode="numeric" pattern="\d{11}" maxLength={11} title="11 números, sem pontos nem traço" />
                    </Campo>
                    <Campo id="rg" rotulo="RG" erro={erros.rg} className="sm:col-span-2">
                      <input {...texto('rg')} />
                    </Campo>
                    <Campo id="etnia" rotulo="Raça/cor" className="sm:col-span-2">
                      <select {...texto('etnia')}>
                        <option>Não informada</option>
                        <option>Branca</option>
                        <option>Preta</option>
                        <option>Parda</option>
                        <option>Amarela</option>
                        <option>Indígena</option>
                      </select>
                    </Campo>
                    <Campo id="telefone" rotulo="Telefone" erro={erros.telefone} className="sm:col-span-3">
                      <input {...texto('telefone')} type="tel" inputMode="tel" />
                    </Campo>
                    <Campo id="email" rotulo="E-mail" erro={erros.email} className="sm:col-span-3">
                      <input {...texto('email')} type="email" />
                    </Campo>
                    <Campo id="cep" rotulo="CEP" erro={erros.cep} className="sm:col-span-2">
                      <input {...texto('cep')} inputMode="numeric" maxLength={8} />
                    </Campo>
                    <Campo id="municipio" rotulo="Município" erro={erros.municipio} className="sm:col-span-2">
                      <input {...texto('municipio')} />
                    </Campo>
                    <Campo id="uf" rotulo="UF" erro={erros.uf} className="sm:col-span-1">
                      <input {...texto('uf')} maxLength={2} pattern="[A-Za-z]{2}" title="Sigla do estado, ex.: PR" />
                    </Campo>
                    <Campo id="regiao" rotulo="Região" className="sm:col-span-1">
                      <select {...texto('regiao')}>
                        <option>Sul</option>
                        <option>Sudeste</option>
                        <option>Centro-Oeste</option>
                        <option>Nordeste</option>
                        <option>Norte</option>
                      </select>
                    </Campo>
                  </div>
                </Secao>

                <Secao id="sec-historico" titulo="Histórico clínico" situacao={situacaoDe('sec-historico')}>
                  <div className="flex flex-wrap gap-x-6 gap-y-2">
                    <label className="flex items-center gap-2.5"><input {...marcacao('diabetes')} /> Diabetes</label>
                    <label className="flex items-center gap-2.5"><input {...marcacao('grupo_de_risco')} /> Grupo de risco</label>
                  </div>
                  <Campo id="historico_clinico_geral" rotulo="Doenças e condições">
                    <textarea {...texto('historico_clinico_geral')} rows={2} />
                  </Campo>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Campo id="medicamentos" rotulo="Medicamentos em uso" dica="Separe por vírgula">
                      <input {...texto('medicamentos')} />
                    </Campo>
                    <Campo id="cirurgias" rotulo="Cirurgias anteriores" dica="Separe por vírgula">
                      <input {...texto('cirurgias')} />
                    </Campo>
                    <Campo id="historico_familiar" rotulo="Histórico familiar">
                      <input {...texto('historico_familiar')} />
                    </Campo>
                    <Campo id="doencas_geneticas" rotulo="Doenças genéticas">
                      <input {...texto('doencas_geneticas')} />
                    </Campo>
                    <Campo id="status_vacinal" rotulo="Vacinação">
                      <input {...texto('status_vacinal')} />
                    </Campo>
                    <Campo id="historico_de_viagens_recente" rotulo="Viagens recentes">
                      <input {...texto('historico_de_viagens_recente')} />
                    </Campo>
                  </div>
                </Secao>

                <Secao id="sec-corpo" titulo="Corpo e hábitos" situacao={situacaoDe('sec-corpo')}>
                  <div className="grid gap-4 sm:grid-cols-5">
                    <Campo id="peso" rotulo="Peso (kg)" obrigatorio erro={erros.peso}>
                      <input {...texto('peso')} type="number" step="0.1" min={1} max={400} required />
                    </Campo>
                    <Campo id="altura" rotulo="Altura (m)" obrigatorio erro={erros.altura}>
                      <input {...texto('altura')} type="number" step="0.01" min={0.3} max={2.5} required />
                    </Campo>
                    <div>
                      <p className="text-[13.5px] font-semibold">IMC</p>
                      <p className="mt-1 flex min-h-10 items-center text-[17px] font-semibold tabular-nums" aria-live="polite">
                        {imc ? imc.toLocaleString('pt-BR') : <span className="text-[14px] font-normal text-tinta-suave">Calculado</span>}
                      </p>
                    </div>
                    <Campo id="tipo_sanguineo" rotulo="Tipo sanguíneo">
                      <select {...texto('tipo_sanguineo')}>
                        <option>O</option>
                        <option>A</option>
                        <option>B</option>
                        <option>AB</option>
                      </select>
                    </Campo>
                    <Campo id="fator_rh" rotulo="Fator Rh">
                      <select {...texto('fator_rh')}>
                        <option value="+">Positivo</option>
                        <option value="-">Negativo</option>
                      </select>
                    </Campo>
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-2">
                    <label className="flex items-center gap-2.5"><input {...marcacao('fumante')} /> Fumante</label>
                    <label className="flex items-center gap-2.5"><input {...marcacao('alcoolico')} /> Consome álcool</label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Campo id="atividades_fisicas" rotulo="Atividade física">
                      <input {...texto('atividades_fisicas')} />
                    </Campo>
                    <Campo id="ocupacao_profissional" rotulo="Ocupação">
                      <input {...texto('ocupacao_profissional')} />
                    </Campo>
                    <Campo id="habitos_alimentares" rotulo="Alimentação">
                      <input {...texto('habitos_alimentares')} />
                    </Campo>
                    <Campo id="dados_demograficos" rotulo="Com quem mora">
                      <input {...texto('dados_demograficos')} />
                    </Campo>
                  </div>
                </Secao>
              </fieldset>
            </form>
          </div>
        </main>

        <aside aria-label="Nini" className="lg:sticky lg:top-[76px]">
          <div ref={painelRef} tabIndex={-1} aria-live="polite" className="rounded-[6px] border border-linha bg-painel outline-none">
            <div className="flex items-center gap-2 border-b border-linha px-5 py-3">
              <span className={`size-2 rounded-full ${carregando ? 'animate-pulse bg-acao' : resultado ? 'bg-ok' : 'bg-linha-forte'}`} aria-hidden="true" />
              <p className="text-[14px] font-semibold">Nini</p>
              <p className="ml-auto text-[13px] text-tinta-suave">
                {carregando ? 'Analisando' : resultado ? 'Parecer pronto' : 'Aguardando registro'}
              </p>
            </div>

            <div className="max-h-[calc(100vh-170px)] overflow-y-auto px-5 py-4">
              {resultado ? (
                <Resultado resultado={resultado} achados={achados} />
              ) : carregando ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-[13px] font-semibold text-tinta-suave">Tempo decorrido</p>
                    <p className="text-[32px] font-semibold leading-tight tabular-nums">{formatarTempo(segundos)}</p>
                    <p className="text-[13.5px] text-tinta-suave">Costuma levar de 12 a 15 minutos. Mantenha esta página aberta.</p>
                  </div>
                  <ol className="space-y-2 border-t border-linha pt-3">
                    {ETAPAS.map((etapa) => (
                      <li key={etapa.nome} className="flex gap-3 text-[14px]">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-linha-forte" aria-hidden="true" />
                        <span className="flex-1">{etapa.nome}</span>
                        <span className="text-tinta-suave">{etapa.media}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-[13.5px] font-semibold text-tinta-suave">Achados nos sinais vitais</h2>
                    {achados.length ? (
                      <ul className="mt-2 space-y-1.5">
                        {achados.map((a) => (
                          <li key={a.campo}>
                            <button
                              type="button"
                              onClick={() => irParaCampo(a.campo)}
                              className={`flex w-full items-baseline gap-2 rounded-[4px] border-l-4 px-3 py-2 text-left hover:brightness-[0.97] ${
                                a.avaliacao.nivel === 'critico' ? 'border-critico bg-critico-clara' : 'border-atencao bg-atencao-clara'
                              }`}
                            >
                              <span className="flex-1 text-[14px] font-semibold">{a.avaliacao.texto}</span>
                              <span className="text-[13.5px] tabular-nums text-tinta-suave">{a.valor}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[14px] text-tinta-suave">Nenhum valor fora da faixa até agora.</p>
                    )}
                  </div>
                  <p className="border-t border-linha pt-3 text-[13.5px] text-tinta-suave">
                    Ao registrar, o prontuário é salvo e a Nini gera o diagnóstico preditivo inicial para avaliação médica.
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-linha px-5 py-4">
              {resultado ? (
                <button type="button" onClick={novoRegistro} className="min-h-11 w-full rounded-[4px] border border-acao font-semibold text-acao hover:bg-acao-clara">
                  Registrar novo paciente
                </button>
              ) : (
                <>
                  <button
                    type="submit"
                    form="triagem"
                    disabled={carregando}
                    className="min-h-11 w-full rounded-[4px] bg-acao font-semibold text-white hover:bg-acao-escura disabled:bg-linha-forte"
                  >
                    {carregando ? 'Registrando…' : 'Registrar'}
                  </button>
                  <p className="mt-2 text-center text-[12.5px] text-tinta-suave">
                    {totalFaltando > 0 ? `${totalFaltando === 1 ? 'Falta 1 campo obrigatório' : `Faltam ${totalFaltando} campos obrigatórios`}. ` : ''}
                    Atalho: Ctrl + Enter
                  </p>
                </>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
