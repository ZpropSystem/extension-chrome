# 🔧 Documentación Técnica - WhatsApp Operator Mode

## Arquitectura General

### Componentes Principales

```
┌─────────────────────────────────────────────────┐
│                Chrome Browser                   │
├─────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────────────┐    │
│  │  Popup UI    │  │   Background SW      │    │
│  │ (popup.html) │←→│  (background.js)     │    │
│  └──────────────┘  └──────────────────────┘    │
│         ↓                     ↓                  │
│  ┌─────────────────────────────────────────┐   │
│  │      Chrome Storage API (sync)          │   │
│  └─────────────────────────────────────────┘   │
└─────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────┐
│            WhatsApp Web Tab                     │
├─────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────────────┐    │
│  │ Content.js   │←→│   WhatsApp DOM       │    │
│  │ (injected)   │  │   (manipulated)      │    │
│  └──────────────┘  └──────────────────────┘    │
│  ┌──────────────┐                               │
│  │  Styles.css  │ → Applied to page             │
│  └──────────────┘                               │
└─────────────────────────────────────────────────┘
```

---

## Flujo de Datos

### 1. Inicialización

```javascript
// Sequence: Page Load → Extension Init
1. WhatsApp Web carga
2. content.js se inyecta (document_idle)
3. styles.css se aplica
4. OperatorMode.init() ejecuta:
   a. Carga configuración desde chrome.storage
   b. Activa modo si config.enabled === true
   c. Setup botón toggle
   d. Setup MutationObserver
   e. Setup message listener
```

### 2. Activación/Desactivación

```javascript
// User clicks toggle button
User → Toggle Button → OperatorMode.toggle()
  ├─> if (active) → deactivate()
  │     ├─> Remove DOM modifications
  │     ├─> Remove custom elements
  │     └─> Update UI state
  └─> if (!active) → activate()
        ├─> applyNoiseReduction()
        ├─> applyVisualPrioritization()
        ├─> applyIntelligentFilters()
        ├─> applyProductivityEnhancements()
        └─> Update UI state
```

### 3. Sincronización de Configuración

```javascript
// Config change flow
Popup UI → Change Setting → popup.js
  └─> chrome.storage.sync.set()
       └─> background.js (listener)
            └─> chrome.tabs.sendMessage()
                 └─> content.js → updateConfig()
                      └─> Reapply all layers
```

---

## Módulos del Content Script

### Core Engine (`OperatorMode` object)

```javascript
const OperatorMode = {
  // Lifecycle
  init()              // Inicialización principal
  activate()          // Activar todas las capas
  deactivate()        // Desactivar todas las capas
  toggle()            // Switch on/off
  
  // Layers (aplicadas en orden)
  applyNoiseReduction()              // Capa 1
  applyVisualPrioritization()        // Capa 2
  applyIntelligentFilters()          // Capa 3
  applyProductivityEnhancements()    // Capa 4
  
  // Remove functions (cleanup)
  removeNoiseReduction()
  removeVisualPrioritization()
  removeFilters()
  removeProductivityEnhancements()
  
  // UI Components
  setupToggleButton()
  updateToggleButton()
  createQuickStatsPanel()
  updateQuickStats()
  createFrequentContactsBar()
  
  // Utilities
  applyTimeBadges()
  formatTimeAgo()
  
  // System
  setupMutationObserver()
  loadConfig()
  saveConfig()
  setupMessageListener()
}
```

---

## Estrategia de Selectores

### Filosofía: Triple Fallback

Cada selector crítico tiene 3 niveles:

```javascript
const SELECTORS = {
  targetElement: {
    primary: 'selector-mas-especifico',    // Nivel 1: Más confiable
    fallback: 'selector-alternativo',       // Nivel 2: Backup
    alt: 'selector-generico'                // Nivel 3: Último recurso
  }
}
```

### Implementación Robusta

```javascript
function safeQuery(selectorConfig, context = document) {
  if (typeof selectorConfig === 'string') {
    return context.querySelector(selectorConfig);
  }
  
  const selectors = [
    selectorConfig.primary,
    selectorConfig.fallback,
    selectorConfig.alt
  ].filter(Boolean);
  
  for (const selector of selectors) {
    try {
      const element = context.querySelector(selector);
      if (element) return element;
    } catch (e) {
      console.warn(`Selector failed: ${selector}`, e);
    }
  }
  
  return null;
}
```

### Tabla Completa de Selectores

| Target | Primary | Fallback | Alt | Notes |
|--------|---------|----------|-----|-------|
| Chat List | `#pane-side` | `[data-testid="chat-list"]` | `div[role="grid"]` | Container principal |
| Chat Item | `div[data-testid^="cell-frame-container"]` | `div[role="row"]` | `.chat-item` | Cada conversación |
| Archived Section | `div[data-testid="archived"]` | `div[aria-label*="Archived"]` | `div[title*="Archivado"]` | Sección archivados |
| Unread Badge | `span[data-testid="icon-unread-count"]` | `span[aria-label*="unread"]` | - | Badge verde |
| Message Preview | `span[data-testid="last-msg-status"]` | `span.matched-text` | - | Preview texto |
| Group Indicator | `img[alt*="group"]` | `span[data-testid="default-group"]` | - | Icono grupo |
| Pinned Indicator | `[data-testid="pinned"]` | `[aria-label*="pinned"]` | - | Chat fijado |
| Time Element | `span[data-testid="msg-time"]` | `span[title]` | - | Timestamp |
| Search Box | `div[contenteditable="true"]` | `[data-testid="search"]` | - | Barra búsqueda |

---

## Atributos de Datos Personalizados

### Sistema de Marcado

La extensión usa data attributes para trackear modificaciones:

```javascript
// Elementos ocultos completamente
element.setAttribute('data-operator-hidden', 'true');

// Elementos con opacidad reducida
element.setAttribute('data-operator-dimmed', 'true');

// Sistema de prioridades
element.setAttribute('data-operator-priority', 'high|medium|low');

// Elementos filtrados
element.setAttribute('data-operator-filtered', 'group|archived|...');

// Elementos colapsados
element.setAttribute('data-operator-collapsed', 'true');

// Elementos creados por extensión
element.setAttribute('data-operator-element', 'true');
```

### Queries por Data Attributes

```javascript
// Encontrar todos los elementos modificados
const modified = document.querySelectorAll('[data-operator-hidden]');
const dimmed = document.querySelectorAll('[data-operator-dimmed]');
const priority = document.querySelectorAll('[data-operator-priority]');

// Cleanup
modified.forEach(el => {
  el.style.display = '';
  el.removeAttribute('data-operator-hidden');
});
```

---

## Sistema de Priorización Visual

### Lógica de Detección

```javascript
// Priority Algorithm
chatItems.forEach(chat => {
  const hasBadge = chat.querySelector(SELECTORS.badges.unread);
  const isPinned = chat.querySelector('[data-testid="pinned"]');
  
  if (hasBadge) {
    // HIGH: Mensajes no leídos
    chat.classList.add('operator-priority-high');
    chat.setAttribute('data-operator-priority', 'high');
  } else if (isPinned) {
    // MEDIUM: Chats fijados sin mensajes
    chat.classList.add('operator-priority-medium');
    chat.setAttribute('data-operator-priority', 'medium');
  } else {
    // LOW: Resto
    chat.classList.add('operator-priority-low');
    chat.setAttribute('data-operator-priority', 'low');
  }
});
```

### CSS Aplicado

```css
/* HIGH Priority */
[data-operator-priority="high"] {
  background-color: rgba(37, 99, 235, 0.08);
  border-left: 3px solid #2563eb;
  opacity: 1;
  font-weight: 500;
}

/* MEDIUM Priority */
[data-operator-priority="medium"] {
  background-color: rgba(16, 185, 129, 0.05);
  border-left: 2px solid #10b981;
  opacity: 0.9;
}

/* LOW Priority */
[data-operator-priority="low"] {
  opacity: 0.5;
  filter: grayscale(0.3);
}
```

---

## MutationObserver Pattern

### Setup

```javascript
setupMutationObserver() {
  const chatList = safeQuery(SELECTORS.chatList);
  if (!chatList) return;
  
  const observer = new MutationObserver((mutations) => {
    if (!operatorModeActive) return;
    
    // Debounce para performance
    clearTimeout(this.mutationDebounce);
    this.mutationDebounce = setTimeout(() => {
      requestAnimationFrame(() => {
        this.applyNoiseReduction();
        this.applyVisualPrioritization();
        this.applyIntelligentFilters();
      });
    }, 300); // 300ms debounce
  });
  
  observer.observe(chatList, {
    childList: true,      // Nuevos chats
    subtree: true,        // Cambios profundos
    attributes: true,     // Cambios de atributos
    attributeFilter: ['class', 'style']
  });
  
  this.observer = observer;
}
```

### Por Qué Usar MutationObserver

WhatsApp Web es una SPA (Single Page Application) que actualiza el DOM dinámicamente:
- Nuevos mensajes llegan via WebSocket
- Chats se reordenan automáticamente
- Elementos aparecen/desaparecen sin recargar página

El MutationObserver permite **reactivar** modificaciones cuando WhatsApp actualiza el DOM.

---

## Performance Optimizations

### 1. RequestAnimationFrame

```javascript
// BAD: Blocking
this.applyNoiseReduction();
this.applyVisualPrioritization();

// GOOD: Non-blocking
requestAnimationFrame(() => {
  this.applyNoiseReduction();
  this.applyVisualPrioritization();
});
```

### 2. Debouncing

```javascript
// MutationObserver con debounce
clearTimeout(this.mutationDebounce);
this.mutationDebounce = setTimeout(() => {
  // Código costoso aquí
}, 300);
```

### 3. Will-Change CSS

```css
/* GPU acceleration para elementos animados */
.operator-toggle-btn,
.operator-stats-panel {
  will-change: transform;
  transform: translateZ(0); /* Force GPU layer */
}
```

### 4. CSS Containment

```css
/* Limitar repaints/reflows */
[data-testid^="cell-frame"] {
  contain: layout style paint;
}
```

---

## Storage API Usage

### Structure

```javascript
// Schema completo
{
  operatorConfig: {
    enabled: boolean,
    filters: {
      hideArchived: boolean,
      hideGroups: boolean,
      hideBadges: boolean,
      hidePreviews: boolean,
      collapseInactiveGroups: boolean,
      highlightUnread: boolean
    },
    visual: {
      mode: 'default' | 'night' | 'highContrast',
      fontSize: 'small' | 'normal' | 'large',
      spacing: 'compact' | 'normal' | 'comfortable'
    },
    productivity: {
      showTimeBadges: boolean,
      showQuickStats: boolean,
      showFrequentContacts: boolean
    }
  }
}
```

### Load/Save Pattern

```javascript
// Load (async)
async loadConfig() {
  try {
    const result = await chrome.storage.sync.get('operatorConfig');
    if (result.operatorConfig) {
      currentConfig = { ...DEFAULT_CONFIG, ...result.operatorConfig };
    }
  } catch (e) {
    console.warn('Failed to load config:', e);
  }
}

// Save (async)
async saveConfig() {
  try {
    await chrome.storage.sync.set({ operatorConfig: currentConfig });
  } catch (e) {
    console.warn('Failed to save config:', e);
  }
}
```

---

## Message Passing

### Content ↔ Popup

```javascript
// Popup → Content
chrome.tabs.sendMessage(tabId, {
  action: 'toggle' | 'updateConfig' | 'getStatus',
  config: { ... } // if updateConfig
}, (response) => {
  // Handle response
});

// Content → Response
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'toggle':
      this.toggle();
      sendResponse({ success: true, active: operatorModeActive });
      break;
    // ...
  }
  return true; // Keep channel open for async
});
```

### Background ↔ Content

```javascript
// Background notifica cambio de config
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'sync' && changes.operatorConfig) {
    chrome.tabs.query({ url: 'https://web.whatsapp.com/*' }, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          action: 'updateConfig',
          config: changes.operatorConfig.newValue
        });
      });
    });
  }
});
```

---

## Testing Strategies

### Manual Testing Checklist

```markdown
- [ ] Activar/desactivar con botón toggle
- [ ] Verificar persistencia de config (cerrar/abrir popup)
- [ ] Enviar mensaje → verificar reordenamiento funciona
- [ ] Recibir mensaje → verificar priorización funciona
- [ ] Archivar chat → verificar sección oculta
- [ ] Fijar chat → verificar barra frecuentes actualiza
- [ ] Cambiar modo visual → verificar estilos cambian
- [ ] Cambiar tamaño texto → verificar se aplica
- [ ] Refrescar página → verificar estado persiste
- [ ] Abrir múltiples tabs WhatsApp → verificar sync
```

### Console Debugging

```javascript
// Todos los logs usan prefijo [Operator Mode]
console.log('[Operator Mode] Initializing...');
console.warn('[Operator Mode] Selector failed:', selector);
console.error('[Operator Mode] Fatal error:', error);

// Para debug, agregar:
window.OperatorMode = OperatorMode; // Exponer objeto global

// Luego en console:
OperatorMode.toggle();
OperatorMode.updateQuickStats();
```

---

## Extending Functionality

### Agregar Nuevo Filtro

1. **Definir selector**:
```javascript
const SELECTORS = {
  // ...existing
  myNewElement: {
    primary: 'div.new-element',
    fallback: '[data-testid="new-element"]'
  }
}
```

2. **Agregar lógica en applyIntelligentFilters**:
```javascript
applyIntelligentFilters() {
  // ... existing code
  
  // New filter
  if (config.hideMyElement) {
    const elements = safeQueryAll(SELECTORS.myNewElement);
    elements.forEach(el => {
      el.style.display = 'none';
      el.setAttribute('data-operator-hidden', 'true');
    });
  }
}
```

3. **Agregar opción en popup.html**:
```html
<div class="option">
  <div class="option-info">
    <div class="option-label">Ocultar Mi Elemento</div>
    <div class="option-description">Descripción breve</div>
  </div>
  <div class="toggle-switch" data-config="filters.hideMyElement"></div>
</div>
```

4. **Agregar default config**:
```javascript
const DEFAULT_CONFIG = {
  filters: {
    // ...existing
    hideMyElement: false
  }
}
```

---

## Security Considerations

### Qué NO hacer (Violaciones de ToS)

```javascript
// ❌ NEVER: Interceptar WebSocket
const originalWebSocket = window.WebSocket;
window.WebSocket = function(...args) { /* ... */ };

// ❌ NEVER: Leer mensajes
const messageText = document.querySelector('.message-text').innerText;

// ❌ NEVER: Enviar mensajes programáticamente
sendButton.click();

// ❌ NEVER: Modificar lógica interna
WhatsApp.sendMessage = function() { /* ... */ };
```

### Qué SÍ hacer (Permitido)

```javascript
// ✅ OK: Manipular CSS
element.style.display = 'none';
element.classList.add('my-class');

// ✅ OK: Leer atributos visuales
const isUnread = element.querySelector('[aria-label*="unread"]');

// ✅ OK: Crear elementos UI propios
const myButton = document.createElement('button');
document.body.appendChild(myButton);

// ✅ OK: Event listeners en elementos UI
myButton.addEventListener('click', () => { /* ... */ });
```

---

## Common Pitfalls

### 1. Memory Leaks

```javascript
// BAD: Event listener nunca removido
element.addEventListener('click', handler);

// GOOD: Cleanup en deactivate
this.handlers = [];
const handler = () => { /* ... */ };
element.addEventListener('click', handler);
this.handlers.push({ element, event: 'click', handler });

// Cleanup:
this.handlers.forEach(({ element, event, handler }) => {
  element.removeEventListener(event, handler);
});
```

### 2. Race Conditions

```javascript
// BAD: Asumir elemento existe
const element = document.querySelector('#my-element');
element.style.display = 'none'; // Error si null

// GOOD: Verificar existencia
const element = safeQuery(SELECTORS.myElement);
if (element) {
  element.style.display = 'none';
}
```

### 3. CSS Specificity Wars

```javascript
// BAD: !important innecesario
element.style.setProperty('display', 'none', 'important');

// GOOD: Clases con especificidad adecuada
body.operator-mode-active [data-operator-hidden] {
  display: none;
}
```

---

## Deployment Checklist

### Pre-Release

- [ ] Testear en Chrome Stable
- [ ] Testear en diferentes tamaños de pantalla
- [ ] Verificar zero memory leaks (Chrome DevTools → Memory)
- [ ] Verificar zero console errors
- [ ] Minificar código (opcional)
- [ ] Comprimir iconos
- [ ] Actualizar version en manifest.json
- [ ] Actualizar CHANGELOG.md

### Chrome Web Store Submission

- [ ] Crear cuenta de desarrollador
- [ ] Preparar screenshots (1280x800 o 640x400)
- [ ] Escribir descripción corta (132 chars max)
- [ ] Escribir descripción detallada
- [ ] Definir categoría: Productivity
- [ ] Configurar privacy policy
- [ ] Subir ZIP del código
- [ ] Completar formulario de review
- [ ] Pagar fee de $5 USD (one-time)

---

## Recursos Útiles

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Migration](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [Content Scripts](https://developer.chrome.com/docs/extensions/mv3/content_scripts/)
- [Storage API](https://developer.chrome.com/docs/extensions/reference/storage/)
- [Message Passing](https://developer.chrome.com/docs/extensions/mv3/messaging/)

---

**Última actualización**: 2024-02-03  
**Maintainer**: Developer team  
**License**: MIT
