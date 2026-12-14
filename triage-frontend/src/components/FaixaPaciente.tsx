import type { Formulario } from '../lib/formulario';
import { calcularIdade } from '../lib/achados';
import type { Situacao } from './Secao';
import { textoDaSituacao } from './Secao';

interface Props {
  form: Formulario;
  secoes: { id: string; titulo: string; situacao: Situacao }[];
}

const PONTO = {
  completo: 'bg-ok',
  faltando: 'border-2 border-linha-forte bg-white',
  opcional: 'border-2 border-linha bg-white',
  erro: 'bg-critico',
};

const formatarCpf = (cpf: string) =>
  cpf.length === 11 ? `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}` : cpf;

// Faixa de identificação, como no topo de um prontuário: se monta enquanto o registro é preenchido
export function FaixaPaciente({ form, secoes }: Props) {
  const idade = calcularIdade(form.data_de_nascimento);
  const alergias = form.alergias.split(',').map((a) => a.trim()).filter(Boolean);
  const nome = form.nome_social.trim() || form.nome_completo.trim();
  const marcas = [form.diabetes && 'Diabetes', form.grupo_de_risco && 'Grupo de risco', form.fumante && 'Fumante'].filter(Boolean) as string[];

  return (
    <aside aria-label="Paciente" className="space-y-5">
      <div>
        <p className={`text-[19px] font-semibold leading-tight ${nome ? '' : 'text-tinta-suave'}`}>{nome || 'Paciente sem nome'}</p>
        {form.nome_social.trim() && form.nome_completo.trim() && (
          <p className="text-[13px] text-tinta-suave">Registro civil: {form.nome_completo}</p>
        )}
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[14px]">
          <dt className="text-tinta-suave">Idade</dt>
          <dd className="tabular-nums">{idade !== null ? `${idade} anos` : '—'}</dd>
          <dt className="text-tinta-suave">Sexo</dt>
          <dd>{form.sexo_biologico}</dd>
          <dt className="text-tinta-suave">CPF</dt>
          <dd className="tabular-nums">{form.cpf ? formatarCpf(form.cpf) : '—'}</dd>
        </dl>
      </div>

      <div className={`rounded-[4px] px-3 py-2 text-[14px] ${alergias.length ? 'bg-critico-clara text-critico' : 'bg-moldura text-tinta-suave'}`}>
        <p className="font-semibold">{alergias.length ? 'Alergias' : 'Sem alergias registradas'}</p>
        {alergias.length > 0 && <p className="text-tinta">{alergias.join(', ')}</p>}
      </div>

      {marcas.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Condições marcadas">
          {marcas.map((m) => (
            <li key={m} className="rounded-[4px] border border-linha-forte px-2 py-0.5 text-[13px] font-medium">{m}</li>
          ))}
        </ul>
      )}

      <nav aria-label="Seções do registro" className="hidden border-t border-linha pt-4 lg:block">
        <ul className="space-y-0.5">
          {secoes.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="group flex items-center gap-2.5 rounded-[4px] px-2 py-1.5 hover:bg-moldura">
                <span className={`size-2.5 shrink-0 rounded-full ${PONTO[s.situacao.tipo]}`} aria-hidden="true" />
                <span className="flex-1 text-[14px] font-medium">{s.titulo}</span>
                <span className="sr-only">{textoDaSituacao(s.situacao)}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
