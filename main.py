from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text
from app.backend.database import engine, Base


# Models
from app.backend.models.usuario import UsuarioModels
from app.backend.models.crianca import CriancaModels
from app.backend.models.educacional import EducacionalModels
from app.backend.models.recompensa import RecompensaModels
from app.backend.models.progresso import ProgressoModels
from app.backend.models.questionario import QuestionarioModels
from app.backend.models.nivel_crianca import NivelCriancaModels
from app.backend.models.bonus_nivel import BonusNivelModels
from app.backend.models.registro_pontos import RegistroPontosModels


# Rotas
from app.backend.routes.crianca import crianca
from app.backend.routes.educacional import educacional
from app.backend.routes.questionario import questionario
from app.backend.routes.progresso import progresso
from app.backend.routes.recompensa import recompensa
from app.backend.routes.usuario import usuario
from app.backend.auth import get_responsavel_logado

# Estas rotas só abrem com a senha do modo responsável.
# (usuário e criança cuidam disso rota por rota)
protegido = [Depends(get_responsavel_logado)]

# Cria as tabelas do banco de dados automaticamente
Base.metadata.create_all(bind=engine)


# O create_all NÃO altera tabelas que já existem. Por isso, se o nic.db antigo
# ainda não tem as colunas novas, elas são adicionadas aqui.
COLUNAS_NOVAS = {
    "recompensas": {
        "descricao": "TEXT",
        "status": "VARCHAR DEFAULT 'disponivel'",
        "entregue_em": "DATETIME",
    },
    "questionarios": {
        "crianca_id": "INTEGER",
    },
}


def adicionar_colunas_que_faltam():
    for tabela, colunas_novas in COLUNAS_NOVAS.items():
        colunas_atuais = {c["name"] for c in inspect(engine).get_columns(tabela)}
        with engine.begin() as conexao:
            for nome, tipo in colunas_novas.items():
                if nome not in colunas_atuais:
                    conexao.execute(text(f"ALTER TABLE {tabela} ADD COLUMN {nome} {tipo}"))


adicionar_colunas_que_faltam()

app = FastAPI()

# Permite que o frontend converse com a API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["Authorization", "Content-Type"],
)

# Registro das rotas
app.include_router(crianca, prefix="/crianca", tags=["crianca"])
app.include_router(educacional, prefix="/educacional", tags=["educacional"], dependencies=protegido)
app.include_router(questionario, prefix="/questionario", tags=["questionario"], dependencies=protegido)
app.include_router(progresso, prefix="/progresso", tags=["progresso"], dependencies=protegido)
app.include_router(recompensa, prefix="/recompensa", tags=["recompensa"], dependencies=protegido)
app.include_router(usuario, prefix="/usuario", tags=["usuario"])

@app.get("/")
def read_root():
    return {"mensagem": "API do Projeto NIC está rodando!"}