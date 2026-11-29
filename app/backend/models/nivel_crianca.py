from app.backend.database import Base
from sqlalchemy import Column, Integer, String, ForeignKey, UniqueConstraint


class NivelCriancaModels(Base):
    __tablename__ = "niveis_crianca"
    __table_args__ = (UniqueConstraint("crianca_id", "nivel", name="uq_crianca_nivel"),)

    id = Column(Integer, primary_key=True, index=True)
    crianca_id = Column(Integer, ForeignKey("criancas.id"), nullable=False)
    nivel = Column(Integer, nullable=False)
    # "automatico" = libera pelos pontos | "liberado" = aberto pelo responsável | "bloqueado" = fechado pelo responsável
    modo = Column(String, nullable=False, default="automatico")