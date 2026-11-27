export const temas = { claro: 'Claro', oscuro: 'Oscuro', sistema: 'Usar el del sistema' } as const;
export const tamanos = { normal: 'Normal', grande: 'Grande', muyGrande: 'Muy grande' } as const;

export interface Apariencia {
  tema: keyof typeof temas;
  tamano: keyof typeof tamanos;
}

const clave = 'cesfam.apariencia';
const inicial: Apariencia = { tema: 'claro', tamano: 'normal' };

export function leerApariencia(): Apariencia {
  try {
    const valor = JSON.parse(localStorage.getItem(clave) || 'null');
    return {
      tema: Object.hasOwn(temas, valor?.tema) ? valor.tema : inicial.tema,
      tamano: Object.hasOwn(tamanos, valor?.tamano) ? valor.tamano : inicial.tamano,
    };
  } catch {
    return inicial;
  }
}

export function aplicarApariencia({ tema, tamano }: Apariencia) {
  document.documentElement.dataset.tema = tema;
  document.documentElement.dataset.tamano = tamano;
  actualizarEsquema();
}

const esquemaDelSistema = window.matchMedia('(prefers-color-scheme: dark)');
function actualizarEsquema() {
  const tema = document.documentElement.dataset.tema;
  const oscuro = tema === 'oscuro' || (tema === 'sistema' && esquemaDelSistema.matches);
  document.documentElement.dataset.esquema = oscuro ? 'oscuro' : 'claro';
}
esquemaDelSistema.addEventListener('change', actualizarEsquema);

export function guardarApariencia(valor: Apariencia) {
  aplicarApariencia(valor);
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // En navegadores con almacenamiento bloqueado se conserva el ajuste de la sesión.
  }
}
