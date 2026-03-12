# 🧪 TESTING GUIDE - Sistema de Capas v1.0.6+

## Pre-requisitos

✅ Extensión cargada en Chrome  
✅ WhatsApp Web abierto en `web.whatsapp.com`  
✅ Algunos chats disponibles  
✅ DevTools abierto (`F12`)  

---

## 🎯 Test 1: Arquitectura de Capas (Visual)

### Lo que DEBERÍAS ver:

1. **Lado Izquierdo (30%)**:
   - Tu panel personalizado minimalista
   - Lista de chats (Normal, Reunión o Enfocado)
   - Colores: Verde (#111b21) para Normal, Morado para Reunión, Amarillo para Enfocado

2. **Lado Derecho (70%)**:
   - Vacío SI no hay chat abierto
   - Contenido de chat SI hay un chat abierto
   - Encabezado del chat + Zona de mensajes

3. **NO DEBERÍAS ver**:
   - La barra lateral de WhatsApp Web
   - Parpadeando/transiciones extrañas
   - Elementos superpuestos

### Acciones a probar:

```
1. Abre WhatsApp Web
2. La extensión se activa (botón flotante verde)
3. Verifica que ves SOLO el panel personalizado + zona de chat vacía
4. ✅ SI: Panel visible, lado derecho vacío
5. ❌ NO: Ves WhatsApp Web, o el panel parpadea
```

---

## 🎯 Test 2: Abrir un Chat

### Pasos:

1. **En el panel personalizado**, haz click en un chat
2. **Observa la consola** (F12 → Console):
   ```
   ⚡ OperatorMode 📋 [ABRIENDO CHAT] chatId: "Nombre del Chat"
   ⚡ OperatorMode 🔍 Buscando chat en WhatsApp (DOM oculto) y abriendo...
   ⚡ OperatorMode 🔍 openChatDirectly: Abriendo "Nombre del Chat"
   ⚡ OperatorMode 🔍 Intento 1/3...
   ⚡ OperatorMode 🔍 Filas encontradas: X
   ⚡ OperatorMode ✅ ✓ Chat encontrado, haciendo click...
   ⚡ OperatorMode ✅ ✓ Chat abierto: "Nombre del Chat"
   ```

3. **En la pantalla**, deberías ver:
   - Panel personalizado SIGUE en la izquierda
   - Chat se abre en la derecha (encabezado + mensajes)
   - SIN transiciones raras ni parpadeando

### Resultado esperado:
```
┌──────────────────────────────────────────────┐
│          HEADER: Nombre del Chat             │  ← Encabezado de WhatsApp
├──────────────────────────────────────────────┤
│  📋 Chat Seleccionado        │               │
│  🤝 Chat 2                   │  Contenido    │
│  🎯 Chat 3                   │  del chat     │
│     ...                      │  (mensajes)   │
│                              │               │
│  (Panel personalizado)        │               │
└──────────────────────────────────────────────┘
```

---

## 🎯 Test 3: Cambiar de Chat

### Pasos:

1. Abre el chat A
2. Haz click en chat B
3. Verifica que el contenido cambia SIN parpadeando

### Resultado esperado:
- Transición suave
- Panel sigue visible
- Contenido del chat B aparece a la derecha

---

## 🎯 Test 4: Estados (Reunión, Enfocado)

### Test 4.1: Agregar a Reunión
```
1. En modo NORMAL
2. Haz hover sobre un chat
3. Click en el botón "🤝" (Reunión)
4. El chat se agrega al estado
5. Click en el botón "🤝" en la parte superior para cambiar a "Reunión"
6. Solo ese chat debe aparecer en la lista
```

### Test 4.2: Agregar a Enfocado
```
1. En modo NORMAL
2. Haz hover sobre un chat
3. Click en el botón "🎯" (Enfocado)
4. El chat se agrega al estado
5. Click en el botón "🎯" en la parte superior para cambiar a "Enfocado"
6. Solo ese chat debe aparecer en la lista
```

### Resultado esperado:
- Cuando cambias de estado, el panel se redibuja
- Solo muestra chats del estado actual
- Los colores cambian (verde → morado → amarillo)

---

## 📊 Test 5: Console Logs

Mientras haces todo lo anterior, copia TODA la salida de la consola.

### Lo que esperamos ver:

✅ CORRECTO:
```
⚡ OperatorMode ✅ Modo operador ACTIVO
⚡ OperatorMode 📋 [ABRIENDO CHAT] chatId: "..."
⚡ OperatorMode 🔍 openChatDirectly: Abriendo "..."
⚡ OperatorMode 🔍 Intento 1/3...
⚡ OperatorMode 🔍 Filas encontradas: [número > 0]
⚡ OperatorMode ✅ ✓ Chat encontrado, haciendo click...
⚡ OperatorMode ✅ ✓ Chat abierto: "..."
```

❌ ERROR:
```
⚡ OperatorMode ❌ Panel no encontrado
⚡ OperatorMode ❌ Chat no encontrado después de 3 intentos
⚡ OperatorMode 🔍 Filas encontradas: 0
```

---

## 🔧 Troubleshooting

### Problema: No veo el panel personalizado

**Solución**:
```
1. F12 → Console
2. Ejecuta: document.querySelector('.operator-custom-panel')
3. Si retorna null → el panel no fue creado
4. Verifica que la extensión está activada (botón flotante visible)
5. Recarga la página
```

### Problema: Panel visible pero chats no abren

**Solución**:
```
1. F12 → Console
2. Haz click en un chat
3. Busca en los logs: "Filas encontradas: X"
4. Si X = 0 → WhatsApp no está renderizando
5. Si X > 0 pero dice "Chat no encontrado" → el ID no coincide
```

### Problema: Chat abre pero desaparece rápido

**Solución**:
```
1. Verifica que #main tiene:
   - position: fixed
   - left: 30%
   - z-index: 100
2. En DevTools, inspeciona #main:
   - Right-click → Inspect element
   - Busca en Styles estos properties
```

### Problema: Panel desaparece al abrir chat

**Solución**:
```
1. Verifica que .operator-custom-panel tiene:
   - position: fixed
   - left: 0
   - z-index: 2000
2. En DevTools:
   - Right-click en panel → Inspect element
   - Busca display: none (no debería estar)
   - Busca z-index en Styles
```

---

## ✅ Checklist Final

- [ ] Veo panel personalizado en la izquierda
- [ ] Lado derecho está disponible para el chat
- [ ] Puedo hacer click en un chat
- [ ] El chat se abre en la derecha (no desaparece)
- [ ] Panel sigue visible durante todo el proceso
- [ ] Puedo cambiar de chat sin parpadeos
- [ ] Modo Reunión funciona (filtra chats)
- [ ] Modo Enfocado funciona (filtra chats)
- [ ] Consola no muestra errores
- [ ] No veo la barra lateral de WhatsApp Web

---

## 📝 Formato para reportar problemas

Si algo no funciona, proporciona:

```
PROBLEMA: [Descripción breve]

PASOS:
1. ...
2. ...
3. ...

RESULTADO ESPERADO: ...

RESULTADO ACTUAL: ...

LOGS DE CONSOLA:
[Pega aquí el output de la consola completo]

SCREENSHOT: [Si es posible]
```

---

**Versión**: 1.0.6+  
**Fecha**: 2026-02-04  
**Arquitectura**: 3-Layer System  
