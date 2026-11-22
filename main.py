from fastapi import FastAPI
from app.backend.database import engine, Base

# Models
from app.backend.models.usuario import UsuarioModels
from app.backend.models.crianca import CriancaModels
from app.backend.models.educacional import EducacionalModels
from app.backend.models.atividade import AtividadeModels
from app.backend.models.recompensa import RecompensaModels
from app.backend.models.progresso import ProgressoModels
from app.backend.models.questionario import QuestionarioModels

# Rotas
from app.backend.routes.atividade import atividade
from app.backend.routes.crianca import crianca
from app.backend.routes.educacional import educacional
from app.backend.routes.questionario import questionario
from app.backend.routes.progresso import progresso
from app.backend.routes.recompensa import recompensa
from app.backend.routes.usuario import usuario

# Cria as tabelas do banco de dados
Base.metadata.create_all(bind=engine)

app = FastAPI()

# Registro das rotas
app.include_router(atividade, prefix="/atividade", tags=["atividade"])
app.include_router(crianca, prefix="/crianca", tags=["crianca"])
app.include_router(educacional, prefix="/educacional", tags=["educacional"])
app.include_router(questionario, prefix="/questionario", tags=["questionario"])
app.include_router(progresso, prefix="/progresso", tags=["progresso"])
app.include_router(recompensa, prefix="/recompensa", tags=["recompensa"])
app.include_router(usuario, prefix="/usuario", tags=["usuario"])

@app.get("/")
def read_root():
    return {"mensagem": "API do Projeto NIC está rodando!"}
