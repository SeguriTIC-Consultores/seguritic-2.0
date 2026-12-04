# Verificación P0 de infraestructura — 2026-12-03

## Evidencia disponible

- [Prueba previa desde Windows](chatgpt-conversation://01a23e21-9fe5-78c2-8f4c-de2a523cf3fb): TCP por Tailscale a Proxmox 8006, n8n 5678 y ERPNext 8080. El sitio ERPNext por su nombre habitual y la API autenticada de Proxmox quedan pendientes. El operador reporta las tres rutas /32 aprobadas. Al inicio de la revisión, el equipo autorizado ING-PROYECTOS figuró desconectado en MCP.
- Verificación actual desde ING-PROYECTOS vía MCP: equipo en línea, tres rutas /32 efectivas por la interfaz Tailscale y TCP correcto para pve01:8006, n8n:5678 y ERPNext:8080. n8n /healthz devolvió HTTP 200; ERPNext /api/method/ping por IP devolvió HTTP 404, pendiente confirmar el nombre del sitio. En pve01, HTTPS por IP falló con SEC_E_UNTRUSTED_ROOT y se mantuvo la validación TLS. No se detectaron nombres PVE_* o PROXMOX_* en el entorno del proceso remoto; la disponibilidad de una credencial en el gestor sigue pendiente. La evidencia de almacenamiento y respaldos sigue siendo histórica.
- [Inventario #1](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/1): pve01 9.2.20, VM100 y VM101 en ejecución al tomar la muestra, con 4 y 6 GiB asignados. local-lvm al 53,46 %, aproximadamente 60,6 GiB libres. CPU/RAM física efectiva, salud del disco, tendencia de uso y tamaño de VM102 pendientes.
- [Respaldos #3](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/3): DATA-HDD en disco físico separado dentro de pve01, aproximadamente 865 GiB libres, cero archivos en el listado de backups y cero tareas de backup configuradas al tomar la muestra. ERPNext tenía dos juegos locales del 15 de septiembre de 2026. En n8n se revisó el directorio del despliegue sin hallar dumps de PostgreSQL. Otros destinos, integridad, copias externas y restauración pendientes.
- [VPN #2](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/2) y [seguridad #5](https://github.com/SeguriTIC-Consultores/seguritic-2.0/issues/5): pendientes el arranque automático de VM102, persistencia de tailscaled, ACL y ciclo de vida de credenciales. Mantener abiertos los issues.

## Resultado de la consola autorizada de pve01

- DATA-HDD activo con 862,1 GiB disponibles y 0,78 % de uso. local-lvm activo con 56,7 GiB disponibles y 56,39 % de uso. Salud física pendiente.
- El listado de DATA-HDD muestra un archivo de VM100 del 3 de diciembre a las 16:36:18 según el reloj del nodo, de 3.596.912.587 bytes. La tarea terminó con estado OK. Quedan pendientes la integridad y la restauración.
- El historial muestra tareas vzdump para VM100 y VM101. La tarea de VM101 empezó a las 16:37:25 según el nodo, y terminó con unexpected status. El último mensaje del log muestra 44 % (35,6 GiB de 80 GiB), sin error explícito ni cierre. Correlacionar el intervalo de la tarea con el journal del nodo para identificar la causa. En esa captura no figura archivo de VM101 ni VM102 en DATA-HDD. La consulta de jobs no mostró filas.
- VM102 estaba en ejecución y tiene onboot: 1. Quedan pendientes el estado y la habilitación de tailscaled dentro de la VM.

El reintento autorizado de VM101 desde la interfaz de Proxmox, el 3 de diciembre a las 21:52 según el nodo, terminó con TASK OK en 3 min 28 s. Destino DATA-HDD, modo Snapshot, compresión ZSTD. El registro reportó 12,05 GB de archivo. Integridad y restauración pendientes.

Para consultar el resultado sin truncar el UPID, ejecutar `pvesh get /nodes/pve01/tasks --typefilter vzdump --limit 10 --output-format json-pretty`. Usar el UPID completo de cada tarea en `pvesh get "/nodes/pve01/tasks/$UPID/status"` y, si el resultado indica error, en `pvesh get "/nodes/pve01/tasks/$UPID/log" --limit 100`.

## Validación de integridad y capacidad

Desde la consola de pve01, zstd -t procesó completos los dos archivos .vma.zst de VM100 y VM101 sin errores. La comprobación valida la lectura y descompresión de ambas copias. Falta restaurar y arrancar las VM en aislamiento y verificar sus aplicaciones.

La muestra del nodo registró 8,4 GiB de RAM disponibles y aproximadamente 56,7 GiB libres en local-lvm. Cada disco virtual tiene 80 GiB nominales. DATA-HDD tenía aproximadamente 850 GiB libres y está configurado como destino de backups. La consulta posterior `pvesm status --content images` confirmó que DATA-HDD también admite imágenes de disco y tenía cerca de 850 GiB disponibles. El disco físico que lo aloja, /dev/sdb, reportó SMART PASSED en la consulta general. Con aprobación del operador, se restauró VM100 en DATA-HDD como VM900 (`restore-test-automation-01`). La lectura del disco llegó a 100 % en 65 segundos según qmrestore. Antes de arrancar se retiró su única interfaz virtual y se deshabilitó el arranque automático. Ubuntu llegó a la pantalla de inicio de sesión, PostgreSQL aceptó conexiones y n8n devolvió status ok en /healthz/readiness. La CLI de n8n leyó 3 flujos y descartó la salida en /dev/null. Pendientes las pruebas con integraciones externas y la copia externa.

Con aprobación del operador, se restauró VM101 en DATA-HDD como VM901 (`restore-test-erpnext-01`). La lectura del disco llegó a 100 % en 414 segundos. Se retiró su única interfaz virtual y se deshabilitó el arranque automático antes de iniciar. Ubuntu llegó a la pantalla de inicio de sesión, el healthcheck de MariaDB confirmó conexión e InnoDB inicializado, y la consulta local a `/api/method/ping` devolvió `pong` con el hostname exacto del sitio. `bench list-apps` confirmó Frappe 16.34.0, ERPNext 16.35.0, Helpdesk 1.30.1, HRMS 16.18.1 y Telephony 0.0.1. La prueba usó el respaldo de VM y consultas locales. La recuperación a partir de respaldos propios de aplicación sigue pendiente.

## Consultas de solo lectura

Desde Windows con Tailscale, ejecutar las consultas siguientes con `Test-NetConnection -ComputerName <IP> -Port <puerto> -InformationLevel Quiet`: 192.168.0.200:8006, 192.168.0.210:5678 y 192.168.0.220:8080. Validar los health checks por los nombres habituales con la confianza TLS correspondiente. Para ERPNext, comprobar que `/api/method/ping` devuelve pong para el sitio esperado.

Desde consola administrativa ya autorizada de pve01, si MCP/API no están disponibles:

```sh
pvesh get /nodes/pve01/status
pvesm status
findmnt /mnt/pve/DATA-HDD
pvesm list DATA-HDD --content backup
pvesh get /cluster/backup
pvesh get /nodes/pve01/tasks --typefilter vzdump --limit 30
qm status 102
qm config 102 | awk '/^(onboot|startup|boot|memory|cores):/'
pvesh get /nodes/pve01/disks/list
```

Repetir `pvesm list ID --content backup` para cada destino activo con contenido backup. Si smartmontools ya está disponible, contrastar salud con `smartctl -H /dev/sdb` previo cotejo del dispositivo montado. Desde consola autorizada de VM102:

```sh
systemctl is-enabled tailscaled
systemctl is-active tailscaled
tailscale status --peers=false
sysctl net.ipv4.ip_forward
```

Contrastar rutas anunciadas y aprobadas en la consola de Tailscale. Para n8n, inventariar montajes sin mostrar variables y listar artefactos en los destinos de backup configurados. Para ERPNext, listar por fecha y tamaño los archivos en sites/*/private/backups del contenedor backend y en el destino externo, si existe. Compartir únicamente metadatos.

```sh
# En automation-01
docker inspect -f '{{range .Mounts}}{{println .Type .Source .Destination}}{{end}}' seguritic-n8n seguritic-postgres
# En erpnext-01
docker compose -f /opt/frappe/gitops/erpnext-hrms.yml exec -T backend sh -c 'find sites -path "*/private/backups/*" -type f -printf "%TY-%Tm-%Td %TH:%TM %s %p\n"'
```

## Token de auditoría, sujeto a aprobación

Confirmar primero si ya existe un token equivalente en el gestor de secretos. En Datacenter → Permissions, crear usuario dedicado en realm pve sin contraseña de acceso interactivo y token con separación de privilegios y expiración inicial de 30 días. Crear tres roles de un solo privilegio y asignarlos tanto al usuario como al token en rutas exactas, sin propagación:

| Privilegio | Ruta |
| --- | --- |
| Sys.Audit | /nodes/pve01 |
| VM.Audit | /vms/100, /vms/101, /vms/102 por separado |
| Datastore.Audit | /storage/DATA-HDD y cada destino de backup confirmado, por separado |

Guardar el secreto de una sola visualización en el gestor autorizado, fuera de Git, historial y registros. Inyectar el encabezado Authorization mediante el gestor: `PVEAPIToken=usuario@pve!token=SECRETO`. Usar HTTPS con un nombre cubierto por el certificado y una CA de confianza. Verificar con GET `/api2/json/access/permissions`, `/api2/json/nodes/pve01/status`, `/api2/json/nodes/pve01/qemu/102/config` y `/api2/json/nodes/pve01/storage/DATA-HDD/content?content=backup`. Esperar HTTP 200 para los recursos autorizados y revisar permisos efectivos para descartar escritura. Si el listado de backups exige facultades adicionales o el listado de tareas/jobs requiere un ámbito global, obtener la evidencia desde la consola autorizada. Consultar el esquema de la versión instalada. No probar escrituras en producción.

## Propuesta 3-2-1 para aprobación

1. Copia primaria en producción. Diario 00:30, respaldar ERPNext (SQL, archivos públicos y privados, configuración protegida y versión de imagen) y n8n (dump consistente de PostgreSQL, datos persistentes, archivos binarios según configuración y clave de cifrado en el gestor de secretos). Incluir procedimiento de recuperación de VM102 por consola, con reinscripción controlada a Tailscale si es necesaria.
2. Diario 02:00, después de validar la finalización de las copias de aplicaciones, respaldar las VM 100, 101 y 102 secuencialmente a DATA-HDD. Inventariar discos excluidos y confirmar consistencia. Medir tamaño y duración del primer ciclo antes de establecer la retención. Candidata local de hasta 7 diarios, ajustada al espacio real y con margen libre operativo inicial del 20 %. Evitar podas automáticas antes de verificar una segunda copia recuperable.
3. Diario 04:00, tras terminar las copias locales, transferir en forma cifrada a un destino externo independiente con retención protegida y credenciales separadas. Candidata externa: 7 diarios, 4 semanales y 3 mensuales, sujeta a capacidad. Horarios propuestos para Bogotá. Alertar si falla una etapa o si la última copia verificada supera 24 horas.
4. Verificar integridad por ciclo y realizar prueba inicial de restauración tras disponer de una copia verificada y capacidad aislada aprobada. Repetir mensualmente. Probar restauración de VM y recuperación de cada aplicación desde sus propios archivos y base de datos. Aislar webhooks, correo y la identidad VPN. Registrar fecha de copia, resultado, tiempo de recuperación y pérdida de datos observada. La capacidad actual para restaurar o instalar staging sigue pendiente de medición.

Referencias técnicas: [Administración de usuarios Proxmox](https://pve.proxmox.com/pve-docs/chapter-pveum.html), [visor API](https://pve.proxmox.com/pve-docs/api-viewer/index.html).

## Preparación de la visita a la oficina

1. Confirmar acceso a la consola local de pve01 antes de respaldar VM102. Comprobar `qm status 102`, `pvesm status` y que no haya una tarea de backup activa. Desde VM102, registrar `systemctl is-active tailscaled` y `systemctl is-enabled tailscaled`. Con aprobación para el respaldo, usar Snapshot y ZSTD en DATA-HDD. Revisar TASK OK, ejecutar `zstd -t -- <archivo-vm102.vma.zst>` y comprobar desde Windows que la VPN conserva las tres rutas /32. El archivo de VM102 puede contener identidad VPN y se debe proteger como credencial.
2. Identificar el NAS, su ubicación física y qué cuenta administra su almacenamiento. Registrar capacidad libre, estado del volumen, destino dedicado, retención y una cuenta de acceso limitada. Si está en la oficina, es un destino físico separado de pve01 y la copia fuera de la oficina sigue pendiente. Confirmar cifrado, custodia separada de la clave y destino autorizado antes de transferir archivos. Empezar por VM100 y VM101, guardar SHA-256 de origen, recalcular en destino y comparar.
3. Preparar la copia de aplicación de ERPNext desde la consola autorizada de erpnext-01. Inventariar los archivos existentes con los comandos de este documento. Confirmar espacio temporal, nombre del sitio y opciones disponibles ejecutando `docker exec erpnext-backend-1 bench --site erp.seguriticonsultores.com backup --help`. La primera ejecución aprobada debe incluir SQL y archivos públicos y privados, más configuración protegida. Registrar fecha, tamaño y destino de los artefactos.
4. Preparar la copia de aplicación de n8n desde la consola autorizada de automation-01. Inventariar montajes con docker inspect y comprobar que `docker exec seguritic-postgres pg_dump --version` responde. Verificar el método de autenticación local en el gestor de secretos. La primera ejecución aprobada debe incluir dump en formato personalizado, datos persistentes y clave de cifrado custodiada por separado. Comprobar el catálogo con pg_restore --list y probar una restauración aislada. Hacerlo en paralelo con la identificación del NAS, manteniendo las copias que se generen en un destino protegido.

## Comprobaciones en producción — 4 de diciembre

- VM100: 55 GiB reportados disponibles en la raíz. `pg_dump` 16.15 disponible en el contenedor de PostgreSQL. Docker lista los volúmenes locales `seguritic-automation_n8n_data` y `seguritic-automation_postgres_data`. Falta confirmar tamaño y montajes efectivos, y preparar el método de autenticación sin exponer secretos.
- VM101: 30 GiB reportados disponibles en la raíz. Bench confirma las opciones `--with-files`, `--compress` y `--backup-path`. El directorio estándar del sitio contiene dos juegos del 15 de septiembre, con SQL, archivos públicos y privados y configuración. Falta comprobar otros destinos. Las consultas no generaron archivos ni iniciaron respaldos.

### Inventario final de solo lectura

- `tailscaled` en VM102 reportó `active` y `enabled`. Su copia queda pendiente de acceso local de recuperación.
- Proxmox devolvió `[]` para trabajos programados. `local` no contiene respaldos y `DATA-HDD` contiene los de VM100 y VM101, 16.540.461.323 bytes en total. Espacio disponible en DATA-HDD en la muestra: ~804 GiB.
- Docker reportó aproximadamente 81,64 MB en el volumen de PostgreSQL y 2,84 kB en el volumen de n8n. Los tamaños son del almacenamiento local, no estimaciones exactas del dump.
- Los directorios private y private/backups de ERPNext se observaron con permisos 0755, y los JSON históricos de configuración con 0644. Los permisos efectivos dependen de las rutas superiores y los volúmenes. Preparar las nuevas copias en un destino con acceso restringido antes de generarlas.

Huellas SHA-256 calculadas en el origen. Al copiar, repetir sha256sum en ambos extremos y cotejar:

```
6f5e5bfbb1f031776ed062f65925087b3ca0d458d84095445ab1ed1bd1e688aa  vzdump-qemu-100-2026_12_03-16_36_18.vma.zst
ab71e33950d373318d73b3464f4240c95de620cef96b4d505ff4b1a89e07d8b7  vzdump-qemu-101-2026_12_03-21_52_00.vma.zst
```

## Respaldo local de aplicación ERPNext — 4 de diciembre

Bench terminó con código 0 y generó, en `sites/<sitio>/private/protected-backup-2026-12-04` (modo 0700, propietario frappe), un SQL comprimido de 1,3 MiB, un archivo público de 144 bytes, uno privado de 4,1 KiB y un JSON de configuración de 282 bytes. `gzip -t` devolvió código 0 para los tres comprimidos y el JSON pasó la validación sintáctica sin imprimir su contenido. Antes de ejecutar Bench se preservaron los juegos de septiembre en el subdirectorio protegido `historico`, porque Bench ejecuta la limpieza de copias antiguas del destino habitual. Quedan pendientes la restauración aislada desde estos archivos y una copia externa cifrada.
