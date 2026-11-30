from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.backend.database.database import get_db
from app.backend.models.questionario import QuestionarioModels
from app.backend.models.crianca import CriancaModels
from app.backend.models.usuario import UsuarioModels
from app.backend.schemas.questionario import QuestionarioSchema
from app.backend.auth import get_responsavel_logado, exigir_dono_da_crianca

questionario = APIRouter()


def buscar_do_responsavel(db: Session, id: int, usuario: UsuarioModels) -> QuestionarioModels:
    """Acha o questionário e garante que ele é de uma criança do responsável logado."""
    encontrado = db.query(QuestionarioModels).filter(QuestionarioModels.id == id).first()
    if not encontrado or encontrado.crianca_id is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Questionário com ID {id} não encontrado"
        )
    exigir_dono_da_crianca(db, encontrado.crianca_id, usuario)
    return encontrado


def garantir_um_por_crianca(db: Session, crianca_id: int, ignorar_id=None) -> None:
    """Cada criança tem no máximo um questionário."""
    consulta = db.query(QuestionarioModels).filter(QuestionarioModels.crianca_id == crianca_id)
    if ignorar_id is not None:
        consulta = consulta.filter(QuestionarioModels.id != ignorar_id)
    if consulta.first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Esta criança já tem um questionário. Edite o que já existe."
        )


# --------------------------------------------------------
# Criar questionário (para uma criança do responsável logado)
@questionario.post("/")
async def criar_questionario(
    dados: QuestionarioSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    crianca_do_questionario = exigir_dono_da_crianca(db, dados.crianca_id, usuario_logado)
    garantir_um_por_crianca(db, dados.crianca_id)

    campos = dados.model_dump(exclude={"id"})
    novo_questionario = QuestionarioModels(
        **campos,
        nome=crianca_do_questionario.nome,
        idade=crianca_do_questionario.idade
    )
    db.add(novo_questionario)
    db.commit()
    db.refresh(novo_questionario)
    return novo_questionario


# --------------------------------------------------------
# Listar: só os questionários das crianças do responsável logado
@questionario.get("/listar")
async def listar_questionarios(
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    ids = [c.id for c in db.query(CriancaModels).filter(
        CriancaModels.responsavel_id == usuario_logado.id
    ).all()]
    if not ids:
        return []
    return db.query(QuestionarioModels).filter(
        QuestionarioModels.crianca_id.in_(ids)
    ).all()


# --------------------------------------------------------
# Buscar questionário por ID
@questionario.get("/{id}")
async def buscar_questionario(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    return buscar_do_responsavel(db, id, usuario_logado)


# --------------------------------------------------------
# Atualizar questionário
@questionario.put("/atualizar/{id}")
async def atualizar_questionario(
    id: int,
    dados: QuestionarioSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    questionario_atualizar = buscar_do_responsavel(db, id, usuario_logado)
    crianca_do_questionario = exigir_dono_da_crianca(db, dados.crianca_id, usuario_logado)
    garantir_um_por_crianca(db, dados.crianca_id, ignorar_id=id)

    for key, value in dados.model_dump(exclude={"id"}).items():
        setattr(questionario_atualizar, key, value)
    questionario_atualizar.nome = crianca_do_questionario.nome
    questionario_atualizar.idade = crianca_do_questionario.idade

    db.commit()
    db.refresh(questionario_atualizar)
    return questionario_atualizar


# --------------------------------------------------------
# Deletar questionário
@questionario.delete("/deletar/{id}")
async def deletar_questionario(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    questionario_deletar = buscar_do_responsavel(db, id, usuario_logado)
    db.delete(questionario_deletar)
    db.commit()
    return {"mensagem": "Questionário deletado com sucesso"}