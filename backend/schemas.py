from pydantic import BaseModel
from typing import Optional


class CategoriaBase(BaseModel):
    nombre: str
    descripcion: str = ""
    color: str


class CategoriaCreate(CategoriaBase):
    pass


class CategoriaOut(CategoriaBase):
    id: int

    model_config = {"from_attributes": True}


class ProductoBase(BaseModel):
    nombre: str
    precio: float
    descripcion: str = ""
    disponible: bool = True
    categoria_id: Optional[int] = None


class ProductoCreate(ProductoBase):
    pass


class ProductoOut(ProductoBase):
    id: int
    categoria: Optional[CategoriaOut] = None

    model_config = {"from_attributes": True}
