from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.backend.database.database import get_db
from app.backend.models.progresso import ProgressoModels
from app.backend.models.crianca import CriancaModels
from app.backend.models.usuario import UsuarioModels
from app.backend.schemas.progresso import ProgressoSchema
from app.backend.auth import get_usuario_logado, exigir_dono_da_crianca

progresso = APIRouter()


def buscar_progresso_do_usuario(db: Session, id: int, usuario: UsuarioModels) -> ProgressoModels:
    """Busca o progresso e confirma que a criança dele é do responsável logado."""
    encontrado = db.query(ProgressoModels).filter(ProgressoModels.id == id).first()
    if not encontrado:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Progresso com ID {id} não encontrado"
        )
    exigir_dono_da_crianca(db, encontrado.crianca_id, usuario)
    return encontrado


# Criar progresso (se a criança já tem um, atualiza o existente)
@progresso.post("/")
async def criar_progresso(
    dados: ProgressoSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_usuario_logado)
):
    exigir_dono_da_crianca(db, dados.crianca_id, usuario_logado)

    existente = db.query(ProgressoModels).filter(
        ProgressoModels.crianca_id == dados.crianca_id
    ).first()

    if existente:
        for key, value in dados.model_dump(exclude={"id"}).items():
            setattr(existente, key, value)
        db.commit()
        db.refresh(existente)
        return existente

    novo_progresso = ProgressoModels(**dados.model_dump(exclude={"id"}))
    db.add(novo_progresso)
    db.commit()
    db.refresh(novo_progresso)
    return novo_progresso


# Listar: só o progresso das crianças do responsável logado
@progresso.get("/listar")
async def listar_progresso(
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_usuario_logado)
):
    return db.query(ProgressoModels).join(
        CriancaModels, CriancaModels.id == ProgressoModels.crianca_id
    ).filter(
        CriancaModels.responsavel_id == usuario_logado.id
    ).all()


# Buscar progresso por ID
@progresso.get("/{id}")
async def buscar_progresso(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_usuario_logado)
):
    return buscar_progresso_do_usuario(db, id, usuario_logado)


# Atualizar progresso
@progresso.put("/atualizar/{id}")
async def atualizar_progresso(
    id: int,
    dados: ProgressoSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_usuario_logado)
):
    progresso_atualizar = buscar_progresso_do_usuario(db, id, usuario_logado)
    exigir_dono_da_crianca(db, dados.crianca_id, usuario_logado)

    for key, value in dados.model_dump(exclude={"id"}).items():
        setattr(progresso_atualizar, key, value)

    db.commit()
    db.refresh(progresso_atualizar)
    return progresso_atualizar


# Deletar progresso
@progresso.delete("/deletar/{id}")
async def deletar_progresso(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_usuario_logado)
):
    progresso_deletar = buscar_progresso_do_usuario(db, id, usuario_logado)
    db.delete(progresso_deletar)
    db.commit()
    return {"mensagem": "Progresso deletado com sucesso"}