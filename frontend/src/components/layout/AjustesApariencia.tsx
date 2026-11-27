import { useState } from 'react';
import { Check, Monitor, Moon, Settings, Sun, X } from 'lucide-react';
import { guardarApariencia, leerApariencia, tamanos, temas, type Apariencia } from '../../apariencia';

const iconos = { claro: Sun, oscuro: Moon, sistema: Monitor };

export default function AjustesApariencia() {
  const [valor, setValor] = useState(leerApariencia);

  function cambiar(cambio: Partial<Apariencia>) {
    const nuevo = { ...valor, ...cambio };
    guardarApariencia(nuevo);
    setValor(nuevo);
  }

  return <>
    <button type="button" className="boton-apariencia" popoverTarget="ajustes-apariencia"
      aria-label="Ajustes de apariencia" title="Ajustes de apariencia">
      <Settings size="1.1rem" aria-hidden="true" />
    </button>
    <section popover="auto" id="ajustes-apariencia" aria-labelledby="titulo-apariencia">
      <header>
        <h2 id="titulo-apariencia">Apariencia</h2>
        <button type="button" aria-label="Cerrar ajustes" popoverTarget="ajustes-apariencia" popoverTargetAction="hide">
          <X size="1.1rem" aria-hidden="true" />
        </button>
      </header>
      <fieldset><legend>Tema</legend>
        {(Object.keys(temas) as Array<Apariencia['tema']>).map(tema => {
          const Icono = iconos[tema];
          return <label key={tema}>
            <input type="radio" name="tema" checked={valor.tema === tema} onChange={() => cambiar({ tema })} />
            <Icono size="1rem" aria-hidden="true" />{temas[tema]}<Check className="marca" aria-hidden="true" />
          </label>;
        })}
      </fieldset>
      <fieldset><legend>Tamaño de texto</legend>
        <div className="opciones-texto">{(Object.keys(tamanos) as Array<Apariencia['tamano']>).map(tamano =>
          <label key={tamano}>
            <input type="radio" name="tamano" checked={valor.tamano === tamano} onChange={() => cambiar({ tamano })} />
            {tamanos[tamano]}
          </label>
        )}</div>
      </fieldset>
    </section>
  </>;
}
