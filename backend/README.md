# Backend SonrisaVerde

[Inicio rápido, Docker y recorrido de demostración](../README.md) · [Permisos](../docs/HU-04.md) · [Campañas y evidencias](../docs/HU-05.md) · [Stellar](../docs/HU-10.md)

## Ejecución manual en Windows

Requisitos para el backend local: Python 3.11 o 3.12, PostgreSQL 16 y la base del proyecto. Para el frontend usa Node 22 con npm.

1. Si usas Docker solo para la base, ejecuta `docker compose up -d db` en la raíz. Para PostgreSQL local, crea una base de demostración vacía e importa `database/init.sql` **una vez** desde pgAdmin o psql. Configura `DATABASE_URL` en el archivo `.env` de la raíz. Usa tu usuario, contraseña y puerto locales. No compartas el archivo. El rol de desarrollo necesita poder crear las tablas auxiliares en esa base.
2. Abre PowerShell en la raíz del proyecto. Si ya tienes un entorno virtual en `backend/venv`, conserva ese entorno y omite la línea de creación.

```powershell
Set-Location backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m app.core.access
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

3. Abre otra terminal en la raíz y ejecuta lo siguiente.

```powershell
Set-Location frontend
npm ci
npm run dev
```

4. Abre http://localhost:5173. Revisa http://localhost:8000/docs. El servidor usa `app/main.py`. Si falla el inicio, revisa primero la conexión, que las tablas de `database/init.sql` existan y que el puerto de PostgreSQL corresponda a tu configuración.
5. Para lanzar la suite ejecuta `.\venv\Scripts\python.exe -m pytest -q` desde `backend` con la base de prueba disponible. Puedes especificar `TEST_DATABASE_URL`. Con Docker Compose se usa el procedimiento del README principal.

## Datos y permisos

Las operaciones de escritura de HU-04 y HU-05 se ejecutan con `conn.transaction()`. Una validación fallida revierte los cambios de la misma transacción SQL. Las conexiones de la API usan filas de diccionario. Las tablas auxiliares `renova_files` y `renova_requests` se crean al iniciar FastAPI mediante `app/core/upgrade.sql`. La primera guarda bytes de prueba con acceso restringido. La segunda evita registrar dos veces un mismo identificador de petición.

El control por claves está pensado para pruebas en un equipo. Las claves no se incluyen en React. Si prefieres códigos estables, define valores privados distintos en `FOUNDATION_KEY` y `ORGANIZATION_KEY` en el entorno del servidor. El segundo valor se utiliza para derivar un código diferente por colectivo. No expongas la API a internet. En producción harían falta cuentas, rotación de claves, control de sesiones y una revisión de los archivos adjuntos.
