from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.backend.database import get_db
from app.backend.schemas.crianca import CriancaSchema, AcertoSchema, NivelModoSchema
from app.backend.models.crianca import CriancaModels
from app.backend.models.usuario import UsuarioModels
from app.backend.models.progresso import ProgressoModels
from app.backend.models.nivel_crianca import NivelCriancaModels
from app.backend.models.recompensa import RecompensaModels
from app.backend.auth import get_usuario_logado, get_responsavel_logado, exigir_dono_da_crianca
from app.backend.niveis import NIVEIS, montar_estado, obter_ou_criar_progresso, atualizar_conquistas

crianca = APIRouter()


# Criar criança (sempre vinculada ao responsável logado)
@crianca.post("/")
async def criar_crianca(
    dados: CriancaSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    campos = dados.model_dump(exclude={"id", "responsavel_id"})
    nova_crianca = CriancaModels(**campos, responsavel_id=usuario_logado.id)
    db.add(nova_crianca)
    db.commit()
    db.refresh(nova_crianca)
    return nova_crianca


# Listar: só as crianças do responsável logado
@crianca.get("/")
async def listar_criancas(
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_usuario_logado)
):
    return db.query(CriancaModels).filter(
        CriancaModels.responsavel_id == usuario_logado.id
    ).all()


# Buscar criança por ID
@crianca.get("/{id}")
async def buscar_crianca(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    return exigir_dono_da_crianca(db, id, usuario_logado)


# Atualizar criança
@crianca.put("/atualizar/{id}")
async def atualizar_crianca(
    id: int,
    dados: CriancaSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    crianca_atualizar = exigir_dono_da_crianca(db, id, usuario_logado)
    for key, value in dados.model_dump(exclude={"id", "responsavel_id"}).items():
        setattr(crianca_atualizar, key, value)
    db.commit()
    db.refresh(crianca_atualizar)
    return crianca_atualizar


# Deletar criança (apaga também o progresso, os ajustes de nível e as recompensas dela)
@crianca.delete("/deletar/{id}")
async def deletar_crianca(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    crianca_deletar = exigir_dono_da_crianca(db, id, usuario_logado)
    db.query(ProgressoModels).filter(ProgressoModels.crianca_id == id).delete()
    db.query(NivelCriancaModels).filter(NivelCriancaModels.crianca_id == id).delete()
    db.query(RecompensaModels).filter(RecompensaModels.crianca_id == id).delete()
    db.delete(crianca_deletar)
    db.commit()
    return {"mensagem": "Crianca deletada com sucesso"}


# Estado da criança (pontos, nível, níveis liberados) - usado pelos dois painéis
@crianca.get("/{id}/estado")
async def estado_da_crianca(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_usuario_logado)
):
    crianca_encontrada = exigir_dono_da_crianca(db, id, usuario_logado)
    return montar_estado(db, crianca_encontrada)


# Registrar um acerto: o SERVIDOR decide quantos pontos valem
@crianca.post("/{id}/acerto")
async def registrar_acerto(
    id: int,
    dados: AcertoSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_usuario_logado)
):
    crianca_encontrada = exigir_dono_da_crianca(db, id, usuario_logado)

    config = next((n for n in NIVEIS if n["nivel"] == dados.nivel), None)
    if not config:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nível inválido."
        )

    estado = montar_estado(db, crianca_encontrada)
    nivel_info = next(n for n in estado["niveis"] if n["nivel"] == dados.nivel)
    if not nivel_info["liberado"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Este nível ainda não está liberado."
        )

    progresso = obter_ou_criar_progresso(db, crianca_encontrada.id)
    progresso.totalPontos = (progresso.totalPontos or 0) + config["pontos_acerto"]
    progresso.atividadesRealizadas = (progresso.atividadesRealizadas or 0) + 1
    db.commit()

    # Se os pontos novos atingiram alguma recompensa, ela passa a "conquistada"
    atualizar_conquistas(db, crianca_encontrada.id)

    novo_estado = montar_estado(db, crianca_encontrada)
    novo_estado["pontos_ganhos"] = config["pontos_acerto"]
    return novo_estado


# Responsável: define como um nível se comporta para esta criança
@crianca.put("/{id}/niveis/{nivel}")
async def definir_modo_do_nivel(
    id: int,
    nivel: int,
    dados: NivelModoSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    crianca_encontrada = exigir_dono_da_crianca(db, id, usuario_logado)

    if not any(n["nivel"] == nivel for n in NIVEIS):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nível inválido."
        )

    registro = db.query(NivelCriancaModels).filter(
        NivelCriancaModels.crianca_id == id,
        NivelCriancaModels.nivel == nivel
    ).first()

    if dados.modo == "automatico":
        # Automático é o padrão: basta remover o ajuste
        if registro:
            db.delete(registro)
    elif registro:
        registro.modo = dados.modo
    else:
        db.add(NivelCriancaModels(crianca_id=id, nivel=nivel, modo=dados.modo))

    db.commit()
    return montar_estado(db, crianca_encontrada)


# Responsável: reinicia os PONTOS e as ATIVIDADES REALIZADAS da criança.
# Os bloqueios e liberações de nível feitos pelo responsável são mantidos.
@crianca.post("/{id}/reiniciar-atividades")
async def reiniciar_atividades(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    crianca_encontrada = exigir_dono_da_crianca(db, id, usuario_logado)
    progresso = obter_ou_criar_progresso(db, crianca_encontrada.id)
    progresso.totalPontos = 0
    progresso.atividadesRealizadas = 0
    db.commit()
    return montar_estado(db, crianca_encontrada)


# Responsável: reinicia os NÍVEIS da criança.
# Apaga os ajustes manuais (liberado/bloqueado): todos voltam ao "automático".
# Os pontos da criança são mantidos.
@crianca.post("/{id}/reiniciar-niveis")
async def reiniciar_niveis(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    crianca_encontrada = exigir_dono_da_crianca(db, id, usuario_logado)
    db.query(NivelCriancaModels).filter(
        NivelCriancaModels.crianca_id == id
    ).delete()
    db.commit()
    return montar_estado(db, crianca_encontrada)

    # Criança: vê as recompensas que o responsável cadastrou para ela (SÓ LEITURA).
# Ela não consegue criar, editar, excluir nem marcar como entregue.
@crianca.get("/{id}/recompensas")
async def recompensas_da_crianca(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_usuario_logado)
):
    crianca_encontrada = exigir_dono_da_crianca(db, id, usuario_logado)

    # Garante que as conquistas estão em dia antes de mostrar
    atualizar_conquistas(db, crianca_encontrada.id)
    pontos = obter_ou_criar_progresso(db, crianca_encontrada.id).totalPontos or 0

    lista = db.query(RecompensaModels).filter(
        RecompensaModels.crianca_id == id
    ).order_by(RecompensaModels.pontos).all()

    return {
        "pontos": pontos,
        "recompensas": [
            {
                "id": r.id,
                "nome": r.nome,
                "descricao": r.descricao,
                "pontos": r.pontos,
                "status": r.status,
                "faltam": max(r.pontos - pontos, 0) if r.status == "disponivel" else 0,
            }
            for r in lista
        ],
    }