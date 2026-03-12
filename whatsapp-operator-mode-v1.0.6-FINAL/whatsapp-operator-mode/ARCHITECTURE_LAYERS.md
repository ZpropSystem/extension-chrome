# 🏗️ ARQUITECTURA DE CAPAS - WhatsApp Operator Mode v1.0.6+

## El Nuevo Enfoque: Sistema de Capas

**Antes (v1.0.5)**: Intentaba "clicking-through" a WhatsApp Web - mostraba y ocultaba interfaz constantemente ❌

**Ahora (v1.0.6+)**: Sistema de 3 capas - todo funciona en background, solo muestra lo necesario ✅

---

## 📊 Diagrama de Capas

```
╔════════════════════════════════════════════════════════════════════════╗
║                          NAVEGADOR (100% visible)                     ║
║                                                                        ║
║  ╔══════════════════════════════════════════════════════════════════╗ ║
║  ║  CAPA 3: ZONA DE CHAT (#main)                                   ║ ║
║  ║  ─────────────────────────────────────────────────────────────  ║ ║
║  ║  • VISIBLE: Sí (fixed, left: 30%, z-index: 100)               ║ ║
║  ║  • FUNCIÓN: Mostrar el chat abierto                           ║ ║
║  ║  • CONTENIDO: Mensajes, info del chat                         ║ ║
║  ║  • ANCHO: calc(100% - 30%) - ocupa el lado derecho          ║ ║
║  ║  • En tu diseño: Zona de conversación + info del chat        ║ ║
║  ╚══════════════════════════════════════════════════════════════════╝ ║
║                                                                        ║
║  ╔═══════════════════════════════════╗                               ║
║  ║  CAPA 2: PANEL PERSONALIZADO     ║  CAPA 3 (continuación)        ║
║  ║  ──────────────────────────────  ║                               ║
║  ║  • VISIBLE: Sí (fixed, left: 0)║                               ║
║  ║  • z-index: 2000                ║                               ║
║  ║  • FUNCIÓN: Selector de chats   ║                               ║
║  ║  • CONTENIDO: Lista de chats    ║                               ║
║  ║  • DISEÑO: Minimalista + estados║                               ║
║  ║  • ANCHO: 30% (max 420px)       ║                               ║
║  ║                                 ║                               ║
║  ║  📋 Todos los Chats (Normal)   ║                               ║
║  ║  🤝 Modo Reunión (Filtrado)    ║                               ║
║  ║  🎯 Modo Enfocado (Filtrado)   ║                               ║
║  ╚═══════════════════════════════════╝                               ║
║                                                                        ║
║  ╔═══════════════════════════════════════════════════════════════╗  ║
║  ║  CAPA 1: WhatsApp Web (FUNCIONAL pero OCULTO)                 ║  ║
║  ║  ─────────────────────────────────────────────────────────    ║  ║
║  ║  • VISIBLE: No (#side = display: none)                       ║  ║
║  ║  • z-index: 0 (fondo, nunca visible)                         ║  ║
║  ║  • FUNCIÓN: Motor - hace que todo funcione                   ║  ║
║  ║  • CONTENIDO: DOM oculto de WhatsApp Web                     ║  ║
║  ║  • USO: Acceso a chats, mensajes, eventos                    ║  ║
║  ║  • IMPORTANCIA: CRÍTICA (sin esto, nada funciona)            ║  ║
║  ╚═══════════════════════════════════════════════════════════════╝  ║
║                                                                        ║
╚════════════════════════════════════════════════════════════════════════╝
```

---

## 🔄 Flujo de Apertura de Chat

```
Usuario hace click en chat del panel personalizado
    ↓
openChatById(chatId)
    ↓
openChatDirectly(chatId)
    ├─ Busca en DOM oculta de WhatsApp (#pane-side)
    ├─ Encuentra la fila del chat (span[title] === chatId)
    └─ performDirectClick(row, chatId)
        ├─ Dispara eventos de mouse
        └─ WhatsApp internamente detecta el click
            ↓
        Contenido del chat aparece en #main (ya visible en z-index: 100)
            ↓
        Panel personalizado sigue visible en la izquierda
            ↓
        Usuario ve su diseño personalizado + el chat abierto
```

---

## 🎨 CSS Key Rules

```css
/* Capa 1: Ocultar WhatsApp */
body.operator-mode-active #side {
  display: none !important;           /* No se ve */
  visibility: hidden !important;
}

/* Capa 2: Panel personalizado SIEMPRE visible */
.operator-custom-panel {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  width: 30% !important;              /* Ocupa lado izquierdo */
  z-index: 2000 !important;           /* Por encima de todo */
}

/* Capa 3: Zona de chat posicionada al lado del panel */
body.operator-mode-active #main {
  position: fixed !important;
  top: 0 !important;
  right: 0 !important;
  left: 30% !important;               /* Empieza donde termina panel */
  bottom: 0 !important;
  width: calc(100% - 30%) !important; /* El resto del ancho */
  z-index: 100 !important;            /* Debajo del panel pero visible */
}
```

---

## ✅ Ventajas del Nuevo Enfoque

| Aspecto | Antes ❌ | Ahora ✅ |
|---------|----------|---------|
| **Visibilidad** | Mostraba/ocultaba constantemente | Panel + Chat siempre visibles |
| **Fluidez** | Parpadeaba al abrir chats | Transición suave |
| **Complejidad** | Mucha lógica de "clicking-through" | Lógica simple y directa |
| **Performance** | Reflow/repaint constante | Minimal (solo un click) |
| **Diseño** | Limitado por interfaz de WhatsApp | Tu diseño sin interferencias |
| **Funcionalidad** | Toda la lógica de WhatsApp oculta | WhatsApp funciona en background |

---

## 🔧 Cómo Funciona Técnicamente

### 1. **DOM Oculto Funcional**
WhatsApp Web sigue renderizando toda su interfaz, aunque la ocultes con `display: none`. Los eventos de mouse, clicks, y cambios en el DOM siguen funcionando perfectamente.

### 2. **Z-Index Hierarchy**
```
2000  → Panel personalizado (siempre clickeable)
100   → Zona de chat (#main)
0     → WhatsApp Web oculto
-1    → Fondo
```

### 3. **Click Detection**
Cuando haces click en un chat del panel:
- El panel personalizado está en z-index 2000
- El click se procesa en tu panel (normal)
- Cuando haces click en el chat → openChatById()
- Se busca el chat en la DOM oculta de WhatsApp
- Se disparan eventos de mouse en ese elemento oculto
- WhatsApp internamente detecta el click y abre el chat
- El contenido aparece en #main (que SÍ es visible)

### 4. **Actualización de UI**
- Panel personalizado: Tu código (setState, createCustomPanel)
- Zona de chat: WhatsApp Web (automático)
- Sincronización: Se logra a través de IDs mapeados

---

## 📝 ID Mapping

Los chatIDs se guardan así:

```javascript
// En el panel personalizado
item.dataset.chatId = chatId;  // Ej: "123456789@c.us"

// En states
chatStates[chatId] = ['reunion'];  // En qué estado está

// En cache
chatInfoCache[chatId] = { name, avatar, lastMsg, lastMsgTime };
```

Cuando abres un chat:
```javascript
openChatById(chatId)
  → Busca: span[title] === chatId  // En #side oculto
  → Encuentra: El elemento DOM exacto
  → Click: Dispara eventos en ese elemento
  → Resultado: WhatsApp abre ese chat en #main
```

---

## 🚀 Ventajas para Desarrollo Futuro

1. **Facilidad de Customización**: Puedes cambiar el diseño sin afectar lógica de WhatsApp
2. **Performance**: No necesitas "mostrar/ocultar" constantemente
3. **Escalabilidad**: Puedes agregar más capas sin problemas
4. **Mantenibilidad**: Separación clara de responsabilidades
5. **User Experience**: Todo se ve fluido y profesional

---

## 🐛 Debugging Tips

Si algo no funciona:

1. **Chat no abre**:
   - Abre DevTools (F12) → Console
   - Busca logs de `openChatDirectly`
   - Verifica que encuentre las filas: `Filas encontradas: X`

2. **Chat abre pero no se ve**:
   - Verifica que `#main` sea visible: `display: flex`, `z-index: 100`
   - Comprueba ancho: `left: 30%`, `width: calc(100% - 30%)`

3. **Panel desaparece**:
   - Asegúrate que `.operator-custom-panel` no tiene `display: none`
   - Verifica `z-index: 2000` esté aplicado

---

## 📊 Estados en tiempo real

```
Estado: NORMAL
├─ Panel muestra: Todos los chats visibles
├─ Pane-side: Oculto (display: none)
└─ Main: Muestra el chat seleccionado

Estado: REUNIÓN
├─ Panel muestra: Solo chats en estado "reunion"
├─ Pane-side: Oculto (display: none)
└─ Main: Chat seleccionado de la reunión

Estado: ENFOCADO
├─ Panel muestra: Solo chats en estado "enfocado"
├─ Pane-side: Oculto (display: none)
└─ Main: Chat seleccionado enfocado
```

---

**Version**: 1.0.6+  
**Last Updated**: 2026-02-04  
**Architecture**: 3-Layer System with Background WhatsApp  
**Status**: ✅ Stable
