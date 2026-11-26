import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Encabezado from './Encabezado';
import BarraLateral from './BarraLateral';

export default function DisenoPrincipal() {
  const [barraColapsada, setBarraColapsada] = useState(() => window.innerWidth < 1024);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Encabezado fijo superior */}
      <Encabezado />

      {/* Menú lateral adaptativo */}
      <BarraLateral
        colapsado={barraColapsada}
        onAlternar={() => setBarraColapsada((prev) => !prev)}
      />

      {/* Área de contenido dinámico */}
      <main
        className={`pt-16 transition-all duration-300 ${
          barraColapsada ? 'ml-16' : 'ml-64'
        }`}
      >
        <div className="p-6 max-w-[1600px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

