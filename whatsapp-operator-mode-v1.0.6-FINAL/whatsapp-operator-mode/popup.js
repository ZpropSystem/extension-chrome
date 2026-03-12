/**
 * WhatsApp Operator Mode - Popup Logic
 * UI de configuración y control
 */

// ============================================================================
// STATE MANAGEMENT
// ============================================================================

let currentConfig = null;
let isActive = false;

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
  },
  privacy: {
    antiRevoke: true,
    hideOnlineStatus: false,
    hideTypingStatus: false,
    hideReadReceipts: false
  }
};

// ============================================================================
// INITIALIZATION
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
  console.log('[Popup] Initializing...');
  
  await loadConfig();
  setupEventListeners();
  updateUI();
  checkTabStatus();
  
  console.log('[Popup] Ready');
});

// ============================================================================
// CONFIG MANAGEMENT
// ============================================================================

async function loadConfig() {
  try {
    const result = await chrome.storage.sync.get('operatorConfig');
    currentConfig = result.operatorConfig || { ...DEFAULT_CONFIG };
    console.log('[Popup] Config loaded:', currentConfig);
  } catch (e) {
    console.error('[Popup] Failed to load config:', e);
    currentConfig = { ...DEFAULT_CONFIG };
  }
}

async function saveConfig() {
  try {
    await chrome.storage.sync.set({ operatorConfig: currentConfig });
    console.log('[Popup] Config saved');
    
    // Notificar a content script
    const tabs = await chrome.tabs.query({ url: 'https://web.whatsapp.com/*' });
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, {
        action: 'updateConfig',
        config: currentConfig
      }).catch(e => console.warn('[Popup] Could not send message to tab:', e));
    }
    
    showFeedback('Configuración guardada ✓');
  } catch (e) {
    console.error('[Popup] Failed to save config:', e);
    showFeedback('Error al guardar', 'error');
  }
}

async function resetConfig() {
  if (confirm('¿Restablecer toda la configuración a valores por defecto?')) {
    currentConfig = { ...DEFAULT_CONFIG };
    await saveConfig();
    updateUI();
    showFeedback('Configuración restablecida');
  }
}

// ============================================================================
// UI UPDATES
// ============================================================================

function updateUI() {
  // Update main toggle
  const mainToggle = document.getElementById('mainToggle');
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  
  isActive = currentConfig.enabled;
  
  if (isActive) {
    mainToggle.classList.add('active');
    statusDot.classList.remove('inactive');
    statusText.textContent = 'Activo';
  } else {
    mainToggle.classList.remove('active');
    statusDot.classList.add('inactive');
    statusText.textContent = 'Inactivo';
  }
  
  // Update all toggle switches
  document.querySelectorAll('.toggle-switch').forEach(toggle => {
    const configPath = toggle.getAttribute('data-config');
    if (configPath) {
      const value = getNestedValue(currentConfig, configPath);
      toggle.classList.toggle('active', value === true);
    }
  });
  
  // Update visual mode buttons
  document.querySelectorAll('[data-mode]').forEach(btn => {
    const mode = btn.getAttribute('data-mode');
    btn.classList.toggle('active', currentConfig.visual.mode === mode);
  });
  
  // Update font size buttons
  document.querySelectorAll('[data-font]').forEach(btn => {
    const size = btn.getAttribute('data-font');
    btn.classList.toggle('active', currentConfig.visual.fontSize === size);
  });
  
  // Update spacing buttons
  document.querySelectorAll('[data-spacing]').forEach(btn => {
    const spacing = btn.getAttribute('data-spacing');
    btn.classList.toggle('active', currentConfig.visual.spacing === spacing);
  });
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

function setupEventListeners() {
  // Main toggle
  document.getElementById('mainToggle').addEventListener('click', async () => {
    currentConfig.enabled = !currentConfig.enabled;
    await saveConfig();
    updateUI();
    
    // Toggle on active tab
    const tabs = await chrome.tabs.query({ active: true, url: 'https://web.whatsapp.com/*' });
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'toggle' })
        .catch(e => console.warn('[Popup] Could not toggle:', e));
    }
  });
  
  // Toggle switches
  document.querySelectorAll('.toggle-switch').forEach(toggle => {
    toggle.addEventListener('click', () => {
      const configPath = toggle.getAttribute('data-config');
      if (configPath) {
        const currentValue = getNestedValue(currentConfig, configPath);
        setNestedValue(currentConfig, configPath, !currentValue);
        updateUI();
      }
    });
  });
  
  // Visual mode buttons
  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode');
      currentConfig.visual.mode = mode;
      updateUI();
    });
  });
  
  // Font size buttons
  document.querySelectorAll('[data-font]').forEach(btn => {
    btn.addEventListener('click', () => {
      const size = btn.getAttribute('data-font');
      currentConfig.visual.fontSize = size;
      updateUI();
    });
  });
  
  // Spacing buttons
  document.querySelectorAll('[data-spacing]').forEach(btn => {
    btn.addEventListener('click', () => {
      const spacing = btn.getAttribute('data-spacing');
      currentConfig.visual.spacing = spacing;
      updateUI();
    });
  });
  
  // Action buttons
  document.getElementById('saveBtn').addEventListener('click', saveConfig);
  document.getElementById('resetBtn').addEventListener('click', resetConfig);
}

// ============================================================================
// TAB STATUS CHECK
// ============================================================================

async function checkTabStatus() {
  try {
    const tabs = await chrome.tabs.query({ active: true, url: 'https://web.whatsapp.com/*' });
    
    if (tabs.length === 0) {
      showWarning('Abre WhatsApp Web para usar Operator Mode');
      return;
    }
    
    // Get status from content script
    chrome.tabs.sendMessage(tabs[0].id, { action: 'getStatus' }, (response) => {
      if (chrome.runtime.lastError) {
        console.warn('[Popup] Could not get status:', chrome.runtime.lastError);
        return;
      }
      
      if (response) {
        isActive = response.active;
        updateUI();
        
        // Show stats if available
        if (response.stats) {
          updateStatsPreview(response.stats);
        }
      }
    });
  } catch (e) {
    console.error('[Popup] Error checking tab status:', e);
  }
}

// ============================================================================
// STATS PREVIEW
// ============================================================================

function updateStatsPreview(stats) {
  const preview = document.getElementById('statsPreview');
  preview.classList.add('visible');
  
  document.getElementById('chatCount').textContent = stats.chats || '-';
  document.getElementById('unreadCount').textContent = stats.unread || '-';
  document.getElementById('pinnedCount').textContent = stats.pinned || '-';
  document.getElementById('activeCount').textContent = stats.active || '-';
}

// ============================================================================
// UTILITIES
// ============================================================================

function getNestedValue(obj, path) {
  const keys = path.split('.');
  let value = obj;
  
  for (const key of keys) {
    if (value && typeof value === 'object' && key in value) {
      value = value[key];
    } else {
      return undefined;
    }
  }
  
  return value;
}

function setNestedValue(obj, path, value) {
  const keys = path.split('.');
  const lastKey = keys.pop();
  let target = obj;
  
  for (const key of keys) {
    if (!(key in target) || typeof target[key] !== 'object') {
      target[key] = {};
    }
    target = target[key];
  }
  
  target[lastKey] = value;
}

function showFeedback(message, type = 'success') {
  const btn = document.getElementById('saveBtn');
  const originalText = btn.textContent;
  
  btn.textContent = message;
  btn.style.pointerEvents = 'none';
  
  if (type === 'error') {
    btn.style.background = '#ef4444';
  }
  
  setTimeout(() => {
    btn.textContent = originalText;
    btn.style.pointerEvents = '';
    btn.style.background = '';
  }, 2000);
}

function showWarning(message) {
  const statusText = document.getElementById('statusText');
  const originalText = statusText.textContent;
  
  statusText.textContent = message;
  statusText.style.color = '#ef4444';
  
  setTimeout(() => {
    statusText.textContent = originalText;
    statusText.style.color = '';
  }, 5000);
}

// ============================================================================
// KEYBOARD SHORTCUTS
// ============================================================================

document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + S to save
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    saveConfig();
  }
  
  // Ctrl/Cmd + R to reset
  if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
    e.preventDefault();
    resetConfig();
  }
  
  // Space to toggle
  if (e.key === ' ' && e.target === document.body) {
    e.preventDefault();
    document.getElementById('mainToggle').click();
  }
});

console.log('[Popup] Script loaded');
