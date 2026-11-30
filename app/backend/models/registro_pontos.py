from datetime import datetime

from app.backend.database import Base
from sqlalchemy import Column, Integer, DateTime, ForeignKey


class RegistroPontosModels(Base):
    """Uma linha para cada acerto: de onde vieram os pontos que a criança ganhou."""
    __tablename__ = "registro_pontos"

    id = Column(Integer, primary_key=True, index=True)
    crianca_id = Column(Integer, ForeignKey("criancas.id"), nullable=False)
    nivel = Column(Integer, nullable=False)
    pontos_base = Column(Integer, nullable=False)        # valor normal do acerto neste nível
    bonus_percentual = Column(Integer, nullable=False)   # bônus definido pelo responsável
    pontos_finais = Column(Integer, nullable=False)      # o que realmente foi somado
    data = Column(DateTime, default=datetime.now)