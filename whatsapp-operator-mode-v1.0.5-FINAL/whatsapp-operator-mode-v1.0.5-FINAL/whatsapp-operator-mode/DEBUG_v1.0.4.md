# 🔍 DEBUG VERSION v1.0.4

## Situación Actual

Los logs muestran:
```
✅ Found 146 potential chat elements  ← Encuentra los chats
❌ Prioritization: 0 high, 0 medium, 0 low  ← NO detecta badges
```

**Problema**: El código SÍ encuentra los 146 chats, pero NO puede detectar cuáles tienen mensajes sin leer.

---

## v1.0.4 - Versión DEBUG

Esta versión tiene **logging extenso** para identificar exactamente por qué NO detecta badges.

### Qué Agregué:

1. **Debug de primeros 2 chats**:
```javascript
console.log('[DEBUG] Chat X:', {
  height: rect.height,
  html: chat.outerHTML.substring(0, 300),
  hasSpans: chat.querySelectorAll('span').length,
  hasAriaLabels: chat.querySelectorAll('span[aria-label]').length
});
```

2. **Triple estrategia de detección**:
- Por aria-label con números
- Por background color verde
- Por forma circular (15-35px)

3. **Análisis adicional si falla**:
```javascript
console.log('[Analysis] Total spans:', X);
console.log('[Analysis] Unique aria-labels:', [lista]);
```

---

## 📥 Instrucciones de Instalación

### Paso 1: Desinstalar v1.0.3
```
chrome://extensions/ → Quitar
```

### Paso 2: Instalar v1.0.4 DEBUG
```
1. Descomprimir ZIP
2. Cargar sin empaquetar
3. Refrescar WhatsApp Web
```

### Paso 3: Ver Logs Detallados

Abre Console (`F12`) y **COPIA COMPLETO** estos logs:

```
[DEBUG] Chat 0: { ... }  ← HTML del primer chat
[DEBUG] Chat 1: { ... }  ← HTML del segundo chat
[DEBUG] Badge found! aria-label: "X"  ← Si encuentra algo
[Analysis] Total spans: X
[Analysis] Unique aria-labels: [lista]
```

---

## 🎯 Qué Necesito Ver

**COPIA Y PEGA** todo lo que aparezca con `[DEBUG]` o `[Analysis]` en la console.

Con esa información puedo:
1. Ver la estructura HTML real de tus chats
2. Identificar cómo WhatsApp marca los no leídos en TU instalación
3. Ajustar el código específicamente para tu caso

---

## 💡 Test Manual Mientras Tanto

Mientras recopilas los logs, puedes probar esto en Console:

```javascript
// Test 1: Ver estructura de un chat
const pane = document.querySelector('#pane-side');
const chats = pane.querySelectorAll('div[tabindex]');
console.log('First chat HTML:', chats[5]?.outerHTML);

// Test 2: Buscar spans con números
chats.forEach((chat, i) => {
  chat.querySelectorAll('span[aria-label]').forEach(span => {
    const label = span.getAttribute('aria-label');
    if (label && label.match(/\d+/)) {
      console.log(`Chat ${i} has badge:`, label);
    }
  });
});

// Test 3: Forzar borde en TODOS los chats para ver cuáles son
chats.forEach((chat, i) => {
  const rect = chat.getBoundingClientRect();
  if (rect.height > 40) {
    chat.style.borderLeft = `${i+1}px solid red`;
  }
});
```

---

## 📋 Checklist

- [ ] Desinstalé v1.0.3
- [ ] Instalé v1.0.4 DEBUG
- [ ] Refresqué WhatsApp Web
- [ ] Abrí Console (F12)
- [ ] Vi logs `[DEBUG] Chat 0:`
- [ ] **COPIÉ TODOS los logs [DEBUG] y [Analysis]**
- [ ] Ejecuté tests manuales arriba

---

Una vez que me des los logs completos, podré hacer el fix DEFINITIVO.

**Versión**: 1.0.4-DEBUG  
**Propósito**: Diagnóstico extenso  
**Next step**: Copiar logs → Fix definitivo
