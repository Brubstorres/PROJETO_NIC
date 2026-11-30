from pydantic import BaseModel
from typing import Optional

class RecompensaSchema(BaseModel):
    id: Optional[int] = None
    nome: str
    descricao: Optional[str] = None
    pontos: int
    crianca_id: int

    class Config:
        from_attributes = True