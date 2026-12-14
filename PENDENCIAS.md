# Pendências da Nini

Pontos levantados durante a revisão, para revisitar depois que o pipeline estiver rodando.

## API (`app/api/v1/triage.py`)
- [ ] `paciente_id` / `id_temp` não são usados no `run_nini_triage`, e o `id_temp` não tem relação com o `id` gerado pelo banco. Tirar ou usar em log.
- [ ] Tirar dados identificadores (nome, nome social, CPF, RG, e-mail, telefone) antes de mandar o prontuário para os agentes. Não ajudam no diagnóstico e reduzem exposição de dado pessoal (LGPD).

## Banco (`app/db/models.py`)
- [x] `cpf` está `unique=True` na tabela de triagens: o mesmo paciente não consegue ser triado duas vezes (dá erro 500).
- [ ] Salvar os pareceres do Agente A, do Agente B e do juiz, para o médico ver o raciocínio quando for validar.
- [x] Criar colunas para `pontuacao_de_risco` e `acao_recomendada` (vêm no `TriageResult`, mas hoje não são salvas no banco).
- [ ] Usar Alembic para migrações: o `create_all` só cria tabelas novas, não adiciona nem altera colunas de tabelas que já existem.
- [ ] Separar paciente e triagem em duas tabelas (`pacientes` e `triagens`): hoje cada triagem repete todos os dados cadastrais do paciente.

## Agentes (`app/agents/`)
- [ ] Variável no `.env` (ex.: `AGENTES_EM_PARALELO=true`) para escolher entre rodar A e B em paralelo ou em sequência, sem mexer no código.
- [ ] `Nini.py`: colocar `\n` depois de "Prontuário do Paciente:" (igual aos outros agentes).
- [ ] Prompt da Nini: não tem os critérios do Protocolo de Manchester e se apresenta como "Responsável pelo Atendimento Clínico". Ajustar para deixar claro que quem decide é o médico.
- [ ] Regras fixas do Manchester como piso de segurança (ex.: saturação abaixo de 90 não pode sair verde).
- [ ] `TriageResult.pontuacao_de_risco` aceita qualquer número: no 1º teste veio `4` (deveria ser 0.0 a 1.0). Usar `Field(ge=0, le=1)`.
- [ ] Calcular a idade no código e mandar pronta para os agentes: no 1º teste a Nini disse 65 anos para quem nasceu em 1958 (são 68).
- [ ] Checar coerência entre cor e conduta: no 1º teste saiu "Amarelo" com "admissão imediata em UTI".
- [ ] Pré-calcular no código os alertas de sinais vitais (ex.: "SpO2 91% → BAIXA", "FC 112 → ALTA") e mandar prontos para os agentes. No 1º teste o Agente A chamou glicemia 210 de "hipoglicêmica" e o juiz disse que a FC 112 não estava no prontuário (estava).
- [ ] Juiz inverteu a regra de segurança: escolheu a gravidade MENOR (Moderada) e chamou de "conservadora". Reforça que o piso de Manchester tem que ser regra em código, não instrução no prompt.
- [ ] Prompt da Nini: triagem não prescreve tratamento. No 2º teste ela recomendou antibiótico e vasopressor; limitar a conduta a prioridade, exames iniciais e pontos para o médico.
- [ ] Juiz atribui frases ao agente errado e "descarta" dado que está no prontuário (2º teste: dor torácica). Exigir que ele cite o trecho exato do agente quando apontar erro.
- [ ] Juiz não percebeu alucinação do Agente B ("hidrops ganglionar", "adolescente depressiva mental"). Considerar uma checagem simples em código: termos do parecer que não aparecem em nenhum lugar do prontuário.
- [ ] Treinar / refinar os modelos de cada agente (nomes já configuráveis pelo `.env`: `MODEL_AGENTE_A`, `MODEL_AGENTE_B`, `MODEL_JUIZ`, `MODEL_NINI`).
- [ ] Testar modelos com raciocínio explícito (ex.: `qwen3`, `deepseek-r1`) quando tiver máquina melhor, para o médico ver o "pensamento" de cada agente.
- [ ] Trocar os `print` de acompanhamento por `logging` (com nível e horário), para dar para ligar/desligar sem mexer no código.

## Limpeza
- [x] Usuário e senha do banco estão fixos no `connection.py` e no `docker-compose.yml`: mover para o `.env`.
- [x] Dependências sem uso no `pyproject.toml`: `langchain-google-genai`, `langchain-groq`, `langchain-openai`, `docker`; e dois drivers do Postgres (`psycopg2-binary` e `psycopg`), sendo que só o `psycopg` (v3) é usado.
- [x] `package.json` na raiz com dependências do front (Tailwind, React Query, axios): elas pertencem ao `triage-frontend/`.
- [x] Arquivos vazios: `schemas/medical_schemas.py`, `app/core_ia/model_loader.py`; pasta `src/nini` (fora do git).
- [x] Existem dois `main.py` (raiz e `app/main.py`). Decidir qual fica.
- [x] `app/services/triage_engine.py` (versão antiga com Gemini) não é mais usado. Apagar ou arquivar.
- [x] `app/config/settings.py` exige `GEMINI_API_KEY` e `GROQ_API_KEY`. Se Gemini/Groq não forem mais usados, simplificar.
- [x] `app/core_ia/train.py`: erro de sintaxe em `torch.cuda.is.available()` (o certo é `torch.cuda.is_available()`). E o treino atual (DistilBERT no PubMedQA, sim/não/talvez) não serve para diagnóstico. Rever a abordagem.

## Front (`triage-frontend`)
- [x] Front reorganizado (lib/ e components/), design novo (escala de Manchester, sinais vitais com leitura na hora), cronômetro durante a triagem, botão de paciente de exemplo, erros 422 no campo certo, e-mail opcional (sem o `paciente@exemplo.com` falso).
- [ ] A prévia dos alertas no front (`src/lib/sinaisVitais.ts`) repete as faixas de `app/services/sinais_vitais.py`: manter as duas iguais (ou expor as faixas por um endpoint).
- [ ] A fonte (Atkinson Hyperlegible Next) vem do Google Fonts: sem internet cai na fonte do sistema. Para uso offline na ambulância, servir a fonte localmente.
- [x] Validação dos campos no formulário, com as mesmas regras do `Prontuario` (CPF com 11 dígitos, PA no formato `120/80`, saturação 0–100, temperatura 30–45...), e mostrar os erros 422 da API no campo certo.
- [ ] Áudio na ambulância: gravar no navegador (MediaRecorder) → endpoint `/api/v1/transcrever` → transcrição local com Whisper (`faster-whisper`, sem mandar áudio para fora) → texto vai para sintomas/relato. Depois: LLM extrai campos estruturados da transcrição e o socorrista confirma antes de enviar.
- [ ] Áudio é dado de saúde (LGPD): consentimento, por quanto tempo guardar o arquivo (ou apagar logo após transcrever) e quem acessa.
- [ ] Layout para tablet/celular (uso dentro da ambulância) e funcionamento com internet ruim.
- [x] `package.json` do front estava sem `react`, `vite`, `typescript` etc. (só funcionava pelo `node_modules` local). Corrigido; `npm run build` passa.
- [x] O front chama `localhost:8019`: subir a API com `--port 8019` (como no README) ou ler a URL de uma variável do Vite (`VITE_API_URL`).
- [x] `src/types/triage.ts` tem tipos antigos (`nivelDeUrgencia`, `pontoDeRisco`...) que não batem com a API atual.
- [ ] Tela de validação do médico (ver os pareceres e aprovar ou corrigir a classificação).

## Desempenho
- Tempos do 1º teste completo (CPU, 8 GB): Agente A 190s · Agente B 107s · Juiz 270s · Nini 161s · total 728s.
- Tempos do 2º teste (com alertas e idade calculados): Agente A 200s · Agente B 158s · Juiz 314s · Nini 173s · total 845s.
- Tempos do 3º teste (juiz com keep_alive 5m, Nini sem prescrição): Agente A 185s · Agente B 149s · Juiz 289s · Nini 145s · total 768s. Pareceres de A, B e juiz idênticos ao 2º teste (temperature=0 → determinístico).
- [ ] Um teste só não diz se melhorou: com o prompt um pouco diferente, o Agente B foi o melhor no 1º teste e alucinou no 2º. Comparar sempre no conjunto de avaliação.
- [ ] Mandar para o juiz um resumo do prontuário (sinais vitais + sintomas + histórico) em vez do JSON inteiro: ele é a etapa mais lenta.
- [ ] Juiz e Nini usam o mesmo modelo (`gemma3:4b`): no `judge.py` trocar `keep_alive=0` por `keep_alive="5m"` (a Nini continua com `0`, e os dois precisam manter o mesmo `num_ctx`). Ganho esperado: só o tempo de carregar o modelo (~10–30 s).
- [ ] Modelo do Agente A: `phi4-mini` testado em 10/12 (inventou termos, misturou inglês) → voltou para `llama3.2:3b`. Reavaliar candidatos só com o conjunto de avaliação.
- Lição (10/12): 3 regras extras nos prompts de A/B deixaram o Agente B pior (perdeu o diagnóstico de pneumonia). Modelo pequeno + prompt longo = mais confusão. Mudar uma coisa por vez e medir.
- [x] Limitar o tamanho da resposta de cada agente (`num_predict` no `ChatOllama`).
- [ ] Mandar o prontuário mais enxuto para os modelos (`json.dumps` sem `indent=2`, sem dados pessoais).
- [ ] Processar a triagem em segundo plano: a API devolve um ID na hora e o front consulta o resultado depois, em vez de a requisição ficar minutos esperando.

## Documentação
- [ ] README completo: o que é a Nini, arquitetura (A → B → juiz → Nini → médico), pré-requisitos (Docker, uv, Ollama + `ollama pull` dos 3 modelos), como rodar API e front, e limitações.
- [ ] Mensagens de commit descritivas (evitar "fg", "Alters", "Alterações cruciais").

## Testes
- [ ] Testes automatizados (pytest): validação do `Prontuario`, cálculo do IMC, regras de piso do Manchester, e a API com os agentes simulados (sem chamar o Ollama).
- [ ] README: seção "Como acompanhar uma triagem" (logs de cada agente no terminal) e tempos medidos por etapa.

## Treino e avaliação dos modelos
- [ ] Montar um conjunto de avaliação: 20 a 30 casos de prontuário com cor de Manchester e hipótese esperadas, validados pelo sócio biomédico. Rodar antes e depois de cada mudança para medir se melhorou.
- [ ] RAG com o Protocolo de Manchester e diretrizes clínicas usando o pgvector (a imagem do Docker já é `pgvector/pgvector`).
- [ ] Fine-tuning (QLoRA) só depois do conjunto de avaliação: com casos de triagem no formato prontuário → parecer → cor, em português, revisados pelo sócio. Precisa de GPU (ex.: Colab ou Kaggle), exportando para GGUF no Ollama.
- [ ] Fase 7 — Rede em PyTorch (roda em CPU): treinar com o dataset público de triagem da Yale (sinais vitais, idade, queixa → nível ESI) e comparar com os LLMs da Nini no conjunto de avaliação. Conferir a licença do dataset antes de usar no produto; ESI ≠ Manchester (mapear e documentar).
- [ ] Fase 8 — Fine-tuning QLoRA (GPU grátis no Kaggle/Colab): transformar linhas do dataset em texto de prontuário → nível, treinar qwen ou llama, exportar para o Ollama e medir de novo.

## Arquitetura
- [ ] Decidir o LangGraph: migrar o fluxo A → B → juiz → Nini → médico para um grafo (com pausa para aprovação do médico) ou assumir o código atual (funções `async` em sequência) e tirar o LangGraph do plano/README.

## Projeto 2 (detector de frustração)
- [ ] Ligar o `triage-frontend` à API atual (porta e tipos) — pré-requisito para gravar sessões e detectar frustração.

