from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import Categoria, Producto
from ..schemas import CategoriaCreate, CategoriaOut

router = APIRouter(prefix="/api/categories", tags=["categories"])


@router.get("/", response_model=List[CategoriaOut])
def listar_categorias(db: Session = Depends(get_db)):
    return db.query(Categoria).all()


@router.post("/", response_model=CategoriaOut, status_code=201)
def crear_categoria(data: CategoriaCreate, db: Session = Depends(get_db)):
    categoria = Categoria(**data.model_dump())
    db.add(categoria)
    db.commit()
    db.refresh(categoria)
    return categoria


@router.put("/{categoria_id}", response_model=CategoriaOut)
def editar_categoria(categoria_id: int, data: CategoriaCreate, db: Session = Depends(get_db)):
    categoria = db.get(Categoria, categoria_id)
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    for key, value in data.model_dump().items():
        setattr(categoria, key, value)
    db.commit()
    db.refresh(categoria)
    return categoria


@router.delete("/{categoria_id}", status_code=204)
def eliminar_categoria(categoria_id: int, db: Session = Depends(get_db)):
    categoria = db.get(Categoria, categoria_id)
    if not categoria:
        raise HTTPException(status_code=404, detail="Categoría no encontrada")
    tiene_productos = db.query(Producto).filter(Producto.categoria_id == categoria_id).first()
    if tiene_productos:
        raise HTTPException(status_code=400, detail="No se puede eliminar una categoría con productos asociados.")
    db.delete(categoria)
    db.commit()
