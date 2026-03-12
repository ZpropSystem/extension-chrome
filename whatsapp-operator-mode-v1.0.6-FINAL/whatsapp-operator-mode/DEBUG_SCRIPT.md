# 🔍 DEBUG SCRIPT - Verifica dónde está el chat

Abre la consola (F12) y ejecuta CADA UNA de estas líneas individualmente. Copia el resultado:

## PASO 1: Verificar que #main existe

```javascript
const main = document.querySelector('#main');
console.log('¿#main existe?', !!main);
```

**Resultado esperado**: `¿#main existe? true`

---

## PASO 2: Verificar si #main es visible

```javascript
const main = document.querySelector('#main');
const style = window.getComputedStyle(main);
console.log({
  display: style.display,
  visibility: style.visibility,
  zIndex: style.zIndex,
  position: style.position
});
```

**Resultado esperado**:
```javascript
{
  display: "flex",
  visibility: "visible",
  zIndex: "100",
  position: "fixed"
}
```

---

## PASO 3: Verificar posicionamiento

```javascript
const main = document.querySelector('#main');
const style = window.getComputedStyle(main);
console.log({
  top: style.top,
  bottom: style.bottom,
  left: style.left,
  right: style.right,
  width: style.width,
  height: style.height
});
```

**Resultado esperado**:
```javascript
{
  top: "0px",
  bottom: "0px",
  left: "25%",  // O similar
  right: "0px",
  width: "auto",
  height: "100vh"
}
```

---

## PASO 4: ¿Tiene contenido?

```javascript
const main = document.querySelector('#main');
console.log('Contenido:', main.innerHTML.substring(0, 100));
console.log('Largo:', main.innerHTML.length);
```

**Resultado esperado**: Debería mostrar HTML del chat (encabezado, mensajes, etc.)

---

## PASO 5: ¿Dónde está el chat actualmente?

```javascript
// Si #main existe pero está vacío, el chat podría estar en otro lado
const chatContent = document.querySelector('[data-testid="conversation-panel"]') 
                   || document.querySelector('[data-testid="chat"]')
                   || document.querySelector('div[role="main"]');
console.log('Chat encontrado en:', chatContent?.className || 'NO ENCONTRADO');
```

---

## PASO 6: Elemento que debería ser visible

```javascript
const main = document.querySelector('#main');
const rect = main.getBoundingClientRect();
console.log({
  visible: rect.width > 0 && rect.height > 0,
  width: Math.round(rect.width),
  height: Math.round(rect.height),
  top: Math.round(rect.top),
  left: Math.round(rect.left)
});
```

**Resultado esperado**:
```javascript
{
  visible: true,
  width: 900,    // O similar, depende de tu pantalla
  height: 720,   // Tu altura
  top: 0,
  left: 300      // Depende de ancho del panel
}
```

---

## PASO 7: ¿El panel personalizado está ocupando espacio?

```javascript
const panel = document.querySelector('.operator-custom-panel');
const rect = panel.getBoundingClientRect();
console.log({
  visible: rect.width > 0 && rect.height > 0,
  width: Math.round(rect.width),
  height: Math.round(rect.height),
  left: Math.round(rect.left)
});
```

**Resultado esperado**:
```javascript
{
  visible: true,
  width: 350,  // O similar
  height: 720,
  left: 0
}
```

---

## ¿Qué pasa si?

### Si #main NO existe
```
→ WhatsApp Web no cargó
→ Recarga la página
```

### Si #main existe pero está vacío
```
→ El chat no se abrió realmente
→ Haz click en un chat y revisa si aparece contenido
→ Mira los logs: busca "✓ Chat abierto"
```

### Si #main existe pero tiene width: 0
```
→ El CSS no está aplicando correctamente
→ Intenta: document.body.classList.add('operator-mode-active')
→ Recarga la extensión
```

### Si el contenido está pero no se ve
```
→ Podría estar bajo el panel (z-index)
→ O estar fuera de vista por left/right
→ Ejecuta: document.querySelector('#main').style.left = '0'
```

---

## 📋 Formato para reportar

Cuando reportes, incluye:

```
PASO 1 resultado: ...
PASO 2 resultado: ...
PASO 3 resultado: ...
PASO 4 resultado: ...
PASO 5 resultado: ...
PASO 6 resultado: ...
PASO 7 resultado: ...
```

Así podré saber exactamente qué está pasando.
