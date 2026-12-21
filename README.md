# coopeibm-dataapi

Estas son los API endpoints utilizadas por la aplicación de la **Cooperativa de Empleados de IBM Perú** para leer la data de db2 (y cloudant próximamente)

## Arquitectura

- El build construye la app de Loopback.  
- Se ejecuta la aplicación con node.  

## Backup de COOPESOCIOS y USERSLOGIN a Cloudant

Un proceso programado (`@loopback/cron`) copia las tablas `COOPESOCIOS` y `USERSLOGIN` de Db2 a la base Cloudant **`socios-backups`** (se crea manualmente; la API key necesita permiso de escritura).

| Variable | Default | Descripción |
|---|---|---|
| `BACKUP_CRON` | `0 0 */12 * * *` | Cuándo corre (cron de 6 campos, con segundos; usa el reloj del servidor). Si es inválido, el backup se desactiva y la API sigue levantando. |
| `BACKUP_RETENTION_DAYS` | `45` | Se borran los backups con más días de antigüedad. |
| `BACKUP_ENABLED` | `true` | `false` desactiva el backup (los tests lo desactivan). |

Formato en Cloudant (todo JSON; los ids empiezan con la fecha UTC de la corrida y por eso se ordenan por fecha):

- `<runId>:<TABLA>:<nnnn>` (`type: "chunk"`): filas de la tabla (nombres de propiedad del modelo). Cada documento pesa ~800 KB como máximo (límite de Cloudant: 1 MB); una tabla ocupa varios.
- `<runId>:manifest` (`type: "manifest"`): se escribe al final. `status: "complete"` o `"failed"`, filas y ids de chunks por tabla. Solo una corrida `complete` es un backup completo.

Si Db2 no responde, una tabla no se puede leer o la base `socios-backups` no existe, esa corrida se omite (no escribe ni borra nada) y el resto de la API no se afecta. Los backups viejos se borran solo después de una corrida completa.
