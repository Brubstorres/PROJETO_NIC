from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.backend.database.database import get_db
from app.backend.models.usuario import UsuarioModels
from app.backend.schemas.usuario import UsuarioSchema, LoginSchema, ModoResponsavelSchema
from app.backend.auth import (
    gerar_hash_senha,
    verificar_senha,
    criar_token,
    get_usuario_logado,
    get_responsavel_logado,
    tentativas_excedidas,
    registrar_falha,
    limpar_falhas,
    ESCOPO_RESPONSAVEL
)

usuario = APIRouter()


def dados_publicos(u: UsuarioModels) -> dict:
    """Dados do usuário que podem ser enviados ao navegador (SEM a senha)."""
    return {
        "id": u.id,
        "nome": u.nome,
        "email": u.email,
        "idade": u.idade,
        "cidade": u.cidade,
        "estado": u.estado,
        "pais": u.pais,
        "cep": u.cep,
        "telefone": u.telefone,
        "cpf": u.cpf
    }


# --------------------------------------------------------
# Criar usuário (cadastro) - aberta, pois ainda não existe login
@usuario.post("/")
async def criar_usuario(
    dados: UsuarioSchema,
    db: Session = Depends(get_db)
):
    usuario_existente = db.query(UsuarioModels).filter(
        UsuarioModels.email == dados.email
    ).first()
    if usuario_existente:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Este e-mail já está cadastrado no sistema."
        )

    campos = dados.model_dump(exclude={"id"})
    campos["senha"] = gerar_hash_senha(dados.senha)

    novo_usuario = UsuarioModels(**campos)
    db.add(novo_usuario)
    db.commit()
    db.refresh(novo_usuario)
    return dados_publicos(novo_usuario)


# --------------------------------------------------------
# Login - aberta. Devolve o token (crachá)
@usuario.post("/login")
async def login_usuario(
    dados: LoginSchema,
    db: Session = Depends(get_db)
):
    usuario_encontrado = db.query(UsuarioModels).filter(
        UsuarioModels.email == dados.email
    ).first()

    if not usuario_encontrado or not verificar_senha(dados.senha, usuario_encontrado.senha):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha incorretos."
        )

    return {
        "mensagem": "Login realizado com sucesso!",
        "token": criar_token(usuario_encontrado.id),
        "usuario": {
            "id": usuario_encontrado.id,
            "nome": usuario_encontrado.nome,
            "email": usuario_encontrado.email
        }
    }


# --------------------------------------------------------
# Modo responsável: o adulto digita a senha da conta de novo e recebe
# um token curto (30 min) que libera o painel. O token da criança não serve.
@usuario.post("/modo-responsavel")
async def entrar_modo_responsavel(
    dados: ModoResponsavelSchema,
    usuario_logado: UsuarioModels = Depends(get_usuario_logado)
):
    if tentativas_excedidas(usuario_logado.id):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Muitas tentativas. Aguarde alguns minutos e tente de novo."
        )

    if not verificar_senha(dados.senha, usuario_logado.senha):
        registrar_falha(usuario_logado.id)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Senha incorreta."
        )

    limpar_falhas(usuario_logado.id)
    return {
        "token_responsavel": criar_token(usuario_logado.id, horas=0.5, escopo=ESCOPO_RESPONSAVEL),
        "expira_em_minutos": 30
    }


# --------------------------------------------------------
# Listar usuários: agora devolve SÓ o usuário logado, sem senha.
# (o painel continua funcionando sem mudar nada)
@usuario.get("/listar")
async def listar_usuarios(
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    return [dados_publicos(usuario_logado)]


# --------------------------------------------------------
# Buscar usuário por ID - só o próprio
@usuario.get("/{id}")
async def buscar_usuario(
    id: int,
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    if id != usuario_logado.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Você só pode ver a sua própria conta."
        )
    return dados_publicos(usuario_logado)


# --------------------------------------------------------
# Atualizar usuário - só o próprio
@usuario.put("/atualizar/{id}")
async def atualizar_usuario(
    id: int,
    dados: UsuarioSchema,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    if id != usuario_logado.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Você só pode alterar a sua própria conta."
        )

    # Se trocou o e-mail, confirma que não é de outra pessoa
    if dados.email != usuario_logado.email:
        email_em_uso = db.query(UsuarioModels).filter(
            UsuarioModels.email == dados.email
        ).first()
        if email_em_uso:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Este e-mail já está em uso."
            )

    for key, value in dados.model_dump(exclude={"id", "senha"}).items():
        setattr(usuario_logado, key, value)

    # Senha só muda se uma nova foi digitada
    if dados.senha:
        usuario_logado.senha = gerar_hash_senha(dados.senha)

    db.commit()
    db.refresh(usuario_logado)
    return dados_publicos(usuario_logado)


# --------------------------------------------------------
# Deletar usuário - só o próprio
@usuario.delete("/deletar/{id}")
async def deletar_usuario(
    id: int,
    db: Session = Depends(get_db),
    usuario_logado: UsuarioModels = Depends(get_responsavel_logado)
):
    if id != usuario_logado.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Você só pode excluir a sua própria conta."
        )
    db.delete(usuario_logado)
    db.commit()
    return {"mensagem": "Usuário deletado com sucesso"}