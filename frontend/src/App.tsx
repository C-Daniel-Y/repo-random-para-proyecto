import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProveedorAutenticacion, useAutenticacion } from './context/ContextoAutenticacion';
import IniciarSesion from './pages/IniciarSesion';
import RecuperarContrasena from './pages/RecuperarContrasena';
import Seguimiento from './pages/Seguimiento';
import './corte.css';

import CargaArchivos from './pages/CargaArchivos';
import Parametrizacion from './pages/ParametrosCorte';
import AdministracionUsuarios from './pages/AdministracionUsuarios';
import BitacoraAuditoria from './pages/Cambios';
import DisenoPrincipal from './components/layout/DisenoPrincipal';
import type { ReactNode } from 'react';
import type { NombreRol } from './types/tipos';

// Guardia de autenticación general
function RutaProtegida({ children }: { children: ReactNode }) {
  const { autenticado } = useAutenticacion();
  if (!autenticado) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

// Guardia de rutas por rol RBAC
function RutaProtegidaPorRol({
  children,
  rolesPermitidos,
}: {
  children: ReactNode;
  rolesPermitidos: NombreRol[];
}) {
  const { usuario } = useAutenticacion();
  if (!usuario || !rolesPermitidos.includes(usuario.rol)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

// Guardia para rutas públicas (login/recuperación)
function RutaPublica({ children }: { children: ReactNode }) {
  const { autenticado } = useAutenticacion();
  if (autenticado) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

function RutasAplicacion() {
  return (
    <Routes>
      {/* Rutas Públicas */}
      <Route
        path="/login"
        element={
          <RutaPublica>
            <IniciarSesion />
          </RutaPublica>
        }
      />
      <Route
        path="/iniciar-sesion"
        element={<Navigate to="/login" replace />}
      />
      <Route path="/recuperar-password" element={<RecuperarContrasena />} />
      <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />

      {/* Rutas Protegidas bajo Diseño Principal */}
      <Route
        element={
          <RutaProtegida>
            <DisenoPrincipal />
          </RutaProtegida>
        }
      >
        {/* Módulos accesibles para todos los roles (con lógica interna adaptada) */}
        <Route path="/dashboard" element={<Seguimiento panel />} />
        <Route path="/reportes" element={<Seguimiento />} />

        {/* Carga REM: Gestor de Información y Subdirección */}
        <Route
          path="/carga-rem"
          element={
            <RutaProtegidaPorRol rolesPermitidos={['Gestor de Información', 'Subdirección']}>
              <CargaArchivos />
            </RutaProtegidaPorRol>
          }
        />

        {/* Parametrización: Gestor de Información y Subdirección */}
        <Route
          path="/parametrizacion"
          element={
            <RutaProtegidaPorRol rolesPermitidos={['Gestor de Información', 'Subdirección']}>
              <Parametrizacion />
            </RutaProtegidaPorRol>
          }
        />

        {/* Administración de Usuarios: Exclusivo Gestor de Información (Admin) */}
        <Route
          path="/usuarios"
          element={
            <RutaProtegidaPorRol rolesPermitidos={['Gestor de Información']}>
              <AdministracionUsuarios />
            </RutaProtegidaPorRol>
          }
        />

        {/* Bitácora de Auditoría: Exclusivo Gestor de Información (Admin) */}
        <Route
          path="/auditoria"
          element={
            <RutaProtegidaPorRol rolesPermitidos={['Gestor de Información']}>
              <BitacoraAuditoria />
            </RutaProtegidaPorRol>
          }
        />
      </Route>

      {/* Redirección por defecto */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ProveedorAutenticacion>
        <RutasAplicacion />
      </ProveedorAutenticacion>
    </BrowserRouter>
  );
}
