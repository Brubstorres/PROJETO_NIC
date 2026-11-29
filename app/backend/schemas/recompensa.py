from pydantic import BaseModel
from typing import Optional

class RecompensaSchema(BaseModel):
    id: Optional[int] = None
    nome: str
    pontos: int
    crianca_id: Optional[int] = None

    class Config:
        from_attributes = True
