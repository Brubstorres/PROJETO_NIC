from sqlalchemy.orm import Session

from app.backend.models.progresso import ProgressoModels
from app.backend.models.nivel_crianca import NivelCriancaModels
from app.backend.models.recompensa import RecompensaModels

# Regras dos níveis (o servidor é quem decide, não o navegador)
NIVEIS = [
    {"nivel": 1, "titulo": "Reconhecendo Emoções",  "pontos_minimos": 0,   "pontos_acerto": 10},
    {"nivel": 2, "titulo": "Cores e Formas",        "pontos_minimos": 20,  "pontos_acerto": 15},
    {"nivel": 3, "titulo": "Sons e Animais",        "pontos_minimos": 50,  "pontos_acerto": 15},
    {"nivel": 4, "titulo": "Letras e Alfabeto",     "pontos_minimos": 80,  "pontos_acerto": 20},
    {"nivel": 5, "titulo": "Palavrinhas Mágicas",   "pontos_minimos": 120, "pontos_acerto": 20},
    {"nivel": 6, "titulo": "Números e Contagem",    "pontos_minimos": 160, "pontos_acerto": 20},
    {"nivel": 7, "titulo": "Minha Rotina Diária",   "pontos_minimos": 200, "pontos_acerto": 25},
]


def obter_ou_criar_progresso(db: Session, crianca_id: int) -> ProgressoModels:
    """Cada criança tem UMA linha de progresso. Se ainda não existe, cria."""
    progresso = db.query(ProgressoModels).filter(
        ProgressoModels.crianca_id == crianca_id
    ).first()
    if not progresso:
        progresso = ProgressoModels(
            crianca_id=crianca_id,
            atividadesRealizadas=0,
            totalPontos=0,
            recompensasResgatadas=0
        )
        db.add(progresso)
        db.commit()
        db.refresh(progresso)
    return progresso


def atualizar_conquistas(db: Session, crianca_id: int) -> None:
    """Marca como "conquistada" toda recompensa disponível cujos pontos já foram atingidos.
    Recompensa conquistada ou entregue nunca volta para "disponível" sozinha."""
    progresso = obter_ou_criar_progresso(db, crianca_id)
    pontos = progresso.totalPontos or 0

    pendentes = db.query(RecompensaModels).filter(
        RecompensaModels.crianca_id == crianca_id,
        RecompensaModels.status == "disponivel",
        RecompensaModels.pontos <= pontos
    ).all()

    for r in pendentes:
        r.status = "conquistada"
    if pendentes:
        db.commit()


def nivel_por_pontos(pontos: int) -> int:
    atual = 1
    for n in NIVEIS:
        if pontos >= n["pontos_minimos"]:
            atual = n["nivel"]
    return atual


def montar_estado(db: Session, crianca) -> dict:
    """Tudo o que os painéis precisam saber, vindo do banco."""
    progresso = obter_ou_criar_progresso(db, crianca.id)
    pontos = progresso.totalPontos or 0

    # Ajustes feitos pelo responsável: {nível: modo}
    ajustes = {
        a.nivel: a.modo
        for a in db.query(NivelCriancaModels).filter(
            NivelCriancaModels.crianca_id == crianca.id
        ).all()
    }

    niveis = []
    for n in NIVEIS:
        modo = ajustes.get(n["nivel"], "automatico")
        por_pontos = pontos >= n["pontos_minimos"]

        if modo == "liberado":
            liberado = True
        elif modo == "bloqueado":
            liberado = False
        else:
            liberado = por_pontos

        niveis.append({
            "nivel": n["nivel"],
            "titulo": n["titulo"],
            "pontos_minimos": n["pontos_minimos"],
            "modo": modo,
            "liberado": liberado,
        })

    return {
        "crianca": {"id": crianca.id, "nome": crianca.nome},
        "pontos": pontos,
        "atividades_realizadas": progresso.atividadesRealizadas or 0,
        "nivel_atual": nivel_por_pontos(pontos),   # nível "natural", só pelos pontos
        "niveis": niveis,
    }