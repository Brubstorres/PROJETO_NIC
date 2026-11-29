from sqlalchemy.orm import Session

from app.backend.models.progresso import ProgressoModels

# Regras dos níveis (o servidor é quem decide, não o navegador)
NIVEIS = [
    {"nivel": 1, "pontos_minimos": 0,   "pontos_acerto": 10},
    {"nivel": 2, "pontos_minimos": 20,  "pontos_acerto": 15},
    {"nivel": 3, "pontos_minimos": 50,  "pontos_acerto": 15},
    {"nivel": 4, "pontos_minimos": 80,  "pontos_acerto": 20},
    {"nivel": 5, "pontos_minimos": 120, "pontos_acerto": 20},
    {"nivel": 6, "pontos_minimos": 160, "pontos_acerto": 20},
    {"nivel": 7, "pontos_minimos": 200, "pontos_acerto": 25},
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


def nivel_por_pontos(pontos: int) -> int:
    atual = 1
    for n in NIVEIS:
        if pontos >= n["pontos_minimos"]:
            atual = n["nivel"]
    return atual


def montar_estado(db: Session, crianca) -> dict:
    """Tudo o que o painel da criança precisa saber, vindo do banco."""
    progresso = obter_ou_criar_progresso(db, crianca.id)
    pontos = progresso.totalPontos or 0
    atual = nivel_por_pontos(pontos)

    return {
        "crianca": {"id": crianca.id, "nome": crianca.nome},
        "pontos": pontos,
        "atividades_realizadas": progresso.atividadesRealizadas or 0,
        "nivel_atual": atual,
        "niveis": [
            {
                "nivel": n["nivel"],
                "pontos_minimos": n["pontos_minimos"],
                "liberado": atual >= n["nivel"]
            }
            for n in NIVEIS
        ],
    }