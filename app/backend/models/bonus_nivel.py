from app.backend.database import Base
from sqlalchemy import Column, Integer, ForeignKey, UniqueConstraint


class BonusNivelModels(Base):
    """Bônus de pontos que o responsável define para uma criança em um nível.
    Só existe linha quando o bônus é maior que zero."""
    __tablename__ = "bonus_nivel"
    __table_args__ = (UniqueConstraint("crianca_id", "nivel", name="uq_bonus_crianca_nivel"),)

    id = Column(Integer, primary_key=True, index=True)
    crianca_id = Column(Integer, ForeignKey("criancas.id"), nullable=False)
    nivel = Column(Integer, nullable=False)
    # Porcentagem extra por acerto: 25, 50 ou 100
    bonus_percentual = Column(Integer, nullable=False, default=0)