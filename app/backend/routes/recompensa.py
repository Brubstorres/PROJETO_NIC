from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.backend.database.database import get_db
from app.backend.models.recompensa import RecompensaModels
from app.backend.models.crianca import CriancaModels
from app.backend.models.usuario import UsuarioModels
from app.backend.schemas.recompensa import RecompensaSchema
from app.backend.auth import get_responsavel_logado, exigir_dono_da_crianca
from app.backend.niveis import atualizar_conquistas, obter_ou_criar_progresso

recompensa = APIRouter()


def buscar_do_responsavel(db: Session, id: int, usuario: UsuarioModels) -> RecompensaModels:
    """Acha a recompensa e garante que ela é de uma criança do responsável logado."""
    encontrada = db.query(RecompensaModels).filter(RecompensaModels.id == id).first()
    if not encontrada or encontrada.crianca_id is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Recompensa com ID {id} não encontrada"
        )
    exigir_dono_da_crianca(db, encontrada.crianca_id, usuario)
    return encontrada


# --------------------------------------------------------
# Criar recompensa (sempre para uma criança do responsável)
@recompensa.post("/")
async def criar_recompensa(
    dados: RecompensaSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    exigir_dono_da_crianca(db, dados.crianca_id, usuario_logado)

    nova_recompensa = RecompensaModels(**dados.model_dump(exclude={"id"}))
    db.add(nova_recompensa)
    db.commit()
    db.refresh(nova_recompensa)

    # Se a criança já tem pontos suficientes, a recompensa já nasce conquistada
    atualizar_conquistas(db, dados.crianca_id)
    db.refresh(nova_recompensa)
    return nova_recompensa


# --------------------------------------------------------
# Listar: só as recompensas das crianças do responsável logado
@recompensa.get("/listar")
async def listar_recompensas(
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    ids = [c.id for c in db.query(CriancaModels).filter(
        CriancaModels.responsavel_id == usuario_logado.id
    ).all()]

    # Garante que as conquistas estão em dia antes de mostrar
    for crianca_id in ids:
        atualizar_conquistas(db, crianca_id)

    if not ids:
        return []
    return db.query(RecompensaModels).filter(
        RecompensaModels.crianca_id.in_(ids)
    ).order_by(RecompensaModels.pontos).all()


# --------------------------------------------------------
# Buscar recompensa por ID
@recompensa.get("/{id}")
async def buscar_recompensa(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    return buscar_do_responsavel(db, id, usuario_logado)


# --------------------------------------------------------
# Atualizar recompensa (nome, descrição, pontos, criança)
@recompensa.put("/atualizar/{id}")
async def atualizar_recompensa(
    id: int,
    dados: RecompensaSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    recompensa_atualizar = buscar_do_responsavel(db, id, usuario_logado)
    exigir_dono_da_crianca(db, dados.crianca_id, usuario_logado)

    # Se mudou de criança, a recompensa começa de novo para a nova criança
    if dados.crianca_id != recompensa_atualizar.crianca_id:
        recompensa_atualizar.status = "disponivel"
        recompensa_atualizar.entregue_em = None

    for key, value in dados.model_dump(exclude={"id"}).items():
        setattr(recompensa_atualizar, key, value)

    db.commit()
    atualizar_conquistas(db, dados.crianca_id)
    db.refresh(recompensa_atualizar)
    return recompensa_atualizar


# --------------------------------------------------------
# Confirmar entrega: só o responsável, e só depois de conquistada
@recompensa.post("/{id}/entregar")
async def entregar_recompensa(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    recompensa_entregar = buscar_do_responsavel(db, id, usuario_logado)

    if recompensa_entregar.status == "entregue":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Esta recompensa já foi entregue."
        )
    if recompensa_entregar.status != "conquistada":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A criança ainda não conquistou esta recompensa."
        )

    recompensa_entregar.status = "entregue"
    recompensa_entregar.entregue_em = datetime.now()

    progresso = obter_ou_criar_progresso(db, recompensa_entregar.crianca_id)
    progresso.recompensasResgatadas = (progresso.recompensasResgatadas or 0) + 1

    db.commit()
    db.refresh(recompensa_entregar)
    return recompensa_entregar


# --------------------------------------------------------
# Deletar recompensa
@recompensa.delete("/deletar/{id}")
async def deletar_recompensa(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    recompensa_deletar = buscar_do_responsavel(db, id, usuario_logado)
    db.delete(recompensa_deletar)
    db.commit()
    return {"mensagem": "Recompensa deletada com sucesso"}