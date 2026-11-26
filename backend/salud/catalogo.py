"""Fichas de seguimiento local 2026. Coordenadas verificadas en las planillas v1.2."""
from dataclasses import dataclass, asdict


@dataclass(frozen=True)
class Ficha:
    codigo: str
    nombre: str
    programa: str
    serie: str
    hoja: str
    numerador: str
    denominador: str
    grupo: str
    meta: float
    verificacion: str

    def datos(self):
        return asdict(self)


FICHAS = {f.codigo: f for f in (
    Ficha("II", "Tamizaje cervical vigente", "Programa de la Mujer", "P", "P12", "B12:C19", "",
          "Población inscrita validada FONASA de 25 a 64 años elegible para tamizaje", 61.3, "Metas!S5"),
    Ficha("IIIa", "Control odontológico con pauta CERO", "Programa Odontológico", "A", "A03", "F206:Y207", "",
          "Población inscrita validada FONASA de 0 a 9 años", 54, "Metas!S6"),
    Ficha("IIIb", "Niños y niñas de 6 años libres de caries", "Programa Odontológico", "A", "A09", "S51:T51", "",
          "Población inscrita validada FONASA de 6 años", 27, "Metas!S7"),
    Ficha("IVa", "Cobertura efectiva de tratamiento de diabetes tipo 2", "Programa Adulto", "P", "P4", "C31:C32", "",
          "Población con DM2 estimada por prevalencia, de 15 años y más", 31.6, "Metas!S8"),
    Ficha("IVb", "Evaluación vigente del pie diabético", "Programa Adulto", "P", "P4", "C62:C65", "C17",
          "Personas de 15 años y más con DM2 bajo control", 90, "Metas!S9"),
    Ficha("V", "Cobertura efectiva de tratamiento de hipertensión", "Programa Adulto", "P", "P4", "C29:C30", "",
          "Población con HTA estimada por prevalencia, de 15 años y más", 47.3, "Metas!S10"),
    Ficha("VI", "Lactancia materna exclusiva al sexto mes", "Programa Infantil", "A", "A03", "H61", "H67",
          "Niños y niñas controlados al sexto mes", 64, "Metas!S11"),
    Ficha("IAAPS 14", "Cobertura de diabetes tipo 2", "Programa Adulto", "P", "P4", "C17", "",
          "Población con DM2 estimada por prevalencia, de 15 años y más", 64.03, "IAAPs!R22"),
    Ficha("IAAPS 15", "Cobertura de hipertensión", "Programa Adulto", "P", "P4", "C16", "",
          "Población con HTA estimada por prevalencia, de 15 años y más", 57.93, "IAAPs!R23"),
)}
