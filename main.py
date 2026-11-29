from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from app.backend.database import engine, Base

# Models
from app.backend.models.usuario import UsuarioModels
from app.backend.models.crianca import CriancaModels
from app.backend.models.educacional import EducacionalModels
from app.backend.models.recompensa import RecompensaModels
from app.backend.models.progresso import ProgressoModels
from app.backend.models.questionario import QuestionarioModels
from app.backend.models.nivel_crianca import NivelCriancaModels

# Rotas
from app.backend.routes.crianca import crianca
from app.backend.routes.educacional import educacional
from app.backend.routes.questionario import questionario
from app.backend.routes.progresso import progresso
from app.backend.routes.recompensa import recompensa
from app.backend.routes.usuario import usuario
from app.backend.auth import get_usuario_logado

# Todas as rotas abaixo exigem login (a de usuário cuida disso sozinha)
protegido = [Depends(get_usuario_logado)]

# Cria as tabelas do banco de dados automaticamente
Base.metadata.create_all(bind=engine)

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
