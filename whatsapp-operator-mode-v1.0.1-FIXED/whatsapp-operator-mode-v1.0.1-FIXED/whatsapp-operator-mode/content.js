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
  // Selectores primarios con fallbacks - ACTUALIZADOS 2024
  chatList: {
    primary: 'div#pane-side',
    fallback: 'div[data-tab="3"]',
    alt: 'div[aria-label*="lista" i]',
    generic: 'div[role="application"] > div > div > div'
  },
  
  chatItems: {
    primary: 'div[role="listitem"]',
    fallback: 'div[data-testid^="cell-frame"]',
    alt: 'div[aria-label][tabindex="0"]',
    className: 'div[class*="x10l6tqk"]' // Clase común en items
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
    generic: 'div[aria-label][tabindex="0"] span[aria-label]'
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
    console.log('[Operator Mode] Applying noise reduction...', config);
    
    // 1. Ocultar sección archivados - MÚLTIPLES ESTRATEGIAS
    if (config.hideArchived) {
      // Estrategia 1: Selector directo
      const archived = safeQuery(SELECTORS.archived);
      if (archived) {
        archived.style.display = 'none';
        archived.setAttribute('data-operator-hidden', 'true');
        console.log('[Operator Mode] ✓ Archived section hidden');
      }
      
      // Estrategia 2: Buscar por texto "Archivado"
      const allDivs = document.querySelectorAll('div[aria-label], div[title]');
      allDivs.forEach(div => {
        const label = div.getAttribute('aria-label') || div.getAttribute('title') || '';
        if (label.toLowerCase().includes('archivado') || label.toLowerCase().includes('archived')) {
          div.style.display = 'none';
          div.setAttribute('data-operator-hidden', 'true');
          console.log('[Operator Mode] ✓ Found archived by text');
        }
      });
    }
    
    // 2. Ocultar badges verdes - ESTRATEGIA AGRESIVA
    if (config.hideBadges) {
      // Buscar todos los spans con aria-label que contengan "no leído" o números
      const allSpans = document.querySelectorAll('span[aria-label]');
      let badgeCount = 0;
      
      allSpans.forEach(span => {
        const label = span.getAttribute('aria-label') || '';
        // Detectar badges: contiene números + "no leído" o "unread"
        if (label.match(/\d+.*no leído/i) || label.match(/\d+.*unread/i) || 
            label.match(/no leído.*\d+/i) || label.match(/unread.*\d+/i)) {
          span.style.display = 'none';
          span.setAttribute('data-operator-hidden', 'true');
          badgeCount++;
        }
      });
      
      // También ocultar elementos con data-icon="unread-count"
      const iconBadges = document.querySelectorAll('[data-icon="unread-count"]');
      iconBadges.forEach(badge => {
        badge.style.display = 'none';
        badge.setAttribute('data-operator-hidden', 'true');
        badgeCount++;
      });
      
      if (badgeCount > 0) {
        console.log(`[Operator Mode] ✓ Hidden ${badgeCount} badges`);
      }
    }
    
    // 3. Eliminar previews de mensajes
    if (config.hidePreviews) {
      // Buscar spans dentro de items de chat que son previews
      const chatItems = safeQueryAll(SELECTORS.chatItems);
      chatItems.forEach(chat => {
        // Buscar el span con el preview (generalmente el segundo o tercer span)
        const spans = chat.querySelectorAll('span[dir="ltr"]');
        spans.forEach((span, index) => {
          // Skip primeros spans (nombre) y solo atenuar previews
          if (index > 0 && span.textContent.length > 5) {
            span.style.opacity = '0';
            span.style.maxHeight = '0';
            span.setAttribute('data-operator-dimmed', 'true');
          }
        });
      });
      console.log('[Operator Mode] ✓ Message previews dimmed');
    }
    
    // 4. Reducir opacidad de chats inactivos
    const chatItems = safeQueryAll(SELECTORS.chatItems);
    let processedChats = 0;
    
    chatItems.forEach(chat => {
      // Detectar si está seleccionado (generalmente tiene background diferente o aria-selected)
      const isSelected = chat.getAttribute('aria-selected') === 'true' ||
                        chat.classList.contains('_ak8o') ||
                        chat.style.backgroundColor !== '';
      
      if (!isSelected) {
        chat.style.opacity = '0.6';
        chat.setAttribute('data-operator-dimmed', 'true');
        processedChats++;
      }
    });
    
    if (processedChats > 0) {
      console.log(`[Operator Mode] ✓ Dimmed ${processedChats} inactive chats`);
    }
    
    // 5. Eliminar animaciones distractoras
    document.body.style.setProperty('--animation-duration', '0s', 'important');
    console.log('[Operator Mode] ✓ Animations disabled');
  },
  
  removeNoiseReduction() {
    // Restaurar elementos ocultos
    const hiddenElements = document.querySelectorAll('[data-operator-hidden="true"]');
    hiddenElements.forEach(el => {
      el.style.display = '';
      el.removeAttribute('data-operator-hidden');
    });
    
    // Restaurar elementos con opacidad reducida
    const dimmedElements = document.querySelectorAll('[data-operator-dimmed="true"]');
    dimmedElements.forEach(el => {
      el.style.opacity = '';
      el.style.maxHeight = '';
      el.removeAttribute('data-operator-dimmed');
    });
    
    // Restaurar animaciones
    document.body.style.removeProperty('--animation-duration');
  },
  
  // ==========================================================================
  // CAPA 2: PRIORIZACIÓN VISUAL
  // ==========================================================================
  
  applyVisualPrioritization() {
    if (!currentConfig.filters.highlightUnread) return;
    
    console.log('[Operator Mode] Applying visual prioritization...');
    const chatItems = safeQueryAll(SELECTORS.chatItems);
    let highPriority = 0, mediumPriority = 0, lowPriority = 0;
    
    chatItems.forEach(chat => {
      // Detectar mensajes sin leer - MÚLTIPLES ESTRATEGIAS
      
      // Estrategia 1: Buscar span con aria-label de no leído
      const spans = chat.querySelectorAll('span[aria-label]');
      let hasBadge = false;
      spans.forEach(span => {
        const label = span.getAttribute('aria-label') || '';
        if (label.match(/\d+.*no leído/i) || label.match(/\d+.*unread/i)) {
          hasBadge = true;
        }
      });
      
      // Estrategia 2: Buscar data-icon de unread
      if (!hasBadge) {
        hasBadge = chat.querySelector('[data-icon="unread-count"]') !== null;
      }
      
      // Estrategia 3: Buscar por clase o estilo (background verde claro)
      if (!hasBadge) {
        const bgColor = window.getComputedStyle(chat).backgroundColor;
        // WhatsApp usa un verde claro para chats no leídos
        hasBadge = bgColor.includes('rgb') && bgColor !== 'rgba(0, 0, 0, 0)';
      }
      
      // Detectar si está fijado
      const isPinned = chat.querySelector('[data-icon="pinned"]') !== null ||
                      chat.querySelector('[aria-label*="fijado" i]') !== null ||
                      chat.querySelector('[aria-label*="pinned" i]') !== null;
      
      // Aplicar prioridad
      if (hasBadge) {
        chat.classList.add('operator-priority-high');
        chat.setAttribute('data-operator-priority', 'high');
        highPriority++;
      } else if (isPinned) {
        chat.classList.add('operator-priority-medium');
        chat.setAttribute('data-operator-priority', 'medium');
        mediumPriority++;
      } else {
        chat.classList.add('operator-priority-low');
        chat.setAttribute('data-operator-priority', 'low');
        lowPriority++;
      }
    });
    
    console.log(`[Operator Mode] ✓ Prioritization: ${highPriority} high, ${mediumPriority} medium, ${lowPriority} low`);
    
    // Aplicar badges de tiempo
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
