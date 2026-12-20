# SonrisaVerde · Renova Trust

Aplicación de demostración para la Fundación Reciclando Sonrisas. Permite registrar un colectivo, documentar su formación, solicitar un sello y publicar campañas con entregables y aprobación por hitos. Está preparada para datos ficticios. El comprobante imprimible es de prueba y no tiene validez tributaria.

## Inicio rápido desde PowerShell

Abre Docker Desktop con contenedores Linux. En la carpeta que contiene `docker-compose.yml` ejecuta las siguientes líneas. Puedes usar el ZIP en una carpeta nueva y conservar tu clon de GitHub por separado.

```powershell
docker compose up -d --build --wait
docker compose exec backend python -m app.core.access
Start-Process "http://localhost:5173"
```

El segundo comando muestra los códigos de **demostración** de la fundación y de cada organización. Úsalos en **Ingresar**. El donante puede abrir **Donar** sin clave. No muestres las claves en el video. Al recargar, el navegador vuelve a la vista pública y PostgreSQL conserva los cambios. Si se reconstruye el contenedor, vuelve a consultar los códigos.

- API y Swagger en http://localhost:8000/docs. Salud en http://localhost:8000/api/health. Busca `database_connected: true` y `mode: local`.
- No hace falta una clave de IA. El copiloto y el asistente tienen respuesta local. Para personalizar las opciones, copia `.env.example` a `.env` solo si no existe. La opción externa usa `GROQ_API_KEY`. El análisis de soportes del recorrido usa las reglas locales.
- Si PostgreSQL ya usa el puerto 5432, define `$env:POSTGRES_PORT="5433"` antes de levantar Compose. Si hay otro servidor usando 8000 o 5173, detén ese servidor primero. Comprueba los servicios con `docker compose ps` y `docker compose logs --tail 50 backend`.
- Para detener la demo conservando los datos usa `docker compose down`. Evita la opción de eliminar volúmenes. El SQL inicial se ejecuta cuando el volumen está vacío. La API añade dos tablas auxiliares si hacen falta, sin borrar ni reemplazar registros.
- Si no tienes Docker, consulta [el arranque manual con PostgreSQL](backend/README.md).

## Recorrido para el video

1. En una instalación nueva, abre **Ingresar → Organización → Artesanas del Totumo Sostenible** con su código. Está en 2/3. En **Copiloto IA** observa el bloqueo. Completa el módulo restante con un resumen ficticio y solicita el sello. También puedes empezar en **Registrar una organización de prueba** y completar los tres módulos.
2. Sal e ingresa como **Fundación**. En **Sellos Renova**, emite el sello para ese colectivo. También hay una organización de ejemplo con solicitud pendiente, Guardianes del Manglar.
3. Ingresa de nuevo como la organización certificada. En **Copiloto IA** escribe una necesidad ficticia y fija la meta en `1000000`. Genera el borrador, revisa los tres importes (500.000, 250.000 y 250.000 COP con las reglas locales) y confirma la publicación.
4. Abre **Donar**. Elige la campaña recién creada. La campaña precargada de Tambores Verdes ya está cubierta. Registra `1000000` como aporte de prueba, observa el folio y cierra el comprobante. Puedes dividir el total entre dos aportes sin superar la meta.
5. Como organización, abre **Evidencias**, elige el primer hito y usa el monto del hito. Adjunta un PDF, PNG o JPG ficticio, hasta 2 MiB. En modo local se pueden usar solo metadatos y se identifica ese caso. En Testnet se exige archivo. No adjuntes fotografías de personas, identificaciones ni datos privados.
6. En **Fundación → Auditoría de Hitos** revisa el soporte y el informe. Prueba **Solicitar corrección**, vuelve a enviar la evidencia con el perfil de organización y aprueba como fundación. La IA no autoriza desembolsos.
7. En **Transparencia** comprueba el primer saldo de 500.000 COP pendientes. Repite los otros dos hitos para dejar saldo cero. Si usas dos pestañas, pulsa **Actualizar datos** al cambiar de perfil.

## Dos modos de ejecución

| Modo | Qué se guarda | Qué puedes demostrar |
| --- | --- | --- |
| `local` por defecto | PostgreSQL y referencias que empiezan por `demo_` | Recorrido completo, sin publicación en blockchain. |
| `testnet` opcional | PostgreSQL, contrato Soroban y transacciones de prueba | Solo después del despliegue, comprueba el hash de cada operación en Stellar Testnet. |

Los registros precargados son locales. No los presentes como transacciones de red. [La guía de Testnet](docs/HU-10.md) explica cómo desplegar el WASM incluido, cómo comprobar una transacción y qué hacer si la red tarda en confirmar. El entorno local y el contrato se probaron por separado. **Queda validar el despliegue y el recorrido completo en la red pública de pruebas antes del video.**

## Arquitectura y alcance

- React, Vite y TypeScript en `frontend/` envían las operaciones a FastAPI. Si la API falla, los ejemplos precargados son de solo lectura y no confirman escrituras.
- FastAPI, Pydantic y psycopg 3 en `backend/`. PostgreSQL 16 guarda los estados, soportes y folios fuera de cadena. [HU-04](docs/HU-04.md) y [HU-05](docs/HU-05.md) documentan contratos y permisos.
- [Contrato Rust](contracts/renova/src/lib.rs) con destino limitado a Testnet. El laboratorio usa tres cuentas desechables, un receptor de prueba común y XLM sin valor real. Los equivalentes en USDC son ilustrativos. La wallet opcional del encabezado no firma las operaciones de este laboratorio.
- La verificación previa de donantes se presupone para el ejercicio. El sistema no valida identidad legal, no certifica el contenido de una factura y no está preparado para dinero real ni despliegue público con información personal.
- [Enunciado del reto](RETO.md) · [Backlog](docs/BACKLOG_HU.md) · [Detalle técnico original](docs/DOCUMENTO_TECNICO_ES.md).

## Verificación

```powershell
docker compose exec backend python -m pytest -q
docker compose exec frontend npm run build
```

Ejecuta las pruebas en una base de demostración inicializada con los datos de ejemplo. Las pruebas del flujo revierten sus cambios y pueden avanzar las secuencias de PostgreSQL. El contrato se prueba con `cargo test --locked` dentro de `contracts/renova`. Los pasos para reconstruir el WASM aparecen en [HU-10](docs/HU-10.md).
