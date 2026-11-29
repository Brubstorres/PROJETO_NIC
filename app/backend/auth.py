import os
import hmac
import hashlib
import base64
import json
import time
import secrets

from dotenv import load_dotenv
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.backend.database import get_db
from app.backend.models.usuario import UsuarioModels
from app.backend.models.crianca import CriancaModels

load_dotenv()

# Chave usada para assinar os logins. Vem do arquivo .env
SECRET_KEY = os.getenv("SECRET_KEY", "") or secrets.token_hex(32)


# --------------------------------------------------------
# Senhas: guardamos só o "hash" (embaralhado), nunca a senha pura

def gerar_hash_senha(senha: str) -> str:
    salt = secrets.token_hex(16)
    h = hashlib.pbkdf2_hmac("sha256", senha.encode(), bytes.fromhex(salt), 200_000).hex()
    return f"{salt}${h}"


def verificar_senha(senha: str, senha_hash: str) -> bool:
    try:
        salt, h = senha_hash.split("$")
        novo = hashlib.pbkdf2_hmac("sha256", senha.encode(), bytes.fromhex(salt), 200_000).hex()
    except (ValueError, AttributeError):
        return False
    return hmac.compare_digest(novo, h)


# --------------------------------------------------------
# Token: um "crachá" assinado que o login devolve

def _b64(dados: bytes) -> str:
    return base64.urlsafe_b64encode(dados).decode().rstrip("=")


def _unb64(texto: str) -> bytes:
    return base64.urlsafe_b64decode(texto + "=" * (-len(texto) % 4))


def _assinar(corpo: str) -> str:
    return _b64(hmac.new(SECRET_KEY.encode(), corpo.encode(), hashlib.sha256).digest())


def criar_token(usuario_id: int, horas: int = 8) -> str:
    corpo = _b64(json.dumps({"uid": usuario_id, "exp": int(time.time()) + horas * 3600}).encode())
    return f"{corpo}.{_assinar(corpo)}"


def ler_token(token: str):
    try:
        corpo, assinatura = token.split(".")
        if not hmac.compare_digest(assinatura, _assinar(corpo)):
            return None
        dados = json.loads(_unb64(corpo))
        if dados["exp"] < time.time():
            return None
        return dados["uid"]
    except Exception:
        return None


# --------------------------------------------------------
# Dependências usadas nas rotas

def get_usuario_logado(
    authorization: str = Header(default=""),
    db: Session = Depends(get_db)
):
    """Descobre quem está logado a partir do crachá enviado pelo navegador."""
    erro = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Faça login para continuar."
    )
    if not authorization.startswith("Bearer "):
        raise erro

    usuario_id = ler_token(authorization[7:])
    if usuario_id is None:
        raise erro

    usuario = db.query(UsuarioModels).filter(UsuarioModels.id == usuario_id).first()
    if not usuario:
        raise erro
    return usuario


def exigir_dono_da_crianca(db: Session, crianca_id: int, usuario) -> CriancaModels:
    """Garante que a criança pertence ao responsável logado."""
    crianca = db.query(CriancaModels).filter(
        CriancaModels.id == crianca_id,
        CriancaModels.responsavel_id == usuario.id
    ).first()
    if not crianca:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Criança não encontrada."
        )
    return crianca