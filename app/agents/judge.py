import json
import os

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_ollama import ChatOllama

# Modelo do juiz. Para trocar sem mexer no código, defina MODEL_JUIZ no .env
MODELO = os.getenv("MODEL_JUIZ", "gemma3:4b")

llm = ChatOllama(
    model=MODELO,
    temperature=0,
    num_ctx=8192,  # recebe prontuário + dois pareceres, precisa de mais contexto
    keep_alive="5m",  # mantém o gemma carregado para a Nini (ela usa o mesmo modelo e descarrega no fim)
    repeat_penalty=1.15,  # evita que o modelo entre em loop repetindo texto
    num_predict=1024,  # teto de tokens na resposta
    base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
)

SYSTEM_PROMPT = """Você é o Agente Juiz da Nini: coordena a junta de triagem.
Você recebe o prontuário do paciente e dois pareceres independentes, gerados por modelos diferentes:
- Agente A: lente fisiológica (sinais vitais).
- Agente B: lente clínica (sintomas e histórico).
Os dois seguem o mesmo formato, para você comparar item a item. Sua decisão não é final: ela vai para a Nini, que classifica o risco pelo Protocolo de Manchester, e depois para um médico humano, que avalia e valida.

COMO JULGAR
- Compare hipótese principal, diferenciais, gravidade e sinais de alarme dos dois agentes.
- Onde concordarem, isso reforça a hipótese. Onde discordarem, decida com base nos dados do prontuário e explique por quê. Se os dados não bastarem para decidir, diga isso e mantenha as duas hipóteses em aberto.
- Confira se algum agente citou dado que não está no prontuário. Se citou, descarte esse ponto e aponte o erro.
- O campo "dados_calculados_pelo_sistema" foi calculado pelo sistema e está correto: use a idade e os alertas de sinais vitais de lá, sem recalcular. Todo valor que aparece nesses alertas está no prontuário; não o descarte como dado inventado.
- Não prescreva tratamento (medicamentos, doses, insulina, broncodilatadores, procedimentos terapêuticos). Isso é decisão do médico. Na orientação para a Nini, fale só de prioridade, exames iniciais e monitoramento.
- Se houver dúvida sobre a gravidade, fique com a mais alta (segurança do paciente em primeiro lugar).
- Responda em português.

FORMATO OBRIGATÓRIO DA RESPOSTA (use exatamente estes títulos, nesta ordem):
1. CONCORDÂNCIA ENTRE OS AGENTES: Total, Parcial ou Divergente, em uma frase.
2. DIAGNÓSTICO CONSOLIDADO: hipótese principal e diferenciais que continuam em aberto.
3. ARBITRAGEM: cada ponto de divergência e como foi resolvido.
4. ERROS OU DADOS INVENTADOS: o que foi descartado de cada agente, ou "nenhum".
5. GRAVIDADE CONSOLIDADA: Baixa, Moderada, Alta ou Crítica, com justificativa e sinais de alarme.
6. ORIENTAÇÃO PARA A NINI: pontos-chave para a escolha da cor no Protocolo de Manchester.
7. PONTOS PARA O MÉDICO VERIFICAR: o que o médico deve confirmar antes de validar.
8. CONFIANÇA DA JUNTA: Baixa, Média ou Alta."""


async def mesclar_analises(prontuario: dict, diagnostico_a: str, diagnostico_b: str) -> str:
    """
    Agente Juiz: compara os pareceres independentes dos Agentes A e B,
    arbitra divergências e consolida o parecer que segue para a Nini e para o médico.
    """
    prontuario_str = json.dumps(prontuario, indent=2, ensure_ascii=False)

    conteudo_analise = f"""
--- PRONTUÁRIO DO PACIENTE ---
{prontuario_str}

--- PARECER DO AGENTE A (SINAIS VITAIS / FISIOLOGIA) ---
{diagnostico_a}

--- PARECER DO AGENTE B (SINTOMAS E HISTÓRICO) ---
{diagnostico_b}
"""

    messages = [
        SystemMessage(content=SYSTEM_PROMPT),
        HumanMessage(content=conteudo_analise),
    ]

    response = await llm.ainvoke(messages)
    return response.content
