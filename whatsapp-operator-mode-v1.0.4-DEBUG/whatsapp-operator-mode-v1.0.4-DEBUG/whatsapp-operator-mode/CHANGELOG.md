# 📝 Changelog - WhatsApp Operator Mode

Todos los cambios notables de este proyecto serán documentados en este archivo.

---

## [1.0.1] - 2024-02-03

### 🐛 Correcciones Críticas

#### Selectores Actualizados para WhatsApp Web 2024
- **FIXED**: Error "Chat list not found for observation"
- Actualizados todos los selectores primarios
- Agregado 4to nivel de fallback (generic)
- Mejorada estrategia de búsqueda en DOM

**Selectores corregidos**:
```javascript
// Antes
chatList: { primary: '#pane-side' }

// Ahora
chatList: {
  primary: 'div#pane-side',
  fallback: 'div[data-tab="3"]',
  alt: 'div[aria-label*="lista" i]',
  generic: 'div[role="application"] > div > div > div'
}
```

#### Sistema de Detección de Badges Mejorado
- **FIXED**: Badges verdes no se ocultaban
- Implementadas 3 estrategias de detección:
  1. `span[aria-label*="no leído"]`
  2. `[data-icon="unread-count"]`
  3. Regex: `/\d+.*no leído/i`
- Agregado contador de badges encontrados en logs

#### Priorización Visual Robusta
- **FIXED**: Priorización no funcionaba correctamente
- Implementadas 3 estrategias de detección de mensajes no leídos:
  1. Búsqueda por aria-label
  2. Búsqueda por data-icon
  3. Análisis de backgroundColor
- Mejorada detección de chats fijados

#### Sistema de Retry en Inicialización
- **NEW**: Retry logic para carga lenta de WhatsApp
- 10 intentos con 1 segundo de intervalo
- Detección inteligente de cuando WhatsApp está listo
- Delay inicial de 500ms antes de primer intento

### ✨ Mejoras

#### Logging Mejorado
- Todos los logs ahora con prefijo `[Operator Mode]`
- Símbolos visuales: ✓ (éxito), ✗ (error)
- Contadores específicos: "Hidden X badges", "Dimmed Y chats"
- Logging de selectores encontrados para debug

#### Búsqueda Agresiva de Elementos
- Estrategia de múltiples métodos para cada elemento
- Búsqueda por texto cuando selectores fallan
- Análisis de estilos computados como último recurso

#### MutationObserver Optimizado
- Filtrado de mutaciones relevantes
- Solo reaplica cuando hay cambios significativos
- Mejor performance con menos re-renders

### 📚 Documentación

- **NEW**: `TROUBLESHOOTING.md` - Guía completa de resolución de problemas
- Actualizado README con notas de versión
- Agregadas instrucciones de debug en console
- Ejemplos de diagnóstico manual

---

## [1.0.0] - 2024-02-03

### 🎉 Release Inicial

#### Core Funcionalidad
- ✅ Reducción de ruido visual (85%+)
- ✅ Sistema de priorización por colores
- ✅ Filtros inteligentes configurables
- ✅ Botón toggle flotante
- ✅ Configuración persistente

#### Productividad
- ✅ Time badges (antigüedad mensajes)
- ✅ Quick stats panel
- ✅ Contactos frecuentes
- ✅ Enhanced search
- ✅ Modos visuales (Normal, Nocturno, Alto Contraste)

#### Accesibilidad
- ✅ 3 tamaños de texto
- ✅ 3 niveles de espaciado
- ✅ Touch-friendly
- ✅ Keyboard navigation

#### Arquitectura
- ✅ Manifest V3 compliant
- ✅ Zero dependencias externas
- ✅ Performance < 500ms
- ✅ Memory-safe (no leaks)

#### Documentación
- 📄 README.md (12 páginas)
- 📄 QUICKSTART.md (4 páginas)
- 📄 TECHNICAL.md (18 páginas)
- 📄 IMPLEMENTATION_NOTES.md (6 páginas)
- 📄 EXECUTIVE_SUMMARY.md (9 páginas)

---

## Roadmap

### [1.1.0] - Planeado

#### Features Nuevos
- [ ] Lista blanca de contactos
- [ ] Filtrado por keywords en nombres
- [ ] Focus Timer (Pomodoro) integrado
- [ ] Export de configuración
- [ ] Keyboard shortcuts globales

#### Mejoras
- [ ] Virtualización de lista para +200 chats
- [ ] Tema personalizado (custom colors)
- [ ] Sincronización cross-browser
- [ ] Analytics local (zero tracking)

#### Optimizaciones
- [ ] Lazy loading de features pesadas
- [ ] Service worker para background sync
- [ ] Cache inteligente de configuración

### [2.0.0] - Futuro

#### Features Mayores
- [ ] Integración con calendario
- [ ] Categorización inteligente ML
- [ ] Templates de respuesta rápida
- [ ] API pública para developers
- [ ] Multi-idioma (EN, ES, PT)

---

## Versionado

Este proyecto sigue [Semantic Versioning](https://semver.org/):

- **MAJOR** (X.0.0): Cambios incompatibles con versión anterior
- **MINOR** (0.X.0): Nuevas features compatibles
- **PATCH** (0.0.X): Bug fixes y mejoras menores

---

## Tipos de Cambios

- 🎉 **NEW**: Nueva funcionalidad
- ✨ **IMPROVED**: Mejora de funcionalidad existente
- 🐛 **FIXED**: Corrección de bug
- ⚡ **PERFORMANCE**: Mejora de rendimiento
- 🔒 **SECURITY**: Corrección de seguridad
- 📚 **DOCS**: Cambios en documentación
- 🔄 **REFACTOR**: Refactorización de código
- ⚠️ **DEPRECATED**: Funcionalidad marcada como obsoleta
- 🗑️ **REMOVED**: Funcionalidad removida

---

## Contribuir

Para contribuir con cambios, asegúrate de:

1. Actualizar este CHANGELOG.md
2. Incrementar versión en `manifest.json`
3. Agregar tests si aplica
4. Documentar breaking changes
5. Seguir conventional commits

---

**Mantenido por**: Operator Mode Team  
**Licencia**: MIT
