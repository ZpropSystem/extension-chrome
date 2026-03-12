/**
 * WhatsApp Operator Mode - Background Service Worker
 * Minimal background operations, zero persistent listeners
 */

// ============================================================================
// EXTENSION LIFECYCLE
// ============================================================================

chrome.runtime.onInstalled.addListener((details) => {
  console.log('[Background] Extension installed/updated:', details.reason);
  
  if (details.reason === 'install') {
    // Primera instalación
    initializeDefaultConfig();
    openWelcomePage();
  } else if (details.reason === 'update') {
    // Actualización
    console.log('[Background] Updated from version:', details.previousVersion);
  }
});

// ============================================================================
// DEFAULT CONFIGURATION
// ============================================================================

async function initializeDefaultConfig() {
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
      mode: 'default',
      fontSize: 'normal',
      spacing: 'normal'
    },
    productivity: {
      showTimeBadges: true,
      showQuickStats: true,
      showFrequentContacts: true
    }
  };
  
  try {
    await chrome.storage.sync.set({ operatorConfig: DEFAULT_CONFIG });
    console.log('[Background] Default config initialized');
  } catch (e) {
    console.error('[Background] Failed to initialize config:', e);
  }
}

// ============================================================================
// WELCOME PAGE
// ============================================================================

function openWelcomePage() {
  // Abrir página de bienvenida (crear welcome.html si es necesario)
  // chrome.tabs.create({ url: 'welcome.html' });
  console.log('[Background] Welcome flow (disabled for now)');
}

// ============================================================================
// KEYBOARD SHORTCUTS (si se implementan en manifest)
// ============================================================================

chrome.commands?.onCommand.addListener((command) => {
  console.log('[Background] Command received:', command);
  
  switch (command) {
    case 'toggle-operator-mode':
      toggleOperatorMode();
      break;
    default:
      console.warn('[Background] Unknown command:', command);
  }
});

async function toggleOperatorMode() {
  try {
    // Get active WhatsApp tab
    const tabs = await chrome.tabs.query({ 
      active: true, 
      currentWindow: true,
      url: 'https://web.whatsapp.com/*'
    });
    
    if (tabs.length === 0) {
      console.warn('[Background] No WhatsApp Web tab found');
      return;
    }
    
    // Send toggle message to content script
    chrome.tabs.sendMessage(tabs[0].id, { action: 'toggle' }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('[Background] Toggle failed:', chrome.runtime.lastError);
        return;
      }
      console.log('[Background] Toggle response:', response);
    });
  } catch (e) {
    console.error('[Background] Toggle error:', e);
  }
}

// ============================================================================
// MESSAGE HANDLING
// ============================================================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Background] Message received:', message, 'from:', sender.tab?.id);
  
  switch (message.action) {
    case 'ping':
      sendResponse({ status: 'alive' });
      break;
      
    case 'getConfig':
      getConfig().then(config => sendResponse({ config }));
      return true; // Async response
      
    default:
      console.warn('[Background] Unknown message action:', message.action);
      sendResponse({ error: 'Unknown action' });
  }
});

async function getConfig() {
  try {
    const result = await chrome.storage.sync.get('operatorConfig');
    return result.operatorConfig || null;
  } catch (e) {
    console.error('[Background] Failed to get config:', e);
    return null;
  }
}

// ============================================================================
// TAB UPDATES (Opcional - monitorear activación de WhatsApp Web)
// ============================================================================

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Solo actuar cuando la página termina de cargar
  if (changeInfo.status === 'complete' && tab.url?.includes('web.whatsapp.com')) {
    console.log('[Background] WhatsApp Web tab loaded:', tabId);
    
    // Notificar al content script que está listo (por si acaso)
    chrome.tabs.sendMessage(tabId, { action: 'ping' }).catch(() => {
      // Ignorar errores si content script no está listo
    });
  }
});

// ============================================================================
// STORAGE CHANGE LISTENER (sincronización entre tabs)
// ============================================================================

chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'sync' && changes.operatorConfig) {
    console.log('[Background] Config changed:', changes.operatorConfig);
    
    // Notificar a todas las tabs de WhatsApp Web
    chrome.tabs.query({ url: 'https://web.whatsapp.com/*' }, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          action: 'updateConfig',
          config: changes.operatorConfig.newValue
        }).catch(() => {
          // Ignorar errores de tabs inactivas
        });
      });
    });
  }
});

// ============================================================================
// UTILITY: BADGE MANAGEMENT (Opcional - mostrar estado en icono)
// ============================================================================

async function updateBadge(isActive) {
  try {
    if (isActive) {
      await chrome.action.setBadgeText({ text: 'ON' });
      await chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
    } else {
      await chrome.action.setBadgeText({ text: '' });
    }
  } catch (e) {
    console.error('[Background] Failed to update badge:', e);
  }
}

// ============================================================================
// PERFORMANCE: ALARM API (para tareas programadas si es necesario)
// ============================================================================

// Ejemplo: limpiar cache, verificar actualizaciones, etc.
chrome.alarms?.onAlarm.addListener((alarm) => {
  console.log('[Background] Alarm triggered:', alarm.name);
  
  switch (alarm.name) {
    case 'cleanup':
      performCleanup();
      break;
    default:
      console.warn('[Background] Unknown alarm:', alarm.name);
  }
});

async function performCleanup() {
  console.log('[Background] Performing cleanup...');
  // Implementar limpieza de datos antiguos si es necesario
}

// Programar alarma de limpieza (1 vez por semana)
// chrome.alarms.create('cleanup', { periodInMinutes: 10080 }); // 7 días

// ============================================================================
// ERROR HANDLING
// ============================================================================

self.addEventListener('error', (event) => {
  console.error('[Background] Uncaught error:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('[Background] Unhandled promise rejection:', event.reason);
});

console.log('[Background] Service worker initialized');
