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

ESCOPO_CRIANCA = "crianca"          # login normal (8h): só jogar e ver o próprio estado
ESCOPO_RESPONSAVEL = "responsavel"  # senha digitada de novo (30 min): painel do adulto


def criar_token(usuario_id: int, horas: float = 8, escopo: str = ESCOPO_CRIANCA) -> str:
    corpo = _b64(json.dumps({
        "uid": usuario_id,
        "esc": escopo,
        "exp": int(time.time() + horas * 3600)
    }).encode())
    return f"{corpo}.{_assinar(corpo)}"


def ler_token_dados(token: str):
    """Devolve {"uid", "esc", "exp"} se o token for válido; senão None."""
    try:
        corpo, assinatura = token.split(".")
        if not hmac.compare_digest(assinatura, _assinar(corpo)):
            return None
        dados = json.loads(_unb64(corpo))
        if dados["exp"] < time.time():
            return None
        dados.setdefault("esc", ESCOPO_CRIANCA)
        return dados
    except Exception:
        return None


def ler_token(token: str):
    dados = ler_token_dados(token)
    return dados["uid"] if dados else None


# --------------------------------------------------------
# Limite de tentativas da senha do modo responsável (anti "chute")

_MAX_FALHAS = 5
_JANELA_SEGUNDOS = 300
_falhas: dict = {}


def tentativas_excedidas(usuario_id: int) -> bool:
    agora = time.time()
    recentes = [t for t in _falhas.get(usuario_id, []) if agora - t < _JANELA_SEGUNDOS]
    _falhas[usuario_id] = recentes
    return len(recentes) >= _MAX_FALHAS


def registrar_falha(usuario_id: int) -> None:
    _falhas.setdefault(usuario_id, []).append(time.time())


def limpar_falhas(usuario_id: int) -> None:
    _falhas.pop(usuario_id, None)


# --------------------------------------------------------
# Dependências usadas nas rotas

def _autenticar(authorization: str, db: Session, escopo_exigido=None):
    erro = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Faça login para continuar."
    )
    if not authorization.startswith("Bearer "):
        raise erro

    dados = ler_token_dados(authorization[7:])
    if dados is None:
        raise erro

    if escopo_exigido and dados["esc"] != escopo_exigido:
        # Login válido, mas sem a senha do modo responsável
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Área restrita ao responsável. Digite a senha do responsável."
        )

    usuario = db.query(UsuarioModels).filter(UsuarioModels.id == dados["uid"]).first()
    if not usuario:
        raise erro
    return usuario


def get_usuario_logado(
    authorization: str = Header(default=""),
    db: Session = Depends(get_db)
):
    """Qualquer login válido (criança ou responsável)."""
    return _autenticar(authorization, db)


def get_responsavel_logado(
    authorization: str = Header(default=""),
    db: Session = Depends(get_db)
):
    """Só quem digitou a senha no modo responsável."""
    return _autenticar(authorization, db, ESCOPO_RESPONSAVEL)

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