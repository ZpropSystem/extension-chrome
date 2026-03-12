# 🔧 TROUBLESHOOTING - Versión 1.0.1 (Corregida)

## ✅ Correcciones Aplicadas

### Problema 1: "Chat list not found for observation"
**Status**: ✅ CORREGIDO

**Qué se hizo**:
1. Actualizados selectores para WhatsApp Web 2024
2. Agregado sistema de fallback con 4 niveles de selectores
3. Implementado retry logic (10 intentos cada 1 segundo)
4. Mejorado logging para debug

**Nuevos selectores**:
```javascript
chatList: {
  primary: 'div#pane-side',
  fallback: 'div[data-tab="3"]',
  alt: 'div[aria-label*="lista" i]',
  generic: 'div[role="application"] > div > div > div'
}
```

### Problema 2: Badges no se ocultan
**Status**: ✅ CORREGIDO

**Qué se hizo**:
1. Estrategia agresiva de detección de badges
2. Búsqueda por múltiples criterios:
   - `span[aria-label*="no leído"]`
   - `[data-icon="unread-count"]`
   - Regex: `/\d+.*no leído/i`
3. Logging de cantidad de badges encontrados

### Problema 3: Priorización visual no funciona
**Status**: ✅ CORREGIDO

**Qué se hizo**:
1. Detección mejorada de mensajes no leídos (3 estrategias)
2. Detección de chats fijados por múltiples atributos
3. Logging detallado: `X high, Y medium, Z low`

---

## 📋 Verificación Post-Instalación

### 1. Abrir Console de Chrome

1. En WhatsApp Web, presiona `F12`
2. Ve a la pestaña "Console"
3. Busca mensajes con `[Operator Mode]`

### 2. Mensajes Esperados (Éxito)

```
[Operator Mode] Content script loaded successfully
[Operator Mode] Init attempt 1/10
[Operator Mode] WhatsApp Web detected, initializing...
[Operator Mode] Initializing...
[Operator Mode] Config loaded: {enabled: true, ...}
[Operator Mode] Activating...
[Operator Mode] ✓ Found element with: div#pane-side
[Operator Mode] Applying noise reduction...
[Operator Mode] ✓ Found archived by text
[Operator Mode] ✓ Hidden 5 badges
[Operator Mode] ✓ Message previews dimmed
[Operator Mode] ✓ Dimmed 12 inactive chats
[Operator Mode] ✓ Animations disabled
[Operator Mode] Applying visual prioritization...
[Operator Mode] ✓ Prioritization: 3 high, 2 medium, 7 low
[Operator Mode] ✓ MutationObserver configured
```

### 3. Mensajes de Error (Problemas)

Si ves:
```
[Operator Mode] ✗ No element found with any selector
```

**Acción**: WhatsApp cambió estructura. Ver sección "Actualizar Selectores" abajo.

---

## 🚨 Problemas Comunes y Soluciones

### Problema: Extensión no se activa automáticamente

**Síntomas**:
- Botón flotante gris
- Console muestra "Init attempt 10/10" sin éxito

**Solución**:
1. Refrescar página (`Ctrl+R`)
2. Esperar 10-15 segundos (WhatsApp carga lento)
3. Si persiste, click manual en botón flotante

**Verificación**:
```javascript
// En console, ejecutar:
OperatorMode.activate()
```

---

### Problema: Badges aún visibles

**Síntomas**:
- Círculos verdes con números siguen apareciendo
- Console muestra "✓ Hidden 0 badges"

**Diagnóstico**:
```javascript
// En console, ejecutar para ver badges:
document.querySelectorAll('span[aria-label]').forEach(span => {
  const label = span.getAttribute('aria-label');
  if (label) console.log(label);
});
```

**Solución Manual**:
```javascript
// Ocultar todos los spans con números:
document.querySelectorAll('span[aria-label]').forEach(span => {
  const label = span.getAttribute('aria-label') || '';
  if (label.match(/\d+/)) {
    span.style.display = 'none';
  }
});
```

**Fix Permanente**:
Reportar el `aria-label` exacto que ves y actualizaremos el selector.

---

### Problema: Priorización no funciona

**Síntomas**:
- Todos los chats tienen misma opacidad
- No hay bordes azules/verdes
- Console muestra "0 high, 0 medium, X low"

**Diagnóstico**:
```javascript
// Ver si detecta chats:
const chats = document.querySelectorAll('div[role="listitem"]');
console.log(`Total chats: ${chats.length}`);

// Ver primer chat en detalle:
if (chats[0]) {
  console.log('HTML del primer chat:', chats[0].outerHTML.substring(0, 500));
}
```

**Solución**:
El CSS de priorización debe estar aplicado. Verifica:
```javascript
// Verificar que el CSS está cargado:
const style = document.querySelector('style');
console.log('CSS loaded:', style !== null);
```

Si no hay CSS, recargar extensión en `chrome://extensions/`

---

### Problema: MutationObserver no funciona

**Síntomas**:
- Cambios se aplican inicialmente
- Al recibir mensaje nuevo, cambios desaparecen
- Console no muestra "Reapplying modifications"

**Diagnóstico**:
```javascript
// Ver si observer está activo:
console.log('Observer exists:', OperatorMode.observer !== undefined);
```

**Solución**:
1. Desactivar y reactivar con botón flotante
2. Si persiste, ejecutar manualmente:
```javascript
OperatorMode.setupMutationObserver();
```

---

## 🔍 Debug Avanzado

### Ver Estado Completo

```javascript
// En console:
console.log('Active:', operatorModeActive);
console.log('Config:', currentConfig);
console.log('Observer:', OperatorMode.observer);
```

### Forzar Aplicación Manual

```javascript
// Aplicar todas las capas manualmente:
OperatorMode.applyNoiseReduction();
OperatorMode.applyVisualPrioritization();
OperatorMode.applyIntelligentFilters();
```

### Ver Selectores Actuales

```javascript
// Ver qué selectores están configurados:
console.log('Selectores:', SELECTORS);
```

### Testear Selector Específico

```javascript
// Probar si un selector funciona:
const result = document.querySelector('TU_SELECTOR_AQUI');
console.log('Encontrado:', result !== null, result);
```

---

## 📝 Actualizar Selectores (Si WhatsApp Cambia)

### Paso 1: Identificar Nuevo Selector

1. Click derecho en elemento → "Inspeccionar"
2. En DevTools, buscar atributos únicos:
   - `data-testid="..."`
   - `aria-label="..."`
   - `class="..."`

### Paso 2: Actualizar content.js

Abrir `content.js` y buscar `const SELECTORS = {`

Actualizar el selector problemático:

```javascript
// ANTES (no funciona):
badges: {
  unread: 'span[data-testid="icon-unread-count"]',
}

// DESPUÉS (nuevo selector):
badges: {
  unread: 'span[data-icon="badge-new"]', // Ejemplo
  fallback: 'span[aria-label*="mensaje" i]',
  alt: 'span[class*="badge"]'
}
```

### Paso 3: Recargar Extensión

1. `chrome://extensions/`
2. Click en ícono de reload ⟳
3. Refrescar WhatsApp Web

---

## 🆘 Reportar Bug

Si ninguna solución funciona:

### Información a Incluir

1. **Versión de Chrome**: `chrome://version/`
2. **Console logs**: Copiar todos los mensajes `[Operator Mode]`
3. **HTML del elemento**: 
```javascript
// Para badges:
const badge = document.querySelector('span[aria-label*="no leído"]');
if (badge) console.log(badge.outerHTML);
```
4. **Screenshot** de DevTools mostrando:
   - Console con errores
   - Elements tab con estructura HTML
5. **Configuración actual**:
```javascript
console.log(JSON.stringify(currentConfig, null, 2));
```

### Formato de Reporte

```
PROBLEMA: [Descripción breve]

NAVEGADOR: Chrome 120.0.6099.109

PASOS PARA REPRODUCIR:
1. Abrir WhatsApp Web
2. Activar extensión
3. [Qué haces]

RESULTADO ESPERADO: [Qué debería pasar]
RESULTADO ACTUAL: [Qué pasa]

LOGS:
[Pegar console logs aquí]

HTML:
[Pegar outerHTML del elemento aquí]
```

---

## ✅ Checklist de Solución

- [ ] Refrescado WhatsApp Web
- [ ] Verificado extensión activa en `chrome://extensions/`
- [ ] Esperado 15 segundos después de cargar
- [ ] Revisado Console para errores
- [ ] Probado click manual en botón flotante
- [ ] Intentado desactivar/activar
- [ ] Recargado extensión
- [ ] Probado en ventana incógnito (sin otras extensiones)
- [ ] Verificado que WhatsApp Web funciona normal sin extensión

Si completaste todos y sigue sin funcionar, es hora de reportar bug con toda la info.

---

## 🔄 Rollback a Versión Anterior

Si las correcciones causaron nuevos problemas:

1. Desinstalar extensión actual
2. Descargar versión anterior (si existe)
3. Cargar versión anterior en Chrome
4. Reportar qué funcionaba antes y dejó de funcionar

---

**Última actualización**: 2024-02-03 v1.0.1  
**Correcciones**: Selectores actualizados, retry logic, logging mejorado
