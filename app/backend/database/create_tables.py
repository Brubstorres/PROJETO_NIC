from app.backend.database import engine, Base

# Models
from app.backend.models.usuario import UsuarioModels
from app.backend.models.crianca import CriancaModels
from app.backend.models.educacional import EducacionalModels
from app.backend.models.atividade import AtividadeModels
from app.backend.models.recompensa import RecompensaModels
from app.backend.models.progresso import ProgressoModels
from app.backend.models.questionario import QuestionarioModels

# Cria as tabelas
Base.metadata.create_all(bind=engine)
print("Tabelas criadas com sucesso!")
