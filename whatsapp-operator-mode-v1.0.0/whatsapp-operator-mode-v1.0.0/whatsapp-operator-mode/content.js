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
  // Selectores primarios con fallbacks
  chatList: {
    primary: '#pane-side',
    fallback: '[data-testid="chat-list"]',
    alt: 'div[role="grid"]'
  },
  
  chatItems: {
    primary: 'div[data-testid^="cell-frame-container"]',
    fallback: 'div[role="row"]',
    className: '_ak8l' // Selector de clase común (actualizar si cambia)
  },
  
  archived: {
    primary: 'div[data-testid="archived"]',
    fallback: 'div[aria-label*="Archived" i]',
    alt: 'div[title*="Archivado" i]'
  },
  
  badges: {
    unread: 'span[data-testid="icon-unread-count"]',
    alt: 'span[aria-label*="unread" i]'
  },
  
  messagePreviews: {
    primary: 'span[data-testid="last-msg-status"]',
    fallback: 'span.matched-text'
  },
  
  groups: {
    indicator: 'img[alt*="group" i]',
    fallback: 'span[data-testid="default-group"]'
  }
};

// Utility: Safe querySelector con fallbacks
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
      console.warn(`[Operator Mode] Selector failed: ${selector}`, e);
    }
  }
  
  return null;
}

// Utility: Safe querySelectorAll con fallbacks
function safeQueryAll(selectorConfig, context = document) {
  if (typeof selectorConfig === 'string') {
    return Array.from(context.querySelectorAll(selectorConfig));
  }
  
  const selectors = [
    selectorConfig.primary,
    selectorConfig.fallback,
    selectorConfig.alt
  ].filter(Boolean);
  
  for (const selector of selectors) {
    try {
      const elements = context.querySelectorAll(selector);
      if (elements.length > 0) return Array.from(elements);
    } catch (e) {
      console.warn(`[Operator Mode] QueryAll failed: ${selector}`, e);
    }
  }
  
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
    
    // 1. Ocultar sección archivados
    if (config.hideArchived) {
      const archived = safeQuery(SELECTORS.archived);
      if (archived) {
        archived.style.display = 'none';
        archived.setAttribute('data-operator-hidden', 'true');
      }
    }
    
    // 2. Ocultar badges verdes (unread indicators)
    if (config.hideBadges) {
      const badges = safeQueryAll(SELECTORS.badges.unread);
      badges.forEach(badge => {
        badge.style.display = 'none';
        badge.setAttribute('data-operator-hidden', 'true');
      });
    }
    
    // 3. Eliminar previews de mensajes
    if (config.hidePreviews) {
      const previews = safeQueryAll(SELECTORS.messagePreviews.primary);
      previews.forEach(preview => {
        preview.style.opacity = '0';
        preview.style.maxHeight = '0';
        preview.setAttribute('data-operator-dimmed', 'true');
      });
    }
    
    // 4. Reducir opacidad de chats inactivos
    const chatItems = safeQueryAll(SELECTORS.chatItems.primary);
    chatItems.forEach(chat => {
      if (!chat.classList.contains('_ak8o')) { // No seleccionado
        chat.style.opacity = '0.6';
        chat.setAttribute('data-operator-dimmed', 'true');
      }
    });
    
    // 5. Eliminar animaciones distractoras
    document.body.style.setProperty('--animation-duration', '0s', 'important');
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
    
    const chatItems = safeQueryAll(SELECTORS.chatItems.primary);
    
    chatItems.forEach(chat => {
      // Detectar si tiene mensajes sin leer (badge presente)
      const hasBadge = chat.querySelector(SELECTORS.badges.unread);
      const isPinned = chat.querySelector('[data-testid="pinned"]');
      
      if (hasBadge) {
        chat.classList.add('operator-priority-high');
        chat.setAttribute('data-operator-priority', 'high');
      } else if (isPinned) {
        chat.classList.add('operator-priority-medium');
        chat.setAttribute('data-operator-priority', 'medium');
      } else {
        chat.classList.add('operator-priority-low');
        chat.setAttribute('data-operator-priority', 'low');
      }
    });
    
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
    // Observar cambios en la lista de chats
    const chatList = safeQuery(SELECTORS.chatList);
    if (!chatList) {
      console.warn('[Operator Mode] Chat list not found for observation');
      return;
    }
    
    const observer = new MutationObserver((mutations) => {
      if (!operatorModeActive) return;
      
      // Debounce para evitar exceso de procesamiento
      clearTimeout(this.mutationDebounce);
      this.mutationDebounce = setTimeout(() => {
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
      attributeFilter: ['class', 'style']
    });
    
    this.observer = observer;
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
// INICIALIZACIÓN
// ============================================================================

// Esperar a que DOM esté completamente cargado
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => OperatorMode.init());
} else {
  OperatorMode.init();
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
