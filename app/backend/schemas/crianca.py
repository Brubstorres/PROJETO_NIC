from pydantic import BaseModel
from typing import Optional, Literal
from datetime import date

class CriancaSchema(BaseModel):
    id: Optional[int] = None
    nome: str
    idade: int
    genero: Optional[str] = None
    data_nascimento: Optional[date] = None
    responsavel_id: int

    class Config:
        from_attributes = True


class AcertoSchema(BaseModel):
    nivel: int


class NivelModoSchema(BaseModel):
    modo: Literal["automatico", "liberado", "bloqueado"]

    

class BonusSchema(BaseModel):
    bonus: Literal[0, 25, 50, 100]