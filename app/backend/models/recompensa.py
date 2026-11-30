from app.backend.database import Base
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey

class RecompensaModels(Base):
    __tablename__ = "recompensas"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String, index=True)
    descricao = Column(Text)
    pontos = Column(Integer)
    # "disponivel" = acumulando pontos | "conquistada" = pontos atingidos | "entregue" = responsável confirmou
    status = Column(String, default="disponivel")
    entregue_em = Column(DateTime)

    crianca_id = Column(Integer, ForeignKey("criancas.id"))