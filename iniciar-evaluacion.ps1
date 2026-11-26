param([switch]$SinDatosIniciales)
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
$python = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
if (!(Test-Path $python)) {
    python -m venv .venv
    if ($LASTEXITCODE) { throw "Falló la creación del entorno Python." }
}
& $python -m pip install --disable-pip-version-check -r backend/requirements.txt
if ($LASTEXITCODE) { throw "Falló la instalación de las dependencias del backend." }
& $python backend/manage.py migrate
if ($LASTEXITCODE) { throw "Fallaron las migraciones." }
if (!$SinDatosIniciales) {
    & $python backend/manage.py importar_consolidado
    if ($LASTEXITCODE) { throw "Falló la lectura del consolidado." }
    & $python backend/manage.py importar_semestre
    if ($LASTEXITCODE) { throw "Falló la importación del semestre." }
}
if (!(Test-Path "frontend/node_modules/.bin/vite.cmd")) {
    npm.cmd ci --prefix frontend
    if ($LASTEXITCODE) { throw "Falló la instalación del frontend." }
}
foreach ($port in 8018,5176) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
        throw "Puerto $port ocupado. Compruebe si la evaluación ya está abierta en http://127.0.0.1:5176."
    }
}
$env:CESFAM_DEMO = "1"
$api = Start-Process -FilePath $python -ArgumentList "backend/manage.py","runserver","127.0.0.1:8018","--noreload" -WindowStyle Hidden -PassThru
try {
    Write-Host "Intranet de evaluación en http://127.0.0.1:5176. Ctrl+C para detener."
    npm.cmd --prefix frontend run dev -- --host 127.0.0.1 --port 5176 --strictPort
} finally {
    if (!$api.HasExited) { Stop-Process -Id $api.Id }
}
