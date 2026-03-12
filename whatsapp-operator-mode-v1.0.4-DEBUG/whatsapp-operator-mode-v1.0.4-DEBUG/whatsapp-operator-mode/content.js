/**
 * WhatsApp Operator Mode - Content Script
 * Manipulación visual DOM-only, zero interacción con lógica interna de WhatsApp
 * Filosofía: Cada línea debe justificar su existencia por utilidad operativa
 */

// ============================================================================
// CONFIGURATION & STATE MANAGEMENT
// ============================================================================

const DEFAULT_CONFIG = {
  enabled: true,
  filters: {
    hideArchived: true,
    hideGroups: false,
    hideBadges: true,
    hidePreviews: true,
    collapseInactiveGroups: true,
    highlightUnread: true
  },
  visual: {
    mode: 'default', // 'default' | 'night' | 'highContrast'
    fontSize: 'normal', // 'small' | 'normal' | 'large'
    spacing: 'normal' // 'compact' | 'normal' | 'comfortable'
  },
  productivity: {
    showTimeBadges: true,
    showQuickStats: true,
    showFrequentContacts: true
  }
};

let currentConfig = { ...DEFAULT_CONFIG };
let operatorModeActive = false;

// ============================================================================
// ROBUST SELECTOR STRATEGY
// ============================================================================

const SELECTORS = {
  // Selectores primarios con fallbacks - ACTUALIZADOS con estructura REAL
  chatList: {
    primary: 'div#pane-side',
    fallback: 'div[data-tab="3"]',
    alt: 'div[aria-label*="lista" i]',
    generic: 'div[role="application"] > div > div > div'
  },
  
  chatItems: {
    // CRÍTICO: WhatsApp usa divs con estas clases específicas, NO role="listitem"
    primary: 'div[tabindex="-1"]',  // Cada chat tiene tabindex -1
    fallback: 'div[data-id]',  // Tienen data-id con el número de teléfono
    alt: 'div._ak8l',  // Clase común en chats
    generic: '#pane-side > div > div > div > div'  // Path directo
  },
  
  archived: {
    primary: 'div[aria-label*="Archivado" i]',
    fallback: 'div[data-testid="archived"]',
    alt: 'div[title*="Archivado" i]',
    text: 'span:contains("Archivados")'
  },
  
  badges: {
    unread: 'span[aria-label*="no leído" i]',
    fallback: 'span[data-testid="icon-unread-count"]',
    alt: 'span[data-icon="unread-count"]',
    generic: 'span[aria-label]'  // Buscar todos los spans con aria-label
  },
  
  messagePreviews: {
    primary: 'span[dir="ltr"]',
    fallback: 'span[data-testid="last-msg-status"]',
    alt: 'span[title][class*="x1iyjqo2"]'
  },
  
  groups: {
    indicator: 'span[data-icon="default-group"]',
    fallback: 'img[alt*="grupo" i]',
    alt: 'span[data-testid="default-group"]'
  },
  
  // Selectores adicionales
  sidePane: 'div#side',
  mainPane: 'div#main',
  searchBox: 'div[contenteditable="true"][data-tab="3"]'
};

// Utility: Safe querySelector con fallbacks mejorado
function safeQuery(selectorConfig, context = document) {
  if (typeof selectorConfig === 'string') {
    try {
      return context.querySelector(selectorConfig);
    } catch (e) {
      console.warn(`[Operator Mode] Query failed for: ${selectorConfig}`, e);
      return null;
    }
  }
  
  const selectors = [
    selectorConfig.primary,
    selectorConfig.fallback,
    selectorConfig.alt,
    selectorConfig.generic
  ].filter(Boolean);
  
  for (const selector of selectors) {
    try {
      const element = context.querySelector(selector);
      if (element) {
        console.log(`[Operator Mode] ✓ Found element with: ${selector}`);
        return element;
      }
    } catch (e) {
      console.warn(`[Operator Mode] Selector failed: ${selector}`, e);
    }
  }
  
  console.warn(`[Operator Mode] ✗ No element found with any selector:`, selectors);
  return null;
}

// Utility: Safe querySelectorAll con fallbacks mejorado
function safeQueryAll(selectorConfig, context = document) {
  if (typeof selectorConfig === 'string') {
    try {
      return Array.from(context.querySelectorAll(selectorConfig));
    } catch (e) {
      console.warn(`[Operator Mode] QueryAll failed for: ${selectorConfig}`, e);
      return [];
    }
  }
  
  const selectors = [
    selectorConfig.primary,
    selectorConfig.fallback,
    selectorConfig.alt,
    selectorConfig.generic
  ].filter(Boolean);
  
  for (const selector of selectors) {
    try {
      const elements = context.querySelectorAll(selector);
      if (elements.length > 0) {
        console.log(`[Operator Mode] ✓ Found ${elements.length} elements with: ${selector}`);
        return Array.from(elements);
      }
    } catch (e) {
      console.warn(`[Operator Mode] QueryAll selector failed: ${selector}`, e);
    }
  }
  
  console.warn(`[Operator Mode] ✗ No elements found with any selector:`, selectors);
  return [];
}

// ============================================================================
// CORE OPERATOR MODE ENGINE
// ============================================================================

const OperatorMode = {
  
  /**
   * Inicialización principal
   */
  init() {
    console.log('[Operator Mode] Initializing...');
    
    // Cargar configuración guardada
    this.loadConfig().then(() => {
      if (currentConfig.enabled) {
        this.activate();
      }
      this.setupToggleButton();
      this.setupMutationObserver();
      this.setupMessageListener();
    });
  },
  
  /**
   * Activar modo operador
   */
  activate() {
    if (operatorModeActive) return;
    
    console.log('[Operator Mode] Activating...');
    operatorModeActive = true;
    document.body.classList.add('operator-mode-active');
    
    // Aplicar todas las capas
    requestAnimationFrame(() => {
      this.applyNoiseReduction();
      this.applyVisualPrioritization();
      this.applyIntelligentFilters();
      this.applyProductivityEnhancements();
      this.updateToggleButton();
    });
  },
  
  /**
   * Desactivar modo operador
   */
  deactivate() {
    if (!operatorModeActive) return;
    
    console.log('[Operator Mode] Deactivating...');
    operatorModeActive = false;
    document.body.classList.remove('operator-mode-active');
    
    // Remover todas las modificaciones
    this.removeNoiseReduction();
    this.removeVisualPrioritization();
    this.removeFilters();
    this.removeProductivityEnhancements();
    this.updateToggleButton();
  },
  
  /**
   * Toggle estado
   */
  toggle() {
    if (operatorModeActive) {
      this.deactivate();
    } else {
      this.activate();
    }
    
    // Guardar estado
    currentConfig.enabled = operatorModeActive;
    this.saveConfig();
  },
  
  // ==========================================================================
  // CAPA 1: REDUCCIÓN DE RUIDO VISUAL (Prioridad Máxima)
  // ==========================================================================
  
  applyNoiseReduction() {
    const config = currentConfig.filters;
    console.log('[Operator Mode] Applying AGGRESSIVE noise reduction...', config);
    
    // ESTRATEGIA ULTRA AGRESIVA: Inyectar CSS directamente
    this.injectNoiseReductionCSS();
    
    // 1. OCULTAR ARCHIVADOS - MÚLTIPLES ESTRATEGIAS
    if (config.hideArchived) {
      // Buscar por texto exacto
      const allElements = document.querySelectorAll('*');
      allElements.forEach(el => {
        const text = el.textContent || '';
        const aria = el.getAttribute('aria-label') || '';
        
        if (text.includes('Archivados') || aria.includes('Archivados') ||
            text.includes('Archived') || aria.includes('Archived')) {
          // Verificar que no sea un chat individual
          if (!el.closest('[role="listitem"]')) {
            el.style.display = 'none !important';
            el.style.visibility = 'hidden !important';
            el.setAttribute('data-operator-hidden', 'true');
            console.log('[Operator Mode] ✓ Hidden Archived section');
          }
        }
      });
    }
    
    // 2. OCULTAR BADGES - ULTRA AGRESIVO
    if (config.hideBadges) {
      let badgeCount = 0;
      
      // Método 1: Por aria-label con números
      document.querySelectorAll('span[aria-label]').forEach(span => {
        const label = span.getAttribute('aria-label') || '';
        if (label.match(/\d+/)) {
          span.style.display = 'none !important';
          span.style.opacity = '0 !important';
          span.setAttribute('data-operator-hidden', 'true');
          badgeCount++;
        }
      });
      
      // Método 2: Círculos verdes por color
      document.querySelectorAll('span').forEach(span => {
        const computed = window.getComputedStyle(span);
        const bgColor = computed.backgroundColor;
        const color = computed.color;
        
        // WhatsApp usa verde #00a884 para badges
        if (bgColor.includes('168, 132') || // rgb(0, 168, 132)
            bgColor.includes('0, 168') ||
            color.includes('168, 132')) {
          // Solo si es pequeño (badge, no chat completo)
          const rect = span.getBoundingClientRect();
          if (rect.width < 50 && rect.height < 50) {
            span.style.display = 'none !important';
            span.setAttribute('data-operator-hidden', 'true');
            badgeCount++;
          }
        }
      });
      
      // Método 3: Por data-icon
      document.querySelectorAll('[data-icon*="unread"], [data-icon*="count"]').forEach(el => {
        el.style.display = 'none !important';
        el.setAttribute('data-operator-hidden', 'true');
        badgeCount++;
      });
      
      console.log(`[Operator Mode] ✓ Hidden ${badgeCount} badges`);
    }
    
    // 3. OCULTAR PREVIEWS - ULTRA AGRESIVO
    if (config.hidePreviews) {
      const paneSide = document.querySelector('#pane-side');
      if (paneSide) {
        const chatDivs = paneSide.querySelectorAll('div[tabindex]');
        chatDivs.forEach(chat => {
          // Buscar todos los spans dentro del chat
          const spans = chat.querySelectorAll('span[dir="ltr"]');
          spans.forEach((span, index) => {
            // El primer span suele ser el nombre, los demás son previews
            if (index > 0) {
              span.style.opacity = '0 !important';
              span.style.maxHeight = '0 !important';
              span.style.overflow = 'hidden !important';
              span.setAttribute('data-operator-dimmed', 'true');
            }
          });
        });
        console.log('[Operator Mode] ✓ Message previews hidden');
      }
    }
    
    // 4. REDUCIR OPACIDAD CHATS INACTIVOS
    const paneSide = document.querySelector('#pane-side');
    if (paneSide) {
      const chatDivs = paneSide.querySelectorAll('div[tabindex]');
      let processedChats = 0;
      
      chatDivs.forEach(chat => {
        const rect = chat.getBoundingClientRect();
        if (rect.height < 40) return; // Skip elementos pequeños
        
        // Detectar si está seleccionado por aria-selected o estilo
        const isSelected = chat.getAttribute('aria-selected') === 'true';
        
        if (!isSelected) {
          chat.style.opacity = '0.5 !important';
          chat.setAttribute('data-operator-dimmed', 'true');
          processedChats++;
        }
      });
      
      console.log(`[Operator Mode] ✓ Dimmed ${processedChats} inactive chats`);
    }
    // 5. ELIMINAR ANIMACIONES
    document.body.style.setProperty('animation', 'none', 'important');
    document.body.style.setProperty('transition', 'none', 'important');
    console.log('[Operator Mode] ✓ Animations disabled');
  },
  
  // Inyectar CSS directamente para forzar ocultación
  injectNoiseReductionCSS() {
    if (document.getElementById('operator-mode-force-css')) return;
    
    const style = document.createElement('style');
    style.id = 'operator-mode-force-css';
    style.textContent = `
      /* FORZAR OCULTACIÓN DE BADGES */
      body.operator-mode-active span[aria-label*="no leído" i],
      body.operator-mode-active span[aria-label*="unread" i],
      body.operator-mode-active span[data-icon*="unread"],
      body.operator-mode-active span[data-icon*="count"] {
        display: none !important;
        opacity: 0 !important;
        visibility: hidden !important;
      }
      
      /* FORZAR OCULTACIÓN DE ARCHIVADOS */
      body.operator-mode-active [aria-label*="Archivado" i]:not([role="listitem"]) {
        display: none !important;
      }
      
      /* ATENUAR CHATS INACTIVOS */
      body.operator-mode-active div[role="listitem"]:not([aria-selected="true"]) {
        opacity: 0.5 !important;
      }
      
      /* ELIMINAR TRANSICIONES Y ANIMACIONES */
      body.operator-mode-active * {
        animation: none !important;
        transition: none !important;
      }
    `;
    
    document.head.appendChild(style);
    console.log('[Operator Mode] ✓ Force CSS injected');
  },
  
  removeNoiseReduction() {
    // Remover CSS inyectado
    const forceCSS = document.getElementById('operator-mode-force-css');
    if (forceCSS) {
      forceCSS.remove();
    }
    
    // Restaurar elementos ocultos
    const hiddenElements = document.querySelectorAll('[data-operator-hidden="true"]');
    hiddenElements.forEach(el => {
      el.style.display = '';
      el.style.opacity = '';
      el.style.visibility = '';
      el.removeAttribute('data-operator-hidden');
    });
    
    // Restaurar elementos con opacidad reducida
    const dimmedElements = document.querySelectorAll('[data-operator-dimmed="true"]');
    dimmedElements.forEach(el => {
      el.style.opacity = '';
      el.style.maxHeight = '';
      el.style.overflow = '';
      el.removeAttribute('data-operator-dimmed');
    });
    
    // Restaurar animaciones
    document.body.style.removeProperty('animation');
    document.body.style.removeProperty('transition');
  },
  
  // ==========================================================================
  // CAPA 2: PRIORIZACIÓN VISUAL
  // ==========================================================================
  
  applyVisualPrioritization() {
    if (!currentConfig.filters.highlightUnread) return;
    
    console.log('[Operator Mode] Applying visual prioritization...');
    
    // ESTRATEGIA ULTRA SIMPLE: Buscar directamente dentro de #pane-side
    const paneSide = document.querySelector('#pane-side');
    if (!paneSide) {
      console.warn('[Operator Mode] pane-side not found');
      return;
    }
    
    // Buscar todos los divs que tienen tabindex (son los chats)
    const allDivs = paneSide.querySelectorAll('div[tabindex]');
    console.log(`[Operator Mode] Found ${allDivs.length} potential chat elements`);
    
    let highPriority = 0, mediumPriority = 0, lowPriority = 0;
    let debugCount = 0;
    
    allDivs.forEach((chat, index) => {
      // Solo procesar divs que parecen chats (tienen cierta altura mínima)
      const rect = chat.getBoundingClientRect();
      if (rect.height < 40) return; // Skip elementos pequeños
      
      // DEBUG: Ver primer chat en detalle
      if (debugCount < 2) {
        console.log(`[DEBUG] Chat ${index}:`, {
          height: rect.height,
          html: chat.outerHTML.substring(0, 300),
          hasSpans: chat.querySelectorAll('span').length,
          hasAriaLabels: chat.querySelectorAll('span[aria-label]').length
        });
        debugCount++;
      }
      
      // ESTRATEGIA 1: Buscar spans con aria-label que contengan números
      let hasBadge = false;
      const allSpans = chat.querySelectorAll('span');
      
      allSpans.forEach(span => {
        const ariaLabel = span.getAttribute('aria-label');
        if (ariaLabel && ariaLabel.match(/\d+/)) {
          console.log('[DEBUG] Badge found! aria-label:', ariaLabel);
          hasBadge = true;
        }
      });
      
      // ESTRATEGIA 2: Buscar por background color verde
      if (!hasBadge) {
        allSpans.forEach(span => {
          const style = window.getComputedStyle(span);
          const bg = style.backgroundColor;
          if (bg.includes('0, 168, 132') || bg.includes('0,168,132')) {
            console.log('[DEBUG] Badge found by color!', bg);
            hasBadge = true;
          }
        });
      }
      
      // ESTRATEGIA 3: Buscar elementos pequeños circulares (badges)
      if (!hasBadge) {
        allSpans.forEach(span => {
          const rect = span.getBoundingClientRect();
          if (rect.width > 15 && rect.width < 35 && rect.height > 15 && rect.height < 35) {
            const style = window.getComputedStyle(span);
            if (style.borderRadius && style.borderRadius.includes('50%') || 
                style.borderRadius.includes('999px')) {
              console.log('[DEBUG] Badge found by shape!');
              hasBadge = true;
            }
          }
        });
      }
      
      // Detectar si está fijado
      const isPinned = chat.querySelector('[data-icon="pinned"]') !== null ||
                       chat.innerHTML.includes('pinned') ||
                       chat.innerHTML.includes('fijado');
      
      // Aplicar prioridad
      if (hasBadge) {
        chat.style.borderLeft = '4px solid #00a884 !important';
        chat.style.backgroundColor = 'rgba(0, 168, 132, 0.1) !important';
        chat.setAttribute('data-operator-priority', 'high');
        highPriority++;
      } else if (isPinned) {
        chat.style.borderLeft = '3px solid #667781 !important';
        chat.style.backgroundColor = 'rgba(102, 119, 129, 0.05) !important';
        chat.setAttribute('data-operator-priority', 'medium');
        mediumPriority++;
      } else {
        chat.style.opacity = '0.5 !important';
        chat.setAttribute('data-operator-priority', 'low');
        lowPriority++;
      }
    });
    
    console.log(`[Operator Mode] ✓ Prioritization: ${highPriority} high, ${mediumPriority} medium, ${lowPriority} low`);
    
    // Si NO encontró ningún high/medium, hacer análisis adicional
    if (highPriority === 0 && mediumPriority === 0) {
      console.warn('[Operator Mode] NO badges detected! Running additional analysis...');
      console.log('[Analysis] Total spans in pane-side:', paneSide.querySelectorAll('span').length);
      console.log('[Analysis] Spans with aria-label:', paneSide.querySelectorAll('span[aria-label]').length);
      
      // Listar todos los aria-labels para debug
      const labelsFound = new Set();
      paneSide.querySelectorAll('span[aria-label]').forEach(span => {
        labelsFound.add(span.getAttribute('aria-label'));
      });
      console.log('[Analysis] Unique aria-labels:', Array.from(labelsFound).slice(0, 10));
    }
    
    // Time badges (opcional)
    if (currentConfig.productivity.showTimeBadges) {
      this.applyTimeBadges();
    }
  },
  
  applyTimeBadges() {
    const chatItems = safeQueryAll(SELECTORS.chatItems.primary);
    
    chatItems.forEach(chat => {
      // Buscar timestamp
      const timeElement = chat.querySelector('span[data-testid="msg-time"]') || 
                          chat.querySelector('span[title]');
      
      if (timeElement && !chat.querySelector('.operator-time-badge')) {
        const timeText = timeElement.textContent || timeElement.getAttribute('title');
        const badge = document.createElement('div');
        badge.className = 'operator-time-badge';
        badge.textContent = this.formatTimeAgo(timeText);
        badge.setAttribute('data-operator-element', 'true');
        
        chat.style.position = 'relative';
        chat.appendChild(badge);
      }
    });
  },
  
  formatTimeAgo(timeString) {
    // Detectar formato de tiempo de WhatsApp
    const now = new Date();
    
    // Si contiene ":" es hora del día
    if (timeString.includes(':')) {
      const [hours, minutes] = timeString.split(':').map(Number);
      const msgTime = new Date();
      msgTime.setHours(hours, minutes, 0);
      
      const diffMs = now - msgTime;
      const diffMins = Math.floor(diffMs / 60000);
      
      if (diffMins < 60) return `${diffMins}m`;
      if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h`;
    }
    
    // Si contiene "ayer" o fecha
    if (timeString.toLowerCase().includes('ayer')) return '1d';
    if (timeString.includes('/')) return '7d+';
    
    return timeString;
  },
  
  removeVisualPrioritization() {
    // Remover clases de prioridad
    const priorityElements = document.querySelectorAll('[data-operator-priority]');
    priorityElements.forEach(el => {
      el.classList.remove('operator-priority-high', 'operator-priority-medium', 'operator-priority-low');
      el.removeAttribute('data-operator-priority');
    });
    
    // Remover badges de tiempo
    const timeBadges = document.querySelectorAll('.operator-time-badge');
    timeBadges.forEach(badge => badge.remove());
  },
  
  // ==========================================================================
  // CAPA 3: FILTROS INTELIGENTES
  // ==========================================================================
  
  applyIntelligentFilters() {
    const config = currentConfig.filters;
    
    // Filtro de grupos
    if (config.hideGroups) {
      const chatItems = safeQueryAll(SELECTORS.chatItems.primary);
      chatItems.forEach(chat => {
        const isGroup = chat.querySelector(SELECTORS.groups.indicator) ||
                       chat.querySelector(SELECTORS.groups.fallback);
        
        if (isGroup) {
          chat.style.display = 'none';
          chat.setAttribute('data-operator-filtered', 'group');
        }
      });
    }
    
    // Colapso de grupos inactivos (sin mensajes recientes)
    if (config.collapseInactiveGroups) {
      const chatItems = safeQueryAll(SELECTORS.chatItems.primary);
      chatItems.forEach(chat => {
        const isGroup = chat.querySelector(SELECTORS.groups.indicator);
        const hasBadge = chat.querySelector(SELECTORS.badges.unread);
        
        if (isGroup && !hasBadge) {
          chat.style.opacity = '0.3';
          chat.style.maxHeight = '40px';
          chat.setAttribute('data-operator-collapsed', 'true');
        }
      });
    }
  },
  
  removeFilters() {
    // Restaurar elementos filtrados
    const filtered = document.querySelectorAll('[data-operator-filtered]');
    filtered.forEach(el => {
      el.style.display = '';
      el.removeAttribute('data-operator-filtered');
    });
    
    // Restaurar elementos colapsados
    const collapsed = document.querySelectorAll('[data-operator-collapsed]');
    collapsed.forEach(el => {
      el.style.opacity = '';
      el.style.maxHeight = '';
      el.removeAttribute('data-operator-collapsed');
    });
  },
  
  // ==========================================================================
  // CAPA 4: MEJORAS DE PRODUCTIVIDAD
  // ==========================================================================
  
  applyProductivityEnhancements() {
    if (currentConfig.productivity.showQuickStats) {
      this.createQuickStatsPanel();
    }
    
    if (currentConfig.productivity.showFrequentContacts) {
      this.createFrequentContactsBar();
    }
    
    // Enhanced search (ya está en CSS)
    const searchBox = safeQuery({ primary: 'div[contenteditable="true"]', fallback: '[data-testid="search"]' });
    if (searchBox) {
      searchBox.classList.add('operator-search-enhanced');
    }
  },
  
  createQuickStatsPanel() {
    // Evitar duplicados
    if (document.getElementById('operator-stats-panel')) return;
    
    const chatItems = safeQueryAll(SELECTORS.chatItems.primary);
    const unreadBadges = safeQueryAll(SELECTORS.badges.unread);
    const pinnedChats = document.querySelectorAll('[data-testid="pinned"]');
    
    const panel = document.createElement('div');
    panel.id = 'operator-stats-panel';
    panel.className = 'operator-stats-panel';
    panel.setAttribute('data-operator-element', 'true');
    
    const now = new Date();
    const timeString = now.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    
    panel.innerHTML = `
      <div class="stat-item">
        <span class="stat-label">Chats</span>
        <span class="stat-value">${chatItems.length}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">No leídos</span>
        <span class="stat-value">${unreadBadges.length}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Fijados</span>
        <span class="stat-value">${pinnedChats.length}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Actualizado</span>
        <span class="stat-value">${timeString}</span>
      </div>
    `;
    
    document.body.appendChild(panel);
    
    // Auto-actualización cada minuto
    this.statsUpdateInterval = setInterval(() => {
      this.updateQuickStats();
    }, 60000);
  },
  
  updateQuickStats() {
    const panel = document.getElementById('operator-stats-panel');
    if (!panel) return;
    
    const chatItems = safeQueryAll(SELECTORS.chatItems.primary);
    const unreadBadges = safeQueryAll(SELECTORS.badges.unread);
    const pinnedChats = document.querySelectorAll('[data-testid="pinned"]');
    
    const now = new Date();
    const timeString = now.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    
    const statValues = panel.querySelectorAll('.stat-value');
    if (statValues.length >= 4) {
      statValues[0].textContent = chatItems.length;
      statValues[1].textContent = unreadBadges.length;
      statValues[2].textContent = pinnedChats.length;
      statValues[3].textContent = timeString;
    }
  },
  
  createFrequentContactsBar() {
    // Evitar duplicados
    if (document.getElementById('operator-frequent-contacts')) return;
    
    const chatList = safeQuery(SELECTORS.chatList);
    if (!chatList) return;
    
    const bar = document.createElement('div');
    bar.id = 'operator-frequent-contacts';
    bar.className = 'operator-frequent-contacts';
    bar.setAttribute('data-operator-element', 'true');
    
    // Obtener chats fijados (máximo 5)
    const pinnedChats = Array.from(document.querySelectorAll('[data-testid="pinned"]'))
      .slice(0, 5)
      .map(pin => pin.closest(SELECTORS.chatItems.primary))
      .filter(Boolean);
    
    bar.innerHTML = '<div class="frequent-title">Contactos frecuentes:</div>';
    
    pinnedChats.forEach(chat => {
      const nameElement = chat.querySelector('span[title]');
      const name = nameElement ? nameElement.textContent : 'Contacto';
      
      const contactBtn = document.createElement('button');
      contactBtn.className = 'frequent-contact-btn';
      contactBtn.textContent = name.slice(0, 20);
      contactBtn.onclick = () => chat.click();
      
      bar.appendChild(contactBtn);
    });
    
    chatList.parentElement.insertBefore(bar, chatList);
  },
  
  removeProductivityEnhancements() {
    // Limpiar interval de stats
    if (this.statsUpdateInterval) {
      clearInterval(this.statsUpdateInterval);
      this.statsUpdateInterval = null;
    }
    
    // Remover elementos creados
    const operatorElements = document.querySelectorAll('[data-operator-element="true"]');
    operatorElements.forEach(el => el.remove());
  },
  
  // ==========================================================================
  // TOGGLE BUTTON FLOTANTE
  // ==========================================================================
  
  setupToggleButton() {
    // Evitar duplicados
    if (document.getElementById('operator-mode-toggle')) return;
    
    const button = document.createElement('button');
    button.id = 'operator-mode-toggle';
    button.className = 'operator-toggle-btn';
    button.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
        <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
      </svg>
    `;
    
    button.onclick = () => this.toggle();
    button.title = 'Toggle Operator Mode';
    
    document.body.appendChild(button);
    this.updateToggleButton();
  },
  
  updateToggleButton() {
    const button = document.getElementById('operator-mode-toggle');
    if (!button) return;
    
    if (operatorModeActive) {
      button.classList.add('active');
      button.style.background = 'linear-gradient(135deg, #10b981, #059669)';
    } else {
      button.classList.remove('active');
      button.style.background = 'linear-gradient(135deg, #6b7280, #4b5563)';
    }
  },
  
  // ==========================================================================
  // MUTATION OBSERVER (Reactivar cambios en DOM dinámico)
  // ==========================================================================
  
  setupMutationObserver() {
    // Intentar múltiples selectores para encontrar el contenedor de chats
    let chatList = safeQuery(SELECTORS.chatList);
    
    // Si no se encuentra, intentar con el side pane completo
    if (!chatList) {
      chatList = safeQuery(SELECTORS.sidePane);
    }
    
    // Si aún no se encuentra, intentar con body (menos óptimo pero funcional)
    if (!chatList) {
      console.warn('[Operator Mode] Chat list not found, using document.body as fallback');
      chatList = document.body;
    }
    
    console.log('[Operator Mode] Setting up MutationObserver on:', chatList.tagName, chatList.className);
    
    const observer = new MutationObserver((mutations) => {
      if (!operatorModeActive) return;
      
      // Filtrar mutaciones relevantes
      const relevantMutation = mutations.some(mutation => {
        // Solo procesar si hay cambios en la lista de chats
        return mutation.type === 'childList' || 
               (mutation.type === 'attributes' && 
                ['class', 'style', 'aria-label'].includes(mutation.attributeName));
      });
      
      if (!relevantMutation) return;
      
      // Debounce para performance
      clearTimeout(this.mutationDebounce);
      this.mutationDebounce = setTimeout(() => {
        console.log('[Operator Mode] Reapplying modifications...');
        requestAnimationFrame(() => {
          this.applyNoiseReduction();
          this.applyVisualPrioritization();
          this.applyIntelligentFilters();
        });
      }, 300);
    });
    
    observer.observe(chatList, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'aria-label', 'data-testid']
    });
    
    this.observer = observer;
    console.log('[Operator Mode] ✓ MutationObserver configured');
  },
  
  // ==========================================================================
  // STORAGE & MESSAGING
  // ==========================================================================
  
  async loadConfig() {
    try {
      const result = await chrome.storage.sync.get('operatorConfig');
      if (result.operatorConfig) {
        currentConfig = { ...DEFAULT_CONFIG, ...result.operatorConfig };
        console.log('[Operator Mode] Config loaded:', currentConfig);
      }
    } catch (e) {
      console.warn('[Operator Mode] Failed to load config:', e);
    }
  },
  
  async saveConfig() {
    try {
      await chrome.storage.sync.set({ operatorConfig: currentConfig });
      console.log('[Operator Mode] Config saved');
    } catch (e) {
      console.warn('[Operator Mode] Failed to save config:', e);
    }
  },
  
  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('[Operator Mode] Message received:', message);
      
      switch (message.action) {
        case 'toggle':
          this.toggle();
          sendResponse({ success: true, active: operatorModeActive });
          break;
          
        case 'updateConfig':
          currentConfig = { ...currentConfig, ...message.config };
          this.saveConfig();
          
          if (operatorModeActive) {
            this.deactivate();
            this.activate();
          }
          sendResponse({ success: true });
          break;
          
        case 'getStatus':
          sendResponse({ active: operatorModeActive, config: currentConfig });
          break;
          
        default:
          sendResponse({ error: 'Unknown action' });
      }
      
      return true; // Mantener canal abierto para async
    });
  }
};

// ============================================================================
// INICIALIZACIÓN CON RETRY LOGIC
// ============================================================================

let initRetryCount = 0;
const MAX_INIT_RETRIES = 10;
const INIT_RETRY_DELAY = 1000; // 1 segundo

function attemptInit() {
  initRetryCount++;
  console.log(`[Operator Mode] Init attempt ${initRetryCount}/${MAX_INIT_RETRIES}`);
  
  // Verificar si WhatsApp Web está completamente cargado
  const isWhatsAppLoaded = document.querySelector('#side') !== null ||
                          document.querySelector('[data-testid="chat-list"]') !== null ||
                          document.querySelector('div[role="application"]') !== null;
  
  if (isWhatsAppLoaded) {
    console.log('[Operator Mode] WhatsApp Web detected, initializing...');
    OperatorMode.init();
  } else if (initRetryCount < MAX_INIT_RETRIES) {
    console.warn(`[Operator Mode] WhatsApp Web not ready, retrying in ${INIT_RETRY_DELAY}ms...`);
    setTimeout(attemptInit, INIT_RETRY_DELAY);
  } else {
    console.error('[Operator Mode] Failed to initialize after max retries. WhatsApp Web may not be loaded.');
  }
}

// Esperar a que DOM esté completamente cargado
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(attemptInit, 500); // Dar 500ms para que WhatsApp se inicialice
  });
} else {
  // DOM ya está cargado
  setTimeout(attemptInit, 500);
}

// Cleanup al descargar página
window.addEventListener('beforeunload', () => {
  if (OperatorMode.observer) {
    OperatorMode.observer.disconnect();
  }
  if (OperatorMode.statsUpdateInterval) {
    clearInterval(OperatorMode.statsUpdateInterval);
  }
});

console.log('[Operator Mode] Content script loaded successfully');
