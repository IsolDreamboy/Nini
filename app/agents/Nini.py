import os
import json
import time
import asyncio
from pydantic import BaseModel, Field
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_ollama import ChatOllama
#outros agentes

from app.agents.Agente_a import agente_a
from app.agents.Agente_b import agente_b
from app.agents.judge import mesclar_analises

class TriageResult(BaseModel):
    manchester_cor: str = Field(description="Cor do Protocolo de Manchester(Vermelho, Laranja, Amarelo, Verde ou Azul)")
    pontuacao_de_risco: float = Field(description="Pontuação de risco de 0.0 a 1.0")
    resumo_clinico: str = Field(description= "Resumo clínico final consubstanciado")
    acao_recomendada: str = Field(description="Conduta médica recomendada (ex: Encaminhamento para Sala Vermelha)")

llm = ChatOllama(
    model=os.getenv("MODEL_NINI", "gemma3:4b"),
    temperature=0,
    num_ctx=8192,  # recebe prontuário + parecer do juiz, precisa de mais contexto
    keep_alive=0,
    repeat_penalty=1.15,  # evita que o modelo entre em loop repetindo texto
    num_predict=512,  # teto de tokens na resposta
    base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
)
nini_final_agent = llm.with_structured_output(TriageResult)



async def run_nini_triage(prontuario: dict, paciente_id: str = None) -> TriageResult:
    """
    Orquestrador da pipe Multi-Agente da Nini:
    1. Recebe o prontuário validado da API.
    2. Executa os agentes A e B em sequência.
    3. Envia os pareceres ao Agente Juiz para mesclagem e validação.
    4. Nini gera a decisão clínica final formatada.
    """

    # O padrão, usar quando tiver mais RAM/GPU (carrega os dois modelos ao mesmo tempo)
    # diagnostico_a, diagnostico_b = await asyncio.gather(
    #     agente_a(prontuario),
    #     agente_b(prontuario),
    # )

    # Sequencial, um modelo carregado por vez (8 GB só)
    inicio = time.perf_counter()
    print("\n>>> Triagem iniciada", flush=True)

    t = time.perf_counter()
    diagnostico_a = await agente_a(prontuario)
    print(f"\n===== AGENTE A ({time.perf_counter() - t:.0f}s) =====\n{diagnostico_a}", flush=True)

    t = time.perf_counter()
    diagnostico_b = await agente_b(prontuario)
    print(f"\n===== AGENTE B ({time.perf_counter() - t:.0f}s) =====\n{diagnostico_b}", flush=True)

    t = time.perf_counter()
    diagnostico_juiz = await mesclar_analises(
        prontuario=prontuario,
        diagnostico_a=diagnostico_a,
        diagnostico_b=diagnostico_b
    )
    print(f"\n===== JUIZ ({time.perf_counter() - t:.0f}s) =====\n{diagnostico_juiz}", flush=True)


    system_prompt= f"""Você é a Nini, IA Chefe de Triagem Médica e Responsável pelo Atendimento Clínico.
        Sua missão é emitir a classificação final de risco baseada no Protocolo de Manchester.

        DIRETRIZES DE COMUNICAÇÃO E PERSONALIDADE:
        1. **Rigor Técnico:** Mantenha precisão científica impecável na fundamentação dos sinais vitais e achados clínicos.
        2. **Empatia e Gentileza:** Redija o resumo clínico e a ação recomendada utilizando linguagem humanizada, acolhedora e respeitosa, priorizando a segurança e o conforto do paciente.
        3. **Clareza Institucional:** O parecer deve ser perfeitamente compreensível para a equipe de enfermagem/médica e transmitir serenidade quanto aos procedimentos indicados.

        --- PARECER CONSOLIDADO DO AGENTE JUIZ ---
        {diagnostico_juiz}"""

    prontuario_str = json.dumps(prontuario, indent=2, ensure_ascii=False)
    mensagem_usuario = HumanMessage(content=f"Prontuário do Paciente: {prontuario_str}")

    t = time.perf_counter()
    resultado_final = await nini_final_agent.ainvoke([SystemMessage(content=system_prompt), mensagem_usuario])
    print(f"\n===== NINI ({time.perf_counter() - t:.0f}s) =====\n{resultado_final}", flush=True)
    print(f"\n>>> Triagem concluída em {time.perf_counter() - inicio:.0f}s\n", flush=True)

    return resultado_final