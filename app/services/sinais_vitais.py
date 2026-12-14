from datetime import date

def calcular_idade(data_nascimento: str) -> int:
    nascimento = date.fromisoformat(data_nascimento)
    hoje = date.today()

    aniversario = (hoje.month, hoje.day) < (nascimento.month, nascimento.day)

    return hoje.year - nascimento.year - aniversario


def avaliar_sinais_vitais(sinais_vitais: dict) -> list[str]:
    alertas = []

    # Frequência cardíaca
    fc = sinais_vitais["frequencia_cardiaca"]
    if fc > 130:
        alertas.append(f"FC {fc} bpm: MUITO ALTA (taquicardia importante)")
    elif fc > 100:
        alertas.append(f"FC {fc} bpm: ALTA (taquicardia)")
    elif fc < 50:
        alertas.append(f"FC {fc} bpm: BAIXA (bradicardia)")

    # Pressão arterial (vem como texto "sistólica/diastólica")
    pa = sinais_vitais["pressao_arterial"]
    sistolica, diastolica = (int(valor) for valor in pa.split("/"))
    if sistolica >= 180:
        alertas.append(f"PA {pa} mmHg: MUITO ALTA (crise hipertensiva)")
    elif sistolica >= 140:
        alertas.append(f"PA {pa} mmHg: ALTA (hipertensão)")
    elif sistolica < 90:
        alertas.append(f"PA {pa} mmHg: BAIXA (hipotensão)")

    # Saturação de oxigênio (o perigo é baixar)
    spo2 = sinais_vitais["saturacao_de_oxigenio"]
    if spo2 < 90:
        alertas.append(f"SpO2 {spo2}%: MUITO BAIXA (hipoxemia importante)")
    elif spo2 < 95:
        alertas.append(f"SpO2 {spo2}%: BAIXA")

    # Temperatura
    temp = sinais_vitais["temperatura_corporal"]
    if temp >= 39:
        alertas.append(f"Temperatura {temp} °C: MUITO ALTA (febre alta)")
    elif temp >= 37.8:
        alertas.append(f"Temperatura {temp} °C: ALTA (febre)")
    elif temp < 35:
        alertas.append(f"Temperatura {temp} °C: BAIXA (hipotermia)")

    # Glicemia
    glicemia = sinais_vitais["glicemia"]
    if glicemia > 300:
        alertas.append(f"Glicemia {glicemia} mg/dL: MUITO ALTA")
    elif glicemia > 180:
        alertas.append(f"Glicemia {glicemia} mg/dL: ALTA (hiperglicemia)")
    elif glicemia < 70:
        alertas.append(f"Glicemia {glicemia} mg/dL: BAIXA (hipoglicemia)")

    return alertas


# Ordem de gravidade das cores do Protocolo de Manchester (da menos para a mais grave)
CORES_MANCHESTER = ["Azul", "Verde", "Amarelo", "Laranja", "Vermelho"]


def piso_manchester(alertas: list[str]) -> str | None:
    """
    Cor mínima que os sinais vitais exigem. A IA pode subir a cor, nunca descer abaixo deste piso.
    PROVISÓRIO: regra simples baseada nos alertas, a validar com o sócio biomédico.
    """
    if any("MUITO" in alerta for alerta in alertas):
        return "Laranja"
    if alertas:
        return "Amarelo"
    return None


def aplicar_piso(cor_ia: str, alertas: list[str]) -> tuple[str, bool]:
    """Devolve a cor final e se o piso precisou subir a cor da IA."""
    piso = piso_manchester(alertas)
    # Normaliza a resposta da IA ("vermelho", "Cor: Laranja"...) para uma das 5 cores
    cor = next((c for c in CORES_MANCHESTER if c.lower() in cor_ia.lower()), None)

    if piso is None:
        return (cor or cor_ia), False
    if cor is None or CORES_MANCHESTER.index(cor) < CORES_MANCHESTER.index(piso):
        return piso, True
    return cor, False


if __name__ == "__main__":

    exemplo = {
        "frequencia_cardiaca": 112,
        "pressao_arterial": "100/60",
        "saturacao_de_oxigenio": 91,
        "temperatura_corporal": 38.7,
        "glicemia": 210,
    }
    alertas = avaliar_sinais_vitais(exemplo)
    for alerta in alertas:
        print(alerta)

    print(piso_manchester(alertas))            # esperado: Amarelo
    print(aplicar_piso("Verde", alertas))      # esperado: ('Amarelo', True)
    print(aplicar_piso("vermelho", alertas))   # esperado: ('Vermelho', False)
 