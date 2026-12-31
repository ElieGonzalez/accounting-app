# Original User Request

## Initial Request — 2026-09-16T18:08:49Z

Implementar y completar integralmente las 4 fases de optimización, estabilidad y ampliación en la aplicación contable Next.js + Supabase (contadores-app), aplicando estrictas medidas de seguridad y autorización en cada componente.

Working directory: /home/elie/Documentos/contadores-app
Integrity mode: development

## Requirements

### R1. Estabilidad y Corrección de Tipos TypeScript (Fase 1)
- Resolver los 17 errores de tipado en src/app/(dashboard)/dashboard/reports/new/page.tsx originados por la interacción entre zodResolver y react-hook-form con valores por defecto numéricos/vacíos.
- Corregir el componente <DropdownMenuTrigger> en src/components/dashboard/dashboard-shell.tsx para eliminar la incompatibilidad con la propiedad asChild.
- Garantizar que la comprobación de tipos con TypeScript (npx tsc --noEmit) compile limpiamente con 0 errores en todo el proyecto.

### R2. Dashboard Contable en Vivo con Métricas y Asientos Recientes (Fase 2)
- Reemplazar los valores provisionales (—) en src/app/(dashboard)/dashboard/page.tsx:
  - Reportes este Mes: Conteo real en base de datos de los reportes generados desde el primer día del mes actual.
  - Tasa BCV Hoy: Consulta en tiempo real de la tasa oficial del día a través de /api/bcv-rate.
- Convertir la sección estática de "Asientos Recientes" en una tabla funcional que consulte y muestre los últimos 5 reportes generados (cliente, tipo, montos en Bs. y USD, fecha y enlace para descargar el archivo).
- Añadir botones de acceso rápido en la cabecera del Dashboard ("Emitir Certificación" y "Registrar Cliente").

### R3. Módulo de Configuración del Despacho y Seguridad (Fase 3)
- Desarrollar la vista /dashboard/settings para consultar y actualizar la tabla accountant_settings:
  - Datos profesionales del contador: Nombre completo, CPC, Dirección, Teléfono y Correo de contacto.
  - Interruptor maestro de activación del sistema (is_app_active), accesible y editable estrictamente por usuarios con rol super_admin.
- Enlazar la ruta "Configuración" en la barra de navegación lateral en src/components/dashboard/dashboard-shell.tsx.
- Aplicar validación de esquema con Zod en los formularios y verificación de permisos a nivel de sesión y servidor.

### R4. Directorio de Clientes y Gestión de Reportes (Fase 4)
- Directorio de Clientes (/dashboard/clients):
  - Implementar un buscador en tiempo real para filtrar la lista instantáneamente por Nombre, Cédula/RIF o Teléfono.
  - Crear la funcionalidad de edición para clientes existentes mediante un modal interactivo o ruta dedicada /dashboard/clients/[id]/edit.
  - Agregar un botón de acción rápida "Generar Reporte" en cada fila del cliente que redirija a /dashboard/reports/new?client_id=ID.
- Formulario de Nuevo Reporte (/dashboard/reports/new):
  - Detectar el parámetro client_id en la URL y preseleccionar automáticamente al cliente en la pestaña de cliente existente.
  - Validar visualmente que el formulario limite la adición a un máximo de 5 ítems de ingresos (con mensaje de advertencia si se intenta superar).
- Listado de Reportes (/dashboard/reports):
  - Incorporar buscador por cliente y filtro por rango de fechas.
  - Añadir un modal o panel de detalles para inspeccionar el desglose de los conceptos e importes sin tener que descargar el archivo.

### R5. Seguridad Integral de la Aplicación
- Sanitizar todas las entradas y validar rigurosamente con esquemas Zod en cliente y servidor.
- Asegurar que las operaciones sensibles (activación de app, edición de configuraciones globales) verifiquen el rol del usuario autenticado (super_admin).
- Proteger contra accesos no autorizados mediante middleware y comprobaciones de sesión activas.

## Acceptance Criteria
- [ ] npx tsc --noEmit finaliza con 0 errores en todo el proyecto.
- [ ] Las 4 métricas del Dashboard reflejan datos reales de la base de datos y de la API del BCV.
- [ ] La tabla de Asientos Recientes lista los últimos 5 reportes creados con su enlace de descarga.
- [ ] La pantalla /dashboard/settings permite leer y guardar los datos en accountant_settings.
- [ ] El interruptor de activar/desactivar la aplicación solo es modificable por el rol super_admin.
- [ ] El enlace a "Configuración" aparece visible y funcional en la navegación lateral.
- [ ] El buscador en /dashboard/clients filtra dinámicamente los clientes al escribir.
- [ ] Se puede editar cualquier dato de un cliente y los cambios se persisten en Supabase.
- [ ] El botón "Generar Reporte" desde la tabla de clientes abre el formulario con dicho cliente preseleccionado.
- [ ] El formulario de nuevo reporte previene agregar más de 5 conceptos de ingresos.
- [ ] En /dashboard/reports se puede buscar por cliente y visualizar el modal de detalles del reporte.
