import type { Achado } from '../lib/achados';
import { irParaCampo } from '../lib/achados';
import { ETIQUETA_DA_COR } from '../lib/manchester';
import type { ResultadoTriagem } from '../lib/tipos';

interface Props {
  resultado: ResultadoTriagem;
  achados: Achado[];
}

// Separa a nota do piso de segurança (adicionada pelo backend) do texto da conduta
function separarNotaDoPiso(acao: string) {
  const inicio = acao.indexOf('[Cor elevada');
  if (inicio === -1) return { conduta: acao, nota: null };
  return {
    conduta: acao.slice(0, inicio).trim(),
    nota: acao.slice(inicio).replace(/^\[|\]$/g, '').trim(),
  };
}

// Parecer da Nini no painel lateral. Cada achado leva ao campo de onde veio.
export function Resultado({ resultado, achados }: Props) {
  const { manchester_cor, pontuacao_de_risco, resumo_clinico, acao_recomendada } = resultado.triage_result;
  const { conduta, nota } = separarNotaDoPiso(acao_recomendada);
  const risco = Math.round(pontuacao_de_risco * 100);

  return (
    <section aria-labelledby="titulo-parecer" className="space-y-5">
      <div>
        <p className="text-[13px] font-semibold text-ok">Paciente registrado</p>
        <h2 id="titulo-parecer" className="mt-0.5 text-[19px] font-semibold">Diagnóstico preditivo inicial</h2>
        <p className="text-[13.5px] text-tinta-suave">Para avaliação médica.</p>
      </div>

      <div className="flex items-stretch gap-3">
        <div className={`flex min-w-28 flex-col justify-center rounded-[4px] px-3 py-2 ${ETIQUETA_DA_COR[manchester_cor]}`}>
          <span className="text-[12px] font-semibold opacity-85">Classificação</span>
          <strong className="text-[22px] leading-tight">{manchester_cor}</strong>
        </div>
        <div className="flex flex-1 flex-col justify-center rounded-[4px] border border-linha px-3 py-2">
          <span className="text-[12px] font-semibold text-tinta-suave">Risco estimado</span>
          <strong className="text-[22px] leading-tight tabular-nums">{risco}%</strong>
          <span className="mt-1 h-1.5 overflow-hidden rounded-full bg-moldura" aria-hidden="true">
            <span className="block h-full bg-tinta" style={{ width: `${risco}%` }} />
          </span>
        </div>
      </div>

      {nota && (
        <div className="rounded-[4px] border-l-4 border-atencao bg-atencao-clara px-3 py-2.5 text-[14px]">
          <p className="font-semibold">Piso de segurança aplicado</p>
          <p>{nota}</p>
        </div>
      )}

      <div>
        <h3 className="text-[13.5px] font-semibold text-tinta-suave">Hipótese</h3>
        <p className="mt-1 whitespace-pre-line">{resumo_clinico}</p>
      </div>

      <div>
        <h3 className="text-[13.5px] font-semibold text-tinta-suave">Conduta sugerida</h3>
        <p className="mt-1 whitespace-pre-line">{conduta}</p>
      </div>

      {achados.length > 0 && (
        <div>
          <h3 className="text-[13.5px] font-semibold text-tinta-suave">Considerou os achados</h3>
          <ul className="mt-1.5 space-y-1">
            {achados.map((a) => (
              <li key={a.campo}>
                <button type="button" onClick={() => irParaCampo(a.campo)} className="text-left text-[14px] text-acao underline decoration-acao/40 underline-offset-2 hover:decoration-acao">
                  {a.avaliacao.texto}: {a.rotulo.toLowerCase()} {a.valor}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="border-t border-linha pt-3 text-[13px] text-tinta-suave">
        Gerado pela Nini como apoio. A avaliação e a decisão final são do médico. Registro nº{' '}
        <span className="break-all">{resultado.paciente_id}</span>
      </p>
    </section>
  );
}
