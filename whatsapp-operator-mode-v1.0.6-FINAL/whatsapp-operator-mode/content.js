const LOG_PREFIX = '⚡ OperatorMode';
const LOG_LEVELS = { INFO: '📋', SUCCESS: '✅', WARN: '⚠️', ERROR: '❌', DEBUG: '🔍' };

const log = {
  info: (msg, data) => console.log(`${LOG_PREFIX} ${LOG_LEVELS.INFO} ${msg}`, data ?? ''),
  success: (msg, data) => console.log(`${LOG_PREFIX} ${LOG_LEVELS.SUCCESS} ${msg}`, data ?? ''),
  warn: (msg, data) => console.warn(`${LOG_PREFIX} ${LOG_LEVELS.WARN} ${msg}`, data ?? ''),
  error: (msg, data) => console.error(`${LOG_PREFIX} ${LOG_LEVELS.ERROR} ${msg}`, data ?? ''),
  debug: (msg, data) => console.debug(`${LOG_PREFIX} ${LOG_LEVELS.DEBUG} ${msg}`, data ?? ''),
  group: (title) => console.groupCollapsed(`${LOG_PREFIX} ${title}`),
  groupEnd: () => console.groupEnd()
};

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
    hideReadReceipts: false,
    hideDeliveredReceipts: false
  }
};

let currentConfig = { ...DEFAULT_CONFIG };
let operatorModeActive = false;
let currentState = 'normal';
let chatStates = {}; // { chatId: ['reunion', 'enfocado'] }
let stateOrder = { normal: [], reunion: [], enfocado: [] }; // Order of chatIds per state
let chatInfoCache = {}; // { chatId: { name, avatar, lastMsg, lastMsgTime } }
let favoriteChats = new Set();
let deletedMessages = new Map();
let messageCache = new Map();
let draggedChat = null;
let customPanelVisible = false;
let saveCacheTimeout = null;

const STATE_COLORS = {
  normal: { bg: '#111b21', accent: '#00a884', text: '#e9edef' },
  reunion: { bg: '#1a1625', accent: '#8b5cf6', text: '#e9edef' },
  enfocado: { bg: '#1a1a0f', accent: '#eab308', text: '#e9edef' }
};

const SELECTORS = {
  chatList: { primary: '#pane-side', fallback: 'div[data-tab="3"]', alt: 'div[aria-label*="lista" i]' },
  chatItems: { primary: 'div[role="row"]', fallback: 'div[aria-selected]', alt: 'div[data-has-unread-badge]' },
  archived: { primary: '[aria-label*="Archivado" i]', fallback: '[data-testid="archived"]' },
  badges: { unread: 'span[aria-label*="no leído" i]', fallback: 'span[data-testid="icon-unread-count"]' },
  groups: {
    indicator: 'span[data-icon="default-group"]',
    fallback: 'span[data-icon="community"]',
    alt: 'img[src*="group"]'
  },
  sidePane: '#side',
  mainPane: '#main'
};

function $(selector, context = document) {
  if (typeof selector === 'string') {
    try { return context.querySelector(selector); } catch { return null; }
  }
  const selectors = [selector.primary, selector.fallback, selector.alt].filter(Boolean);
  for (const s of selectors) {
    try { const el = context.querySelector(s); if (el) return el; } catch { continue; }
  }
  return null;
}

function $$(selector, context = document) {
  if (typeof selector === 'string') {
    try { return [...context.querySelectorAll(selector)]; } catch { return []; }
  }
  const selectors = [selector.primary, selector.fallback, selector.alt].filter(Boolean);
  for (const s of selectors) {
    try { const els = context.querySelectorAll(s); if (els.length) return [...els]; } catch { continue; }
  }
  return [];
}

const OperatorMode = {
  observer: null,
  statsInterval: null,
  mutationDebounce: null,
  isApplying: false,

  init() {
    log.info('Inicializando...');
    this.loadConfig().then(() => {
      if (currentConfig.enabled) this.activate();
      this.setupToggleButton();
      this.setupMutationObserver();
      this.setupMessageListener();
      log.success('Inicialización completa');
    });
  },

  activate() {
    if (operatorModeActive) return;
    log.group('Activando modo operador');
    operatorModeActive = true;
    document.body.classList.add('operator-mode-active');

    requestAnimationFrame(() => {
      this.isApplying = true;
      const stats = {
        archived: this.applyNoiseReduction(),
        productivity: this.applyProductivityEnhancements()
      };
      this.createStateSelector();
      this.applyPrivacyFeatures();
      this.updateToggleButton();

      // Always use custom panel for unified design
      this.createCustomPanel();

      this.isApplying = false;
      log.groupEnd();
      log.success('Modo operador ACTIVO', stats);
    });
  },

  deactivate() {
    if (!operatorModeActive) return;
    operatorModeActive = false;
    document.body.classList.remove('operator-mode-active');
    document.body.classList.remove('operator-custom-panel-active');
    this.hideCustomPanel();
    this.removeNoiseReduction();
    this.removeVisualPrioritization();
    this.removeFilters();
    this.removeProductivityEnhancements();
    this.removePrivacyFeatures();
    this.updateToggleButton();
    log.info('Modo operador DESACTIVADO');
  },

  toggle() {
    operatorModeActive ? this.deactivate() : this.activate();
    currentConfig.enabled = operatorModeActive;
    this.saveConfig();
  },

  applyNoiseReduction() {
    const config = currentConfig.filters;
    const stats = { badges: 0, previews: 0, archived: 0 };
    this.injectCSS();

    if (config.hideArchived) {
      $$('[aria-label*="Archivado" i], [aria-label*="Archived" i]').forEach(el => {
        if (!el.closest('[role="row"]')) {
          el.style.cssText = 'display:none!important;visibility:hidden!important';
          el.dataset.operatorHidden = 'true';
          stats.archived++;
        }
      });
    }

    if (config.hideBadges) {
      $$('span[aria-label]').forEach(span => {
        const label = span.getAttribute('aria-label') || '';
        if (/\d+/.test(label) && /leíd|unread/i.test(label)) {
          span.style.cssText = 'display:none!important;opacity:0!important';
          span.dataset.operatorHidden = 'true';
          stats.badges++;
        }
      });
      $$('[data-icon*="unread"], [data-icon*="count"]').forEach(el => {
        el.style.display = 'none';
        el.dataset.operatorHidden = 'true';
        stats.badges++;
      });
    }

    if (config.hidePreviews) {
      const pane = $('#pane-side');
      if (pane) {
        $$('div[role="row"]', pane).forEach(chat => {
          $$('span[dir="ltr"]', chat).forEach((span, i) => {
            if (i > 0) {
              span.style.cssText = 'opacity:0!important;max-height:0!important;overflow:hidden!important';
              span.dataset.operatorDimmed = 'true';
              stats.previews++;
            }
          });
        });
      }
    }

    document.body.style.setProperty('animation', 'none', 'important');
    document.body.style.setProperty('transition', 'none', 'important');
    log.info(`Ruido reducido: ${stats.badges} badges, ${stats.previews} previews, ${stats.archived} archivados`);
    return stats;
  },

  injectCSS() {
    $('#operator-mode-css')?.remove();
    const { fontSize, spacing } = currentConfig.visual;
    const colors = STATE_COLORS[currentState] || STATE_COLORS.normal;

    let fontCSS = '';
    if (fontSize === 'small') {
      fontCSS = `body.operator-mode-active #pane-side span[title] { font-size: 13px !important; }
        body.operator-mode-active #pane-side span[dir="ltr"] { font-size: 11px !important; }`;
    } else if (fontSize === 'large') {
      fontCSS = `body.operator-mode-active #pane-side span[title] { font-size: 17px !important; }
        body.operator-mode-active #pane-side span[dir="ltr"] { font-size: 15px !important; }`;
    }

    let spacingCSS = '';
    if (spacing === 'compact') {
      spacingCSS = `body.operator-mode-active div[role="row"] > div { padding: 6px 12px !important; }
        body.operator-mode-active div[role="row"] { min-height: 54px !important; }`;
    } else if (spacing === 'comfortable') {
      spacingCSS = `body.operator-mode-active div[role="row"] > div { padding: 14px 12px !important; }`;
    }

    const style = document.createElement('style');
    style.id = 'operator-mode-css';
    style.textContent = `
      ${fontCSS}
      ${spacingCSS}

      body.operator-mode-active span[aria-label*="no leído" i],
      body.operator-mode-active span[aria-label*="unread" i] {
        display:none!important;
      }
      body.operator-mode-active [aria-label*="Archivado" i]:not([role="row"]) {
        display:none!important;
      }

      body.operator-mode-active #pane-side div[role="row"][data-operator-priority="low"] {
        opacity: 0.5 !important;
      }
      body.operator-mode-active #pane-side div[role="row"][data-operator-priority="high"] {
        border-left: 3px solid ${colors.accent} !important;
        opacity: 1 !important;
      }
      body.operator-mode-active #pane-side div[role="row"][data-operator-priority="favorite"] {
        border-left: 3px solid #f59e0b !important;
        background: rgba(245,158,11,0.1) !important;
      }
      body.operator-mode-active #pane-side div[role="row"][data-operator-hidden="state"] {
        display: none !important;
      }
      body.operator-mode-active #pane-side div[role="row"].dragging {
        opacity: 0.5 !important;
        border: 2px dashed ${colors.accent} !important;
      }
      body.operator-mode-active #pane-side div[role="row"].drag-over {
        border-top: 3px solid ${colors.accent} !important;
      }

      .operator-state-selector {
        position: fixed !important;
        top: 8px !important;
        left: 50% !important;
        transform: translateX(-50%) !important;
        background: #0b141a !important;
        border-radius: 25px !important;
        padding: 6px !important;
        display: flex !important;
        gap: 4px !important;
        z-index: 10000 !important;
        box-shadow: 0 4px 20px rgba(0,0,0,0.5) !important;
        border: 1px solid #2a3942 !important;
      }
      .operator-state-selector .state-btn {
        padding: 10px 20px !important;
        border: none !important;
        border-radius: 20px !important;
        background: transparent !important;
        color: #8696a0 !important;
        font-size: 13px !important;
        font-weight: 600 !important;
        cursor: pointer !important;
        transition: all 0.2s !important;
      }
      .operator-state-selector .state-btn:hover {
        background: #202c33 !important;
        color: #e9edef !important;
      }
      .operator-state-selector .state-btn[data-state="normal"].active {
        background: #00a884 !important;
        color: #fff !important;
      }
      .operator-state-selector .state-btn[data-state="reunion"].active {
        background: #8b5cf6 !important;
        color: #fff !important;
      }
      .operator-state-selector .state-btn[data-state="enfocado"].active {
        background: #eab308 !important;
        color: #000 !important;
      }

      .operator-chat-actions {
        position: absolute !important;
        right: 8px !important;
        top: 50% !important;
        transform: translateY(-50%) !important;
        display: flex !important;
        gap: 6px !important;
        opacity: 0 !important;
        z-index: 100 !important;
        background: rgba(0,0,0,0.7) !important;
        padding: 4px 8px !important;
        border-radius: 8px !important;
      }
      div[role="row"]:hover .operator-chat-actions { opacity: 1 !important; }

      .operator-chat-actions .action-btn {
        width: 28px !important;
        height: 28px !important;
        border-radius: 6px !important;
        border: none !important;
        background: #2a3942 !important;
        font-size: 14px !important;
        cursor: pointer !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      .operator-chat-actions .action-btn:hover {
        background: #3a4952 !important;
      }
      .operator-chat-actions .action-btn.active {
        background: #00a884 !important;
      }
      .operator-chat-actions .action-btn.fav-btn.active {
        background: #f59e0b !important;
      }
      .operator-chat-actions .action-btn[data-state="reunion"].active {
        background: #8b5cf6 !important;
      }
      .operator-chat-actions .action-btn[data-state="enfocado"].active {
        background: #eab308 !important;
      }

      .operator-drag-handle {
        cursor: grab !important;
        color: #667781 !important;
        font-size: 16px !important;
        padding: 0 4px !important;
      }
      .operator-drag-handle:active { cursor: grabbing !important; }

      .operator-stats-panel {
        position: fixed;
        top: 8px;
        right: 10px;
        background: #0b141a;
        border: 1px solid #2a3942;
        border-radius: 12px;
        padding: 10px 16px;
        display: flex;
        gap: 20px;
        z-index: 9999;
        box-shadow: 0 4px 20px rgba(0,0,0,0.4);
      }
      .operator-stats-panel .stat-item {display:flex;flex-direction:column;align-items:center;min-width:50px;}
      .operator-stats-panel .stat-label {font-size:10px;color:#8696a0;text-transform:uppercase;letter-spacing:0.5px;}
      .operator-stats-panel .stat-value {font-size:18px;font-weight:600;color:#e9edef;}
      .operator-toggle-btn {
        position:fixed;bottom:20px;right:20px;width:56px;height:56px;border-radius:50%;
        border:none;cursor:pointer;z-index:9999;display:flex;align-items:center;justify-content:center;
        box-shadow:0 4px 12px rgba(0,0,0,0.3);color:#fff;
      }
      .operator-toggle-btn:hover {transform:scale(1.1);box-shadow:0 6px 20px rgba(0,0,0,0.4);}
      .operator-toggle-btn.active {background:linear-gradient(135deg,#10b981,#059669)!important;}
      .operator-frequent-contacts {
        padding:8px 12px;background:rgba(17,27,33,0.9);display:flex;align-items:center;gap:8px;
        border-bottom:1px solid rgba(134,150,160,0.2);
      }
      .operator-frequent-contacts .frequent-title {font-size:11px;color:#8696a0;white-space:nowrap;}
      .operator-frequent-contacts .frequent-contact-btn {
        padding:4px 12px;background:rgba(0,168,132,0.2);border:none;border-radius:16px;
        color:#00a884;font-size:12px;cursor:pointer;white-space:nowrap;
      }
      .operator-frequent-contacts .frequent-contact-btn:hover {background:rgba(0,168,132,0.3);}

      .operator-deleted-toast {
        position:fixed!important;bottom:90px!important;right:20px!important;
        background:rgba(239,68,68,0.95)!important;border-radius:12px!important;padding:12px 16px!important;
        display:flex!important;align-items:center!important;gap:12px!important;z-index:10001!important;
        box-shadow:0 4px 20px rgba(0,0,0,0.4)!important;max-width:350px!important;
        animation:slideIn 0.3s ease!important;
      }
      @keyframes slideIn {from{transform:translateX(100%);opacity:0}to{transform:translateX(0);opacity:1}}
      .operator-deleted-toast .deleted-icon {font-size:24px!important;}
      .operator-deleted-toast .deleted-content {flex:1!important;}
      .operator-deleted-toast .deleted-title {font-size:13px!important;font-weight:600!important;color:#fff!important;margin-bottom:4px!important;}
      .operator-deleted-toast .deleted-text {font-size:12px!important;color:rgba(255,255,255,0.85)!important;word-break:break-word!important;}
      .operator-deleted-toast .deleted-close {
        background:none!important;border:none!important;color:#fff!important;font-size:16px!important;
        cursor:pointer!important;padding:4px!important;opacity:0.7!important;
      }
      .operator-deleted-toast .deleted-close:hover {opacity:1!important;}

      .operator-deleted-panel {
        position:fixed!important;top:50%!important;left:50%!important;transform:translate(-50%,-50%)!important;
        background:#111b21!important;border-radius:16px!important;width:400px!important;max-height:500px!important;
        z-index:10002!important;box-shadow:0 8px 32px rgba(0,0,0,0.5)!important;overflow:hidden!important;
      }
      .operator-deleted-panel .deleted-panel-header {
        display:flex!important;justify-content:space-between!important;align-items:center!important;
        padding:16px 20px!important;background:#202c33!important;border-bottom:1px solid #2a3942!important;
      }
      .operator-deleted-panel .deleted-panel-header h3 {margin:0!important;font-size:16px!important;color:#e9edef!important;}
      .operator-deleted-panel .panel-close {
        background:none!important;border:none!important;color:#8696a0!important;font-size:20px!important;cursor:pointer!important;
      }
      .operator-deleted-panel .deleted-panel-list {padding:12px!important;max-height:400px!important;overflow-y:auto!important;}
      .operator-deleted-panel .deleted-empty {text-align:center!important;color:#8696a0!important;padding:40px 20px!important;font-size:14px!important;}
      .operator-deleted-panel .deleted-item {
        background:#202c33!important;border-radius:8px!important;padding:12px!important;margin-bottom:8px!important;
      }
      .operator-deleted-panel .deleted-item-text {color:#e9edef!important;font-size:14px!important;margin-bottom:6px!important;word-break:break-word!important;}
      .operator-deleted-panel .deleted-item-meta {color:#667781!important;font-size:11px!important;}

      .operator-privacy-btn {
        position:fixed!important;bottom:90px!important;right:20px!important;width:44px!important;height:44px!important;
        border-radius:50%!important;border:none!important;background:rgba(239,68,68,0.9)!important;
        color:#fff!important;font-size:18px!important;cursor:pointer!important;z-index:9998!important;
        box-shadow:0 2px 10px rgba(0,0,0,0.3)!important;
      }
      .operator-privacy-btn:hover {transform:scale(1.1)!important;}

      /* WhatsApp sidebar stays in place but BEHIND our panel - keeps rendering properly */
      body.operator-mode-active.operator-custom-panel-active #side {
        position: relative !important;
        z-index: 1 !important;
      }

      /* SISTEMA DE CAPAS: Panel siempre visible + Chat visible + WhatsApp oculto */
      
      /* Capa 1: Ocultar completamente la barra lateral de WhatsApp */
      body.operator-mode-active #side {
        display: none !important;
        visibility: hidden !important;
        width: 0 !important;
        min-width: 0 !important;
      }

      /* Capa 2: Mostrar la zona de chat de WhatsApp (ahora al lado del panel personalizado) */
      body.operator-mode-active #main {
        display: flex !important;
        visibility: visible !important;
        z-index: 100 !important;
        position: fixed !important;
        top: 0 !important;
        bottom: 0 !important;
        left: 25% !important;
        right: 0 !important;
        width: auto !important;
        height: 100vh !important;
        overflow: auto !important;
        background: #fff !important;
        margin: 0 !important;
        padding: 0 !important;
        border: none !important;
        border-radius: 0 !important;
      }

      /* Custom Chat Panel - Solid background that COVERS WhatsApp sidebar */
      .operator-custom-panel {
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 25% !important;
        min-width: 280px !important;
        max-width: 380px !important;
        height: 100vh !important;
        background: #111b21 !important;
        z-index: 2000 !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        display: flex !important;
        flex-direction: column !important;
        border-right: 1px solid #2a3942 !important;
        box-shadow: 5px 0 25px rgba(0,0,0,0.8) !important;
      }
      .operator-custom-panel.normal-mode {
        background: #111b21 !important;
      }
      .operator-custom-panel.reunion-mode {
        background: #1a1625 !important;
      }
      .operator-custom-panel.enfocado-mode {
        background: #1a1a0f !important;
      }

      /* Ensure main conversation area stays on top */
      body.operator-mode-active.operator-custom-panel-active #main {
        z-index: 100 !important;
        position: relative !important;
      }

      .operator-custom-panel .panel-header {
        padding: 20px 16px !important;
        background: #202c33 !important;
        border-bottom: 1px solid #2a3942 !important;
        display: flex !important;
        align-items: center !important;
        gap: 12px !important;
        flex-shrink: 0 !important;
        position: sticky !important;
        top: 0 !important;
        z-index: 10 !important;
      }
      .operator-custom-panel.normal-mode .panel-header {
        border-left: 3px solid #00a884 !important;
      }
      .operator-custom-panel.reunion-mode .panel-header {
        border-left: 3px solid #8b5cf6 !important;
        background: #1e1a2e !important;
      }
      .operator-custom-panel.enfocado-mode .panel-header {
        border-left: 3px solid #eab308 !important;
        background: #1f1f15 !important;
      }
      .operator-custom-panel .panel-header .panel-icon {
        font-size: 24px !important;
      }
      .operator-custom-panel .panel-header .panel-title {
        font-size: 18px !important;
        font-weight: 600 !important;
        color: #e9edef !important;
      }
      .operator-custom-panel .panel-header .panel-count {
        background: rgba(255,255,255,0.1) !important;
        padding: 4px 10px !important;
        border-radius: 12px !important;
        font-size: 12px !important;
        color: #8696a0 !important;
      }
      .operator-custom-panel .panel-header .panel-refresh-btn {
        margin-left: auto !important;
        background: rgba(255,255,255,0.1) !important;
        border: none !important;
        border-radius: 8px !important;
        padding: 6px 10px !important;
        cursor: pointer !important;
        font-size: 14px !important;
        transition: background 0.2s !important;
      }
      .operator-custom-panel .panel-header .panel-refresh-btn:hover {
        background: rgba(255,255,255,0.2) !important;
      }
      .operator-custom-panel .chat-list {
        padding: 0 !important;
        flex: 1 !important;
        overflow-y: auto !important;
      }
      .operator-custom-panel .custom-chat-item {
        display: flex !important;
        align-items: center !important;
        padding: 12px 16px !important;
        cursor: pointer !important;
        border-bottom: 1px solid rgba(255,255,255,0.05) !important;
        transition: background 0.15s, transform 0.1s !important;
        position: relative !important;
      }
      .operator-custom-panel .custom-chat-item:hover {
        background: rgba(255,255,255,0.05) !important;
      }
      .operator-custom-panel .custom-chat-item:active {
        background: rgba(0,168,132,0.2) !important;
        transform: scale(0.98) !important;
      }
      .operator-custom-panel .custom-chat-item.dragging {
        opacity: 0.5 !important;
        background: rgba(0,168,132,0.2) !important;
      }
      .operator-custom-panel .custom-chat-item.drag-over {
        border-top: 3px solid #00a884 !important;
      }
      .operator-custom-panel.reunion-mode .custom-chat-item.drag-over {
        border-top-color: #8b5cf6 !important;
      }
      .operator-custom-panel.enfocado-mode .custom-chat-item.drag-over {
        border-top-color: #eab308 !important;
      }
      .operator-custom-panel .chat-avatar {
        width: 49px !important;
        height: 49px !important;
        border-radius: 50% !important;
        background: #2a3942 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-size: 20px !important;
        color: #8696a0 !important;
        margin-right: 12px !important;
        flex-shrink: 0 !important;
        overflow: hidden !important;
      }
      .operator-custom-panel .chat-avatar img {
        width: 100% !important;
        height: 100% !important;
        object-fit: cover !important;
      }
      .operator-custom-panel .chat-info {
        flex: 1 !important;
        min-width: 0 !important;
      }
      .operator-custom-panel .chat-name {
        font-size: 16px !important;
        font-weight: 500 !important;
        color: #e9edef !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        margin-bottom: 4px !important;
      }
      .operator-custom-panel .chat-preview {
        font-size: 13px !important;
        color: #8696a0 !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
      }
      .operator-custom-panel .chat-meta {
        display: flex !important;
        flex-direction: column !important;
        align-items: flex-end !important;
        gap: 4px !important;
        margin-left: 8px !important;
      }
      .operator-custom-panel .chat-time {
        font-size: 11px !important;
        color: #667781 !important;
      }
      .operator-custom-panel .chat-drag-handle {
        cursor: grab !important;
        color: #667781 !important;
        font-size: 18px !important;
        padding: 0 8px !important;
        opacity: 0 !important;
        transition: opacity 0.15s !important;
      }
      .operator-custom-panel .custom-chat-item:hover .chat-drag-handle {
        opacity: 1 !important;
      }
      .operator-custom-panel .chat-drag-handle:active {
        cursor: grabbing !important;
      }
      .operator-custom-panel .chat-remove-btn {
        position: absolute !important;
        right: 12px !important;
        top: 50% !important;
        transform: translateY(-50%) !important;
        background: rgba(239,68,68,0.8) !important;
        border: none !important;
        border-radius: 50% !important;
        width: 24px !important;
        height: 24px !important;
        color: #fff !important;
        font-size: 14px !important;
        cursor: pointer !important;
        opacity: 0 !important;
        transition: opacity 0.15s !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      .operator-custom-panel .custom-chat-item:hover .chat-remove-btn {
        opacity: 1 !important;
      }
      .operator-custom-panel .chat-actions {
        display: flex !important;
        gap: 4px !important;
        opacity: 0 !important;
        transition: opacity 0.15s !important;
      }
      .operator-custom-panel .custom-chat-item:hover .chat-actions {
        opacity: 1 !important;
      }
      .operator-custom-panel .chat-action-btn {
        width: 28px !important;
        height: 28px !important;
        border-radius: 6px !important;
        border: none !important;
        background: rgba(255,255,255,0.1) !important;
        font-size: 14px !important;
        cursor: pointer !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        transition: all 0.15s !important;
      }
      .operator-custom-panel .chat-action-btn:hover {
        background: rgba(255,255,255,0.2) !important;
        transform: scale(1.1) !important;
      }
      .operator-custom-panel .chat-action-btn.active {
        background: #00a884 !important;
      }
      .operator-custom-panel .chat-action-btn.fav-btn.active {
        background: #f59e0b !important;
      }
      .operator-custom-panel .chat-action-btn[data-action="reunion"].active {
        background: #8b5cf6 !important;
      }
      .operator-custom-panel .chat-action-btn[data-action="enfocado"].active {
        background: #eab308 !important;
      }
      .operator-custom-panel .empty-state {
        text-align: center !important;
        padding: 60px 20px !important;
        color: #8696a0 !important;
      }
      .operator-custom-panel .empty-state .empty-icon {
        font-size: 48px !important;
        margin-bottom: 16px !important;
        opacity: 0.5 !important;
      }
      .operator-custom-panel .empty-state .empty-title {
        font-size: 16px !important;
        font-weight: 500 !important;
        margin-bottom: 8px !important;
        color: #e9edef !important;
      }
      .operator-custom-panel .empty-state .empty-text {
        font-size: 14px !important;
        line-height: 1.5 !important;
      }

    `;
    document.head.appendChild(style);
  },

  removeNoiseReduction() {
    $('#operator-mode-css')?.remove();
    $$('[data-operator-hidden="true"]').forEach(el => {
      el.style.cssText = '';
      delete el.dataset.operatorHidden;
    });
    $$('[data-operator-dimmed="true"]').forEach(el => {
      el.style.cssText = '';
      delete el.dataset.operatorDimmed;
    });
    document.body.style.removeProperty('animation');
    document.body.style.removeProperty('transition');
  },

  getChatId(row) {
    const nameEl = row.querySelector('span[title]');
    return nameEl ? nameEl.getAttribute('title') : null;
  },

  isChatInCurrentState(chatId) {
    if (currentState === 'normal') return true;
    if (!chatId || !chatStates[chatId]) return false;
    return chatStates[chatId].includes(currentState);
  },

  isGroupChat(row) {
    // Check for group icon
    const groupIcon = row.querySelector('span[data-icon="default-group"], span[data-icon="group"]');
    if (groupIcon) return true;

    // Check for community icon
    const communityIcon = row.querySelector('span[data-icon="community"], span[data-icon="community-group"]');
    if (communityIcon) return true;

    // Check for group-specific image URLs
    const allImages = row.querySelectorAll('img');
    for (const img of allImages) {
      const src = img.src || '';
      if (src.includes('g.us') || src.includes('-group') || src.includes('group_')) {
        return true;
      }
    }

    // Check for multiple participant icons or indicators
    const participantIcon = row.querySelector('[data-icon*="participant"], [data-icon*="members"]');
    if (participantIcon) return true;

    // Check row for group-specific aria labels
    const ariaLabel = row.getAttribute('aria-label') || '';
    if (/grupo|group|community/i.test(ariaLabel)) return true;

    // Check the chat cell for group indicators
    const cellContent = row.innerHTML || '';
    if (cellContent.includes('data-icon="default-group"') ||
        cellContent.includes('data-icon="community"')) {
      return true;
    }

    // Check for group avatar placeholder (multiple silhouettes)
    const avatarEl = row.querySelector('[data-testid="cell-frame-primary-detail"]');
    if (avatarEl) {
      const avatarHtml = avatarEl.innerHTML || '';
      if (avatarHtml.includes('default-group') || avatarHtml.includes('community')) {
        return true;
      }
    }

    return false;
  },

  applyVisualPrioritization() {
    if (!currentConfig.filters.highlightUnread) return { high: 0, medium: 0, low: 0 };

    const pane = $('#pane-side');
    if (!pane) { log.warn('Panel lateral no encontrado'); return { high: 0, medium: 0, low: 0 }; }

    const rows = $$('div[role="row"]', pane);
    const stats = { high: 0, medium: 0, low: 0, favorites: 0, hidden: 0, total: rows.length };
    const visibleRows = [];
    const ROW_HEIGHT = 72;

    log.debug(`Procesando ${rows.length} filas`);

    rows.forEach(row => {
      const chatId = this.getChatId(row);

      row.classList.remove('dragging', 'drag-over');
      row.removeAttribute('draggable');
      delete row.dataset.operatorHidden;
      row.style.removeProperty('visibility');
      row.style.removeProperty('height');
      row.style.removeProperty('min-height');
      row.style.removeProperty('overflow');
      row.style.removeProperty('padding');
      row.style.removeProperty('margin');
      row.style.removeProperty('display');

      const isFavorite = chatId && favoriteChats.has(chatId);
      const inCurrentState = chatId ? this.isChatInCurrentState(chatId) : true;

      if (!inCurrentState && currentState !== 'normal') {
        row.dataset.operatorHidden = 'state';
        stats.hidden++;
        return;
      }

      if (chatId) row.dataset.chatId = chatId;

      const hasUnreadBadge =
        row.querySelector('[data-has-unread-badge]') !== null ||
        row.querySelector('span[aria-label*="no leído" i]') !== null ||
        row.querySelector('span[aria-label*="unread" i]') !== null;

      if (isFavorite) {
        row.dataset.operatorPriority = 'favorite';
        stats.favorites++;
        if (hasUnreadBadge) stats.high++;
      } else if (hasUnreadBadge) {
        row.dataset.operatorPriority = 'high';
        stats.high++;
      } else {
        row.dataset.operatorPriority = 'low';
        stats.low++;
      }

      row.style.setProperty('position', 'relative', 'important');
      visibleRows.push({ row, chatId });
      if (chatId) this.addChatActions(row, chatId);
    });

    if (currentState !== 'normal' && visibleRows.length > 0) {
      const order = stateOrder[currentState] || [];
      visibleRows.sort((a, b) => {
        const idxA = order.indexOf(a.chatId);
        const idxB = order.indexOf(b.chatId);
        if (idxA === -1 && idxB === -1) return 0;
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        return idxA - idxB;
      });

      visibleRows.forEach(({ row }, index) => {
        row.style.setProperty('transform', `translateY(${index * ROW_HEIGHT}px)`, 'important');
        row.style.setProperty('top', '0', 'important');
        row.setAttribute('draggable', 'true');
        this.setupDragEvents(row);
      });

      const container = pane.querySelector('div[style*="height"]') || pane.firstElementChild;
      if (container) {
        container.style.setProperty('height', `${visibleRows.length * ROW_HEIGHT}px`, 'important');
      }
    } else {
      rows.forEach(row => {
        row.style.removeProperty('transform');
        row.style.removeProperty('top');
      });
    }

    if (currentConfig.productivity.showTimeBadges) this.applyTimeBadges();
    log.info(`Priorización: ${stats.favorites} fav, ${stats.high} no leídos, ${stats.low} otros, ${stats.hidden} ocultos (${stats.total} total)`);
    return stats;
  },

  addChatActions(row, chatId) {
    if (!chatId || row.querySelector('.operator-chat-actions')) return;

    const isFav = favoriteChats.has(chatId);
    const states = chatStates[chatId] || [];

    const actions = document.createElement('div');
    actions.className = 'operator-chat-actions';
    actions.dataset.operatorElement = 'true';

    if (currentState !== 'normal') {
      actions.innerHTML += `<span class="operator-drag-handle" title="Arrastrar para ordenar">⋮⋮</span>`;
    }

    actions.innerHTML += `
      <button class="action-btn fav-btn ${isFav ? 'active' : ''}" data-action="favorite" title="Favorito">★</button>
      <button class="action-btn ${states.includes('reunion') ? 'active' : ''}" data-state="reunion" title="Reunión">🤝</button>
      <button class="action-btn ${states.includes('enfocado') ? 'active' : ''}" data-state="enfocado" title="Enfocado">🎯</button>
    `;

    actions.querySelectorAll('.action-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (btn.dataset.action === 'favorite') {
          if (favoriteChats.has(chatId)) {
            favoriteChats.delete(chatId);
          } else {
            favoriteChats.add(chatId);
          }
          this.saveFavorites();
          btn.classList.toggle('active');
          this.applyVisualPrioritization();
        } else if (btn.dataset.state) {
          this.toggleChatState(chatId, btn.dataset.state, row);
          btn.classList.toggle('active');
        }
      };
    });

    row.appendChild(actions);
  },

  captureChatInfo(row, chatId) {
    if (!chatId) return null;

    const nameEl = row.querySelector('span[title]');
    const avatarEl = row.querySelector('img[src*="ppic"], img[src*="u/"], img[draggable="false"]');
    const previewEl = row.querySelector('span[dir="ltr"]:not([title])') || row.querySelector('span.ggj6brxn');
    const timeEl = row.querySelector('div[class*="_ak8i"]') || row.querySelector('span[dir="auto"]');

    const info = {
      name: nameEl?.getAttribute('title') || nameEl?.textContent || chatId,
      avatar: avatarEl?.src || null,
      lastMsg: previewEl?.textContent || '',
      lastMsgTime: timeEl?.textContent || '',
      capturedAt: Date.now()
    };

    chatInfoCache[chatId] = info;
    this.saveChatInfoCache();
    log.debug(`Chat info captured: ${chatId}`, info);
    return info;
  },

  getChatInfo(chatId) {
    return chatInfoCache[chatId] || { name: chatId, avatar: null, lastMsg: '', lastMsgTime: '' };
  },

  createCustomPanel() {
    let panel = $('#operator-custom-panel');
    if (panel) panel.remove();

    const stateConfig = {
      normal: { icon: '📋', title: 'Todos los Chats', class: 'normal-mode', bg: '#111b21' },
      reunion: { icon: '🤝', title: 'Modo Reunión', class: 'reunion-mode', bg: '#1a1625' },
      enfocado: { icon: '🎯', title: 'Modo Enfocado', class: 'enfocado-mode', bg: '#1a1a0f' }
    };

    const config = stateConfig[currentState];
    if (!config) return;

    let chatsToShow = [];

    if (currentState === 'normal') {
      // In normal mode, capture all visible chats from WhatsApp
      chatsToShow = this.captureAllVisibleChats();
    } else {
      // In filtered modes, show only assigned chats
      const chatsInState = Object.entries(chatStates)
        .filter(([_, states]) => states.includes(currentState))
        .map(([chatId]) => chatId);

      const order = stateOrder[currentState] || [];
      chatsToShow = [...chatsInState].sort((a, b) => {
        const idxA = order.indexOf(a);
        const idxB = order.indexOf(b);
        if (idxA === -1 && idxB === -1) return 0;
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        return idxA - idxB;
      });
    }

    log.info(`Chats en estado ${currentState}:`, chatsToShow.length);

    panel = document.createElement('div');
    panel.id = 'operator-custom-panel';
    panel.className = `operator-custom-panel ${config.class}`;
    panel.dataset.operatorElement = 'true';

    // Header
    const header = document.createElement('div');
    header.className = 'panel-header';
    header.innerHTML = `
      <span class="panel-icon">${config.icon}</span>
      <span class="panel-title">${config.title}</span>
      <span class="panel-count">${chatsToShow.length} chats</span>
      <button class="panel-refresh-btn" title="Actualizar lista">🔄</button>
    `;
    panel.appendChild(header);

    // Refresh button click handler
    header.querySelector('.panel-refresh-btn').addEventListener('click', () => {
      this.refreshAllChatsFromWhatsApp();
      setTimeout(() => this.createCustomPanel(), 500);
    });

    // Chat list container
    const chatList = document.createElement('div');
    chatList.className = 'chat-list';

    if (chatsToShow.length === 0) {
      const emptyMsg = currentState === 'normal'
        ? 'No se encontraron chats. Haz clic en 🔄 para actualizar.'
        : `Agrega chats usando los botones ${config.icon} que aparecen al pasar el cursor sobre cada chat en el modo Normal.`;

      chatList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${config.icon}</div>
          <div class="empty-title">Sin chats en ${config.title}</div>
          <div class="empty-text">${emptyMsg}</div>
        </div>
      `;
    } else {
      chatsToShow.forEach(chatId => {
        const info = this.getChatInfo(chatId);
        const chatItem = this.createCustomChatItem(chatId, info);
        chatList.appendChild(chatItem);
      });
    }

    panel.appendChild(chatList);

    // Add to DOM
    document.body.appendChild(panel);
    customPanelVisible = true;
    document.body.classList.add('operator-custom-panel-active');

    log.success(`Panel personalizado creado para ${currentState} con ${chatsToShow.length} chats`);
  },

  captureAllVisibleChats() {
    const pane = $('#pane-side');
    if (!pane) return [];

    const rows = $$('div[role="row"]', pane);
    const chatIds = [];

    rows.forEach(row => {
      const chatId = this.getChatId(row);
      if (chatId) {
        const hideGroups = currentConfig.filters.hideGroups && this.isGroupChat(row);
        if (!hideGroups) {
          this.captureChatInfo(row, chatId);
          chatIds.push(chatId);
        }
      }
    });

    return chatIds;
  },

  refreshAllChatsFromWhatsApp() {
    const pane = $('#pane-side');
    if (!pane) return;

    const rows = $$('div[role="row"]', pane);
    let updated = 0;

    rows.forEach(row => {
      const chatId = this.getChatId(row);
      if (chatId) {
        this.captureChatInfo(row, chatId);
        updated++;
      }
    });

    log.info(`Actualizada info de ${updated} chats`);
  },

  createCustomChatItem(chatId, info) {
    const item = document.createElement('div');
    item.className = 'custom-chat-item';
    item.dataset.chatId = chatId;
    item.draggable = currentState !== 'normal';

    // Use chatId as fallback if no name in info
    const displayName = info.name || chatId;
    const firstLetter = displayName.charAt(0).toUpperCase();

    const avatarContent = info.avatar
      ? `<img src="${info.avatar}" alt="${displayName}" onerror="this.style.display='none';this.parentElement.textContent='${firstLetter}'" />`
      : firstLetter;

    const previewText = info.lastMsg || 'Toca para abrir el chat';

    // Check if chat is in states
    const states = chatStates[chatId] || [];
    const inReunion = states.includes('reunion');
    const inEnfocado = states.includes('enfocado');
    const isFavorite = favoriteChats.has(chatId);

    // Build action buttons based on current state
    let actionsHtml = '';
    if (currentState === 'normal') {
      actionsHtml = `
        <div class="chat-actions">
          <button class="chat-action-btn fav-btn ${isFavorite ? 'active' : ''}" data-action="favorite" title="Favorito">★</button>
          <button class="chat-action-btn ${inReunion ? 'active' : ''}" data-action="reunion" title="Agregar a Reunión">🤝</button>
          <button class="chat-action-btn ${inEnfocado ? 'active' : ''}" data-action="enfocado" title="Agregar a Enfocado">🎯</button>
        </div>
      `;
    } else {
      actionsHtml = `
        <span class="chat-drag-handle" title="Arrastrar para ordenar">⋮⋮</span>
        <button class="chat-remove-btn" title="Quitar de ${currentState}">✕</button>
      `;
    }

    item.innerHTML = `
      ${currentState !== 'normal' ? '<span class="chat-drag-handle" title="Arrastrar para ordenar">⋮⋮</span>' : ''}
      <div class="chat-avatar">${avatarContent}</div>
      <div class="chat-info">
        <div class="chat-name">${this.escapeHtml(displayName)}</div>
        <div class="chat-preview">${this.escapeHtml(previewText)}</div>
      </div>
      <div class="chat-meta">
        <span class="chat-time">${info.lastMsgTime || ''}</span>
        ${currentState === 'normal' ? actionsHtml : ''}
      </div>
      ${currentState !== 'normal' ? '<button class="chat-remove-btn" title="Quitar de ' + currentState + '">✕</button>' : ''}
    `;

    // Click to open chat
    item.addEventListener('click', (e) => {
      if (e.target.closest('.chat-remove-btn') ||
          e.target.closest('.chat-drag-handle') ||
          e.target.closest('.chat-action-btn')) return;
      this.openChatById(chatId);
    });

    // Action buttons for normal mode
    if (currentState === 'normal') {
      item.querySelectorAll('.chat-action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const action = btn.dataset.action;
          if (action === 'favorite') {
            if (favoriteChats.has(chatId)) {
              favoriteChats.delete(chatId);
            } else {
              favoriteChats.add(chatId);
            }
            this.saveFavorites();
            btn.classList.toggle('active');
          } else {
            this.toggleChatState(chatId, action);
            btn.classList.toggle('active');
          }
        });
      });
    }

    // Remove button for filtered modes
    const removeBtn = item.querySelector('.chat-remove-btn');
    if (removeBtn) {
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleChatState(chatId, currentState);
        this.createCustomPanel();
      });
    }

    // Drag events for filtered modes
    if (currentState !== 'normal') {
      this.setupCustomPanelDragEvents(item);
    }

    return item;
  },

  setupCustomPanelDragEvents(item) {
    item.addEventListener('dragstart', (e) => {
      draggedChat = item.dataset.chatId;
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    item.addEventListener('dragend', () => {
      item.classList.remove('dragging');
      $$('.drag-over').forEach(el => el.classList.remove('drag-over'));
      draggedChat = null;
    });

    item.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (draggedChat && draggedChat !== item.dataset.chatId) {
        item.classList.add('drag-over');
      }
    });

    item.addEventListener('dragleave', () => {
      item.classList.remove('drag-over');
    });

    item.addEventListener('drop', (e) => {
      e.preventDefault();
      item.classList.remove('drag-over');
      if (!draggedChat || draggedChat === item.dataset.chatId) return;

      const targetId = item.dataset.chatId;
      this.reorderChat(draggedChat, targetId);
      this.createCustomPanel();
    });
  },

  openChatById(chatId) {
    log.info(`[ABRIENDO CHAT] chatId: ${chatId}`);
    log.debug(`Buscando chat en WhatsApp (DOM oculto) y abriendo...`);
    
    // El chat se abre clickeando el elemento en #side (que está oculto pero funcional)
    // El contenido aparecerá automáticamente en #main (que sí es visible)
    this.openChatDirectly(chatId);
  },

  openChatDirectly(chatId) {
    log.group(`openChatDirectly: Abriendo "${chatId}"`);
    
    // La estrategia es encontrar el chat en la DOM de WhatsApp (#side está oculto pero existe)
    // y hacer click en él. El contenido aparecerá en #main que ya está posicionado correctamente
    
    // Intentamos 3 veces porque a veces WhatsApp tarda en renderizar
    let attempts = 0;
    const maxAttempts = 3;
    
    const tryClick = () => {
      attempts++;
      log.debug(`Intento ${attempts}/${maxAttempts}...`);
      
      // Buscar en la DOM de WhatsApp (aunque #side esté oculta con display:none)
      const side = $('#pane-side') || $('#side');
      if (!side) {
        log.error(`Panel no encontrado`);
        log.groupEnd();
        return;
      }
      
      // Buscar todas las filas de chat
      const rows = $$('div[role="row"]', side);
      log.debug(`Filas encontradas: ${rows.length}`);
      
      // Buscar el chat por su título/ID
      for (const row of rows) {
        const nameEl = row.querySelector('span[title]');
        if (!nameEl) continue;
        
        const title = nameEl.getAttribute('title');
        log.debug(`  Comparando: "${title}" === "${chatId}" ? ${title === chatId}`);
        
        if (title === chatId) {
          log.success(`✓ Chat encontrado, haciendo click...`);
          this.performDirectClick(row, chatId);
          log.groupEnd();
          return;
        }
      }
      
      // Si no lo encontramos y aún tenemos intentos, reintentar
      if (attempts < maxAttempts) {
        log.debug(`Chat no encontrado, reintentando en 200ms...`);
        setTimeout(tryClick, 200);
      } else {
        log.error(`✗ Chat no encontrado después de ${maxAttempts} intentos`);
        log.groupEnd();
      }
    };
    
    tryClick();
  },

  performDirectClick(row, chatId) {
    try {
      log.debug(`Ejecutando click en elemento...`);
      
      // Encontrar el elemento clickeable dentro de la fila
      const clickTarget = row.querySelector('[data-testid="cell-frame-container"]') ||
                         row.querySelector('div[role="gridcell"]') ||
                         row;

      // Crear y disparar eventos de click reales
      const rect = row.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;

      // Disparar eventos del ratón
      clickTarget.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: x, clientY: y }));
      clickTarget.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: x, clientY: y }));
      clickTarget.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }));

      // Intenta click directo también
      try {
        clickTarget.click();
      } catch (e) {
        log.debug(`click() directo no funcionó, pero los eventos mousedown/up/click se despacharon`);
      }

      log.success(`✓ Chat abierto: ${chatId}`);
      
      // Capturar info del chat para actualizar el panel
      setTimeout(() => {
        this.captureChatInfo(row, chatId);
      }, 100);

    } catch (e) {
      log.error(`Error en performDirectClick: ${e.message}`);
    }
  },


  hideCustomPanel() {
    $('#operator-custom-panel')?.remove();
    customPanelVisible = false;
    document.body.classList.remove('operator-custom-panel-active');
  },

  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  saveChatInfoCache() {
    // Debounce saves to avoid too many writes
    clearTimeout(saveCacheTimeout);
    saveCacheTimeout = setTimeout(async () => {
      try {
        // Use local storage for large data (10MB limit vs sync's 8KB per item)
        await chrome.storage.local.set({ chatInfoCache });
        log.debug('Cache guardado');
      } catch (e) {
        log.warn('Error saving chat info cache', e.message);
      }
    }, 2000);
  },

  refreshChatInfoForAssignedChats() {
    // Refresh info for chats that are assigned to states
    const assignedChats = new Set(Object.keys(chatStates));
    if (assignedChats.size === 0) return;

    const pane = $('#pane-side');
    if (!pane) return;

    const rows = $$('div[role="row"]', pane);
    let updated = 0;

    rows.forEach(row => {
      const chatId = this.getChatId(row);
      if (chatId && assignedChats.has(chatId)) {
        this.captureChatInfo(row, chatId);
        updated++;
      }
    });

    if (updated > 0) {
      log.debug(`Refreshed info for ${updated} assigned chats`);
    }
  },

  refreshChatInfoFromWhatsApp() {
    // Scan chat info from hidden WhatsApp pane
    const pane = $('#pane-side');
    if (!pane) return;

    const assignedChats = new Set(Object.keys(chatStates));
    const rows = $$('div[role="row"]', pane);
    let updated = 0;

    rows.forEach(row => {
      const chatId = this.getChatId(row);
      if (chatId && assignedChats.has(chatId)) {
        this.captureChatInfo(row, chatId);
        updated++;
      }
    });

    log.info(`Actualizada info de ${updated} chats`);
  },

  setupDragEvents(row) {
    if (row.dataset.dragSetup) return;
    row.dataset.dragSetup = 'true';

    row.addEventListener('dragstart', (e) => {
      draggedChat = row.dataset.chatId;
      row.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    row.addEventListener('dragend', () => {
      row.classList.remove('dragging');
      $$('.drag-over').forEach(el => el.classList.remove('drag-over'));
      draggedChat = null;
    });

    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (draggedChat && draggedChat !== row.dataset.chatId) {
        row.classList.add('drag-over');
      }
    });

    row.addEventListener('dragleave', () => {
      row.classList.remove('drag-over');
    });

    row.addEventListener('drop', (e) => {
      e.preventDefault();
      row.classList.remove('drag-over');
      if (!draggedChat || draggedChat === row.dataset.chatId) return;

      const targetId = row.dataset.chatId;
      this.reorderChat(draggedChat, targetId);
    });
  },

  reorderChat(draggedId, targetId) {
    if (!stateOrder[currentState]) stateOrder[currentState] = [];
    const order = stateOrder[currentState];

    let dragIdx = order.indexOf(draggedId);
    let targetIdx = order.indexOf(targetId);

    if (dragIdx === -1) {
      order.push(draggedId);
      dragIdx = order.length - 1;
    }
    if (targetIdx === -1) {
      order.push(targetId);
      targetIdx = order.length - 1;
    }

    order.splice(dragIdx, 1);
    const newTargetIdx = order.indexOf(targetId);
    order.splice(newTargetIdx, 0, draggedId);

    this.saveStateOrder();
    this.applyVisualPrioritization();
    log.info(`Chat reordenado: ${draggedId} antes de ${targetId}`);
  },

  toggleChatState(chatId, state, row = null) {
    if (!chatStates[chatId]) chatStates[chatId] = [];
    const idx = chatStates[chatId].indexOf(state);
    const wasAdded = idx === -1;

    if (wasAdded) {
      chatStates[chatId].push(state);
      if (!stateOrder[state]) stateOrder[state] = [];
      if (!stateOrder[state].includes(chatId)) {
        stateOrder[state].push(chatId);
      }
      // Capture chat info when adding to a state
      if (row) {
        this.captureChatInfo(row, chatId);
      } else {
        // Try to find the row and capture info
        const pane = $('#pane-side');
        if (pane) {
          const rows = $$('div[role="row"]', pane);
          for (const r of rows) {
            const nameEl = r.querySelector('span[title]');
            if (nameEl && nameEl.getAttribute('title') === chatId) {
              this.captureChatInfo(r, chatId);
              break;
            }
          }
        }
      }
    } else {
      chatStates[chatId].splice(idx, 1);
      if (chatStates[chatId].length === 0) delete chatStates[chatId];
      if (stateOrder[state]) {
        const orderIdx = stateOrder[state].indexOf(chatId);
        if (orderIdx > -1) stateOrder[state].splice(orderIdx, 1);
      }
    }

    this.saveChatStates();
    this.saveStateOrder();
    this.applyVisualPrioritization();
    this.updateStatsPanel();
    log.info(`Chat "${chatId}" ${wasAdded ? 'agregado a' : 'removido de'} estado: ${state}`);
  },

  setCurrentState(state) {
    currentState = state;
    this.injectCSS();
    this.saveChatStates();

    // Always use custom panel for unified design
    this.createCustomPanel();

    this.updateStateSelector();
    this.updateStatsPanel();
    log.success(`Estado cambiado a: ${state}`);
  },

  createStateSelector() {
    if ($('#operator-state-selector')) return;
    const selector = document.createElement('div');
    selector.id = 'operator-state-selector';
    selector.className = 'operator-state-selector';
    selector.dataset.operatorElement = 'true';

    const stateConfig = [
      { id: 'normal', icon: '📋', label: 'Normal' },
      { id: 'reunion', icon: '🤝', label: 'Reunión' },
      { id: 'enfocado', icon: '🎯', label: 'Enfocado' }
    ];

    stateConfig.forEach(s => {
      const btn = document.createElement('button');
      btn.className = `state-btn ${currentState === s.id ? 'active' : ''}`;
      btn.dataset.state = s.id;
      btn.innerHTML = `${s.icon} ${s.label}`;
      btn.onclick = () => this.setCurrentState(s.id);
      selector.appendChild(btn);
    });

    document.body.appendChild(selector);
  },

  updateStateSelector() {
    const selector = $('#operator-state-selector');
    if (!selector) return;
    selector.querySelectorAll('.state-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.state === currentState);
    });
  },

  applyTimeBadges() {
    $$(SELECTORS.chatItems, document).forEach(chat => {
      const time = chat.querySelector('span[data-testid="msg-time"]') || chat.querySelector('span[title]');
      if (time && !chat.querySelector('.operator-time-badge')) {
        const badge = document.createElement('div');
        badge.className = 'operator-time-badge';
        badge.textContent = this.formatTimeAgo(time.textContent || time.title);
        badge.dataset.operatorElement = 'true';
        chat.style.position = 'relative';
        chat.appendChild(badge);
      }
    });
  },

  formatTimeAgo(str) {
    if (!str) return '';
    if (str.includes(':')) {
      const [h, m] = str.split(':').map(Number);
      const now = new Date();
      const msg = new Date();
      msg.setHours(h, m, 0);
      const diff = Math.floor((now - msg) / 60000);
      if (diff < 60) return `${diff}m`;
      if (diff < 1440) return `${Math.floor(diff / 60)}h`;
    }
    if (/ayer/i.test(str)) return '1d';
    if (str.includes('/')) return '7d+';
    return str;
  },

  removeVisualPrioritization() {
    $$('[data-operator-priority]').forEach(el => {
      el.style.removeProperty('transform');
      el.style.removeProperty('top');
      el.removeAttribute('draggable');
      el.classList.remove('dragging', 'drag-over');
      delete el.dataset.operatorPriority;
      delete el.dataset.chatId;
      delete el.dataset.dragSetup;
    });
    $$('[data-operator-hidden="state"]').forEach(el => {
      delete el.dataset.operatorHidden;
    });
    const pane = $('#pane-side');
    if (pane) {
      const container = pane.querySelector('div[style*="height"]') || pane.firstElementChild;
      if (container) container.style.removeProperty('height');
    }
    $$('.operator-time-badge').forEach(el => el.remove());
    $$('.operator-chat-actions').forEach(el => el.remove());
    $('#operator-state-selector')?.remove();
    $('#operator-custom-panel')?.remove();
    document.body.classList.remove('operator-custom-panel-active');
    customPanelVisible = false;
    draggedChat = null;
  },

  applyIntelligentFilters() {
    const config = currentConfig.filters;
    const stats = { groupsHidden: 0, groupsCollapsed: 0, groupNames: [] };
    const pane = $('#pane-side');
    if (!pane) return stats;

    const rows = $$('div[role="row"]', pane);

    if (config.hideGroups) {
      rows.forEach(chat => {
        // Skip if already hidden by state filter
        if (chat.dataset.operatorHidden === 'state') return;

        if (this.isGroupChat(chat)) {
          chat.style.setProperty('display', 'none', 'important');
          chat.style.setProperty('visibility', 'hidden', 'important');
          chat.style.setProperty('height', '0', 'important');
          chat.style.setProperty('overflow', 'hidden', 'important');
          chat.dataset.operatorFiltered = 'group';

          const nameEl = chat.querySelector('span[title]');
          if (nameEl) stats.groupNames.push(nameEl.getAttribute('title'));
          stats.groupsHidden++;
        }
      });
      log.info(`Filtro grupos: ${stats.groupsHidden} grupos ocultos`, stats.groupNames.slice(0, 5));
    }

    if (config.collapseInactiveGroups && !config.hideGroups) {
      rows.forEach(chat => {
        // Skip if already hidden
        if (chat.dataset.operatorHidden === 'state' ||
            chat.dataset.operatorFiltered === 'group') return;

        const isGroup = this.isGroupChat(chat);
        const hasBadge = chat.querySelector('[data-has-unread-badge]') ||
                         chat.querySelector('span[aria-label*="no leído" i]') ||
                         chat.querySelector('span[aria-label*="unread" i]');
        if (isGroup && !hasBadge) {
          chat.style.setProperty('opacity', '0.3', 'important');
          chat.style.setProperty('max-height', '45px', 'important');
          chat.style.setProperty('overflow', 'hidden', 'important');
          chat.dataset.operatorCollapsed = 'true';
          stats.groupsCollapsed++;
        }
      });
      log.info(`Filtro colapsar: ${stats.groupsCollapsed} grupos colapsados`);
    }

    return stats;
  },

  removeFilters() {
    $$('[data-operator-filtered]').forEach(el => {
      el.style.removeProperty('display');
      el.style.removeProperty('visibility');
      el.style.removeProperty('height');
      el.style.removeProperty('overflow');
      delete el.dataset.operatorFiltered;
    });
    $$('[data-operator-collapsed]').forEach(el => {
      el.style.removeProperty('opacity');
      el.style.removeProperty('max-height');
      el.style.removeProperty('overflow');
      delete el.dataset.operatorCollapsed;
    });
  },

  applyProductivityEnhancements() {
    const stats = { statsPanel: false, frequentContacts: false };
    if (currentConfig.productivity.showQuickStats) {
      this.createStatsPanel();
      stats.statsPanel = true;
    }
    if (currentConfig.productivity.showFrequentContacts) {
      this.createFrequentContactsBar();
      stats.frequentContacts = true;
    }
    return stats;
  },

  getStats() {
    const pane = $('#pane-side');
    if (!pane) return { chats: 0, unread: 0, favorites: 0, visible: 0 };
    const rows = $$('div[role="row"]', pane);
    let unread = 0, visible = 0;
    rows.forEach(row => {
      if (row.style.display !== 'none') visible++;
      if (row.querySelector('[data-has-unread-badge]') ||
          row.querySelector('span[aria-label*="no leído" i]') ||
          row.querySelector('span[aria-label*="unread" i]')) unread++;
    });
    return { chats: rows.length, unread, favorites: favoriteChats.size, visible };
  },

  createStatsPanel() {
    if ($('#operator-stats-panel')) return;
    const { unread, favorites, visible } = this.getStats();
    const time = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

    const panel = document.createElement('div');
    panel.id = 'operator-stats-panel';
    panel.className = 'operator-stats-panel';
    panel.dataset.operatorElement = 'true';
    panel.innerHTML = `
      <div class="stat-item"><span class="stat-label">Visibles</span><span class="stat-value" id="stat-visible">${visible}</span></div>
      <div class="stat-item"><span class="stat-label">No leídos</span><span class="stat-value" id="stat-unread">${unread}</span></div>
      <div class="stat-item"><span class="stat-label">★ Favs</span><span class="stat-value" id="stat-favs">${favorites}</span></div>
      <div class="stat-item"><span class="stat-label">Hora</span><span class="stat-value" id="stat-time">${time}</span></div>
    `;
    document.body.appendChild(panel);
    this.statsInterval = setInterval(() => this.updateStatsPanel(), 30000);
  },

  updateStatsPanel() {
    const panel = $('#operator-stats-panel');
    if (!panel) return;
    const { unread, favorites, visible } = this.getStats();
    const visibleEl = panel.querySelector('#stat-visible');
    const unreadEl = panel.querySelector('#stat-unread');
    const favsEl = panel.querySelector('#stat-favs');
    const timeEl = panel.querySelector('#stat-time');
    if (visibleEl) visibleEl.textContent = visible;
    if (unreadEl) unreadEl.textContent = unread;
    if (favsEl) favsEl.textContent = favorites;
    if (timeEl) timeEl.textContent = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  },

  createFrequentContactsBar() {
    if ($('#operator-frequent-contacts')) return;
    const chatList = $(SELECTORS.chatList);
    if (!chatList) return;

    const pinnedChats = $$('[data-icon="pinned2"]').slice(0, 5).map(p => p.closest('div[role="row"]')).filter(Boolean);
    if (!pinnedChats.length) return;

    const bar = document.createElement('div');
    bar.id = 'operator-frequent-contacts';
    bar.className = 'operator-frequent-contacts';
    bar.dataset.operatorElement = 'true';
    bar.innerHTML = '<div class="frequent-title">Frecuentes:</div>';

    pinnedChats.forEach(chat => {
      const name = chat.querySelector('span[title]')?.textContent || 'Contacto';
      const btn = document.createElement('button');
      btn.className = 'frequent-contact-btn';
      btn.textContent = name.slice(0, 15);
      btn.onclick = () => chat.click();
      bar.appendChild(btn);
    });

    chatList.parentElement?.insertBefore(bar, chatList);
  },

  removeProductivityEnhancements() {
    if (this.statsInterval) {
      clearInterval(this.statsInterval);
      this.statsInterval = null;
    }
    $$('[data-operator-element="true"]').forEach(el => el.remove());
  },

  applyPrivacyFeatures() {
    const config = currentConfig.privacy;
    if (!config) return;

    if (config.antiRevoke) {
      this.setupAntiRevoke();
      this.createPrivacyButton();
    }
    if (config.hideOnlineStatus) this.hideOnlineStatus();
    if (config.hideTypingStatus) this.hideTypingStatus();
    if (config.hideReadReceipts) this.hideReadReceipts();

    log.info('Funciones de privacidad aplicadas', config);
  },

  createPrivacyButton() {
    if ($('#operator-privacy-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'operator-privacy-btn';
    btn.className = 'operator-privacy-btn';
    btn.innerHTML = '🗑️';
    btn.title = 'Ver mensajes eliminados';
    btn.dataset.operatorElement = 'true';
    btn.onclick = () => this.showDeletedMessagesPanel();
    document.body.appendChild(btn);
  },

  setupAntiRevoke() {
    const mainPanel = $('#main');
    if (!mainPanel || mainPanel.dataset.antiRevokeActive) return;
    mainPanel.dataset.antiRevokeActive = 'true';

    const cacheMessages = () => {
      $$('div[data-id]', mainPanel).forEach(msg => {
        const msgId = msg.dataset.id;
        if (!msgId || messageCache.has(msgId)) return;
        const textEl = msg.querySelector('span.selectable-text');
        const imgEl = msg.querySelector('img[src*="blob:"]');
        const time = msg.querySelector('span[data-testid="msg-time"]')?.textContent;
        if (textEl || imgEl) {
          messageCache.set(msgId, {
            text: textEl?.textContent || '[Media]',
            time: time || '',
            cached: Date.now()
          });
        }
      });
    };

    cacheMessages();
    this.antiRevokeObserver = new MutationObserver(mutations => {
      mutations.forEach(m => {
        if (m.type === 'childList') {
          m.removedNodes.forEach(node => {
            if (node.nodeType !== 1) return;
            const msgEl = node.dataset?.id ? node : node.querySelector?.('[data-id]');
            if (!msgEl) return;
            const msgId = msgEl.dataset.id;
            const cached = messageCache.get(msgId);
            if (cached && !deletedMessages.has(msgId)) {
              deletedMessages.set(msgId, { ...cached, deletedAt: Date.now() });
              log.warn(`Mensaje eliminado capturado: "${cached.text.slice(0, 50)}..."`);
              this.showDeletedMessageNotification(cached);
            }
          });
          cacheMessages();
        }
      });
    });

    this.antiRevokeObserver.observe(mainPanel, { childList: true, subtree: true });
    log.success('Anti-revoke activado');
  },

  showDeletedMessageNotification(msg) {
    if ($('#operator-deleted-toast')) return;
    const toast = document.createElement('div');
    toast.id = 'operator-deleted-toast';
    toast.className = 'operator-deleted-toast';
    toast.dataset.operatorElement = 'true';
    toast.innerHTML = `
      <div class="deleted-icon">🗑️</div>
      <div class="deleted-content">
        <div class="deleted-title">Mensaje eliminado detectado</div>
        <div class="deleted-text">"${msg.text.slice(0, 100)}${msg.text.length > 100 ? '...' : ''}"</div>
      </div>
      <button class="deleted-close">✕</button>
    `;
    toast.querySelector('.deleted-close').onclick = () => toast.remove();
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 8000);
  },

  showDeletedMessagesPanel() {
    if ($('#operator-deleted-panel')) {
      $('#operator-deleted-panel').remove();
      return;
    }
    const panel = document.createElement('div');
    panel.id = 'operator-deleted-panel';
    panel.className = 'operator-deleted-panel';
    panel.dataset.operatorElement = 'true';

    let content = '<div class="deleted-panel-header"><h3>🗑️ Mensajes Eliminados</h3><button class="panel-close">✕</button></div>';
    content += '<div class="deleted-panel-list">';

    if (deletedMessages.size === 0) {
      content += '<div class="deleted-empty">No hay mensajes eliminados capturados</div>';
    } else {
      deletedMessages.forEach((msg) => {
        const date = new Date(msg.deletedAt).toLocaleString('es-PE');
        content += `<div class="deleted-item"><div class="deleted-item-text">"${msg.text}"</div><div class="deleted-item-meta">${date}</div></div>`;
      });
    }
    content += '</div>';
    panel.innerHTML = content;
    panel.querySelector('.panel-close').onclick = () => panel.remove();
    document.body.appendChild(panel);
  },

  hideOnlineStatus() {
    const style = document.createElement('style');
    style.id = 'operator-hide-online';
    style.dataset.operatorElement = 'true';
    style.textContent = `
      span[title*="en línea" i], span[title*="online" i],
      span[title*="última vez" i], span[title*="last seen" i] {
        visibility: hidden !important;
        font-size: 0 !important;
      }
      span[title*="en línea" i]::after, span[title*="online" i]::after {
        content: "⚫ Oculto";
        visibility: visible !important;
        font-size: 12px !important;
        color: #667781 !important;
      }
    `;
    document.head.appendChild(style);
  },

  hideTypingStatus() {
    const style = document.createElement('style');
    style.id = 'operator-hide-typing';
    style.dataset.operatorElement = 'true';
    style.textContent = `
      span[title*="escribiendo" i], span[title*="typing" i],
      span[title*="grabando" i], span[title*="recording" i] {
        visibility: hidden !important;
        font-size: 0 !important;
      }
      span[title*="escribiendo" i]::after {
        content: "...";
        visibility: visible !important;
        font-size: 12px !important;
      }
    `;
    document.head.appendChild(style);
  },

  hideReadReceipts() {
    const style = document.createElement('style');
    style.id = 'operator-hide-receipts';
    style.dataset.operatorElement = 'true';
    style.textContent = `
      span[data-icon="msg-dblcheck-ack"], span[data-icon="msg-dblcheck"] {
        filter: grayscale(100%) !important;
        opacity: 0.5 !important;
      }
      span[data-icon="msg-dblcheck-ack"]::after {
        content: " (oculto)";
        font-size: 10px;
        color: #667781;
      }
    `;
    document.head.appendChild(style);
  },

  removePrivacyFeatures() {
    if (this.antiRevokeObserver) {
      this.antiRevokeObserver.disconnect();
      this.antiRevokeObserver = null;
    }
    const mainPanel = $('#main');
    if (mainPanel) delete mainPanel.dataset.antiRevokeActive;
    $('#operator-hide-online')?.remove();
    $('#operator-hide-typing')?.remove();
    $('#operator-hide-receipts')?.remove();
    $('#operator-deleted-panel')?.remove();
    $('#operator-deleted-toast')?.remove();
  },

  setupToggleButton() {
    if ($('#operator-mode-toggle')) return;
    const btn = document.createElement('button');
    btn.id = 'operator-mode-toggle';
    btn.className = 'operator-toggle-btn';
    btn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
    </svg>`;
    btn.onclick = () => this.toggle();
    btn.title = 'Toggle Operator Mode (Ctrl+Shift+O)';
    btn.style.background = 'linear-gradient(135deg, #6b7280, #4b5563)';
    document.body.appendChild(btn);
    this.updateToggleButton();
  },

  updateToggleButton() {
    const btn = $('#operator-mode-toggle');
    if (!btn) return;
    btn.classList.toggle('active', operatorModeActive);
    btn.style.background = operatorModeActive
      ? 'linear-gradient(135deg, #10b981, #059669)'
      : 'linear-gradient(135deg, #6b7280, #4b5563)';
  },

  setupMutationObserver() {
    let target = $(SELECTORS.chatList) || $(SELECTORS.sidePane) || document.body;

    this.observer = new MutationObserver(mutations => {
      if (!operatorModeActive || this.isApplying) return;

      const isOwnMutation = mutations.every(m => {
        const target = m.target;
        return target.dataset?.operatorHidden ||
               target.dataset?.operatorDimmed ||
               target.dataset?.operatorPriority ||
               target.dataset?.operatorElement ||
               target.id?.startsWith('operator-');
      });
      if (isOwnMutation) return;

      const relevant = mutations.some(m =>
        m.type === 'childList' ||
        (m.type === 'attributes' && ['class', 'aria-label', 'data-has-unread-badge'].includes(m.attributeName))
      );
      if (!relevant) return;

      clearTimeout(this.mutationDebounce);
      this.mutationDebounce = setTimeout(() => {
        if (this.isApplying) return;
        this.isApplying = true;
        requestAnimationFrame(() => {
          // Refresh chat info for assigned chats when in normal mode
          if (currentState === 'normal') {
            this.refreshChatInfoForAssignedChats();
          }
          this.applyNoiseReduction();
          this.applyVisualPrioritization();
          this.applyIntelligentFilters();
          this.isApplying = false;
        });
      }, 500);
    });

    this.observer.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'aria-label', 'data-testid']
    });

    log.success('MutationObserver configurado');
  },

  async loadConfig() {
    try {
      // Load main config from sync storage
      const syncResult = await chrome.storage.sync.get(['operatorConfig', 'chatStates', 'currentState', 'favoriteChats', 'stateOrder']);
      if (syncResult.operatorConfig) currentConfig = { ...DEFAULT_CONFIG, ...syncResult.operatorConfig };
      if (syncResult.chatStates) chatStates = syncResult.chatStates;
      if (syncResult.currentState) currentState = syncResult.currentState;
      if (syncResult.favoriteChats) favoriteChats = new Set(syncResult.favoriteChats);
      if (syncResult.stateOrder) stateOrder = { ...stateOrder, ...syncResult.stateOrder };

      // Load large data from local storage
      const localResult = await chrome.storage.local.get(['chatInfoCache']);
      if (localResult.chatInfoCache) chatInfoCache = localResult.chatInfoCache;

      log.info(`Config cargada. Estado: ${currentState}, Asignados: ${Object.keys(chatStates).length}, Favoritos: ${favoriteChats.size}, CacheInfo: ${Object.keys(chatInfoCache).length}`);
    } catch (e) {
      log.warn('Error cargando configuración', e.message);
    }
  },

  async saveChatStates() {
    try {
      await chrome.storage.sync.set({ chatStates, currentState });
      log.info(`Estados guardados. Actual: ${currentState}`);
    } catch (e) {
      log.warn('Error guardando estados', e.message);
    }
  },

  async saveStateOrder() {
    try {
      await chrome.storage.sync.set({ stateOrder });
      log.info('Orden de estados guardado');
    } catch (e) {
      log.warn('Error guardando orden', e.message);
    }
  },

  async saveFavorites() {
    try {
      await chrome.storage.sync.set({ favoriteChats: [...favoriteChats] });
      log.info(`Favoritos guardados: ${favoriteChats.size}`);
    } catch (e) {
      log.warn('Error guardando favoritos', e.message);
    }
  },

  async saveConfig() {
    try {
      await chrome.storage.sync.set({ operatorConfig: currentConfig });
      log.info('Configuración guardada');
    } catch (e) {
      log.warn('Error guardando configuración', e.message);
    }
  },

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((msg, _, respond) => {
      switch (msg.action) {
        case 'toggle':
          this.toggle();
          respond({ success: true, active: operatorModeActive });
          break;
        case 'updateConfig':
          currentConfig = { ...currentConfig, ...msg.config };
          this.saveConfig();
          if (operatorModeActive) { this.deactivate(); this.activate(); }
          respond({ success: true });
          break;
        case 'getStatus':
          respond({ active: operatorModeActive, config: currentConfig, stats: this.getStats() });
          break;
        default:
          respond({ error: 'Acción desconocida' });
      }
      return true;
    });
  }
};

let initRetryCount = 0;
const MAX_RETRIES = 15;
const RETRY_DELAY = 2000;

function attemptInit() {
  initRetryCount++;

  if (initRetryCount === 1) {
    log.group('Diagnóstico inicial');
    log.debug('DOM Status', {
      '#app': !!$('#app'),
      '#side': !!$('#side'),
      '#pane-side': !!$('#pane-side'),
      'chat-list': !!$('[aria-controls="chat-list"]'),
      'QR visible': !!$('[data-testid="qrcode"]'),
      'Login page': !!$('.landing-wrapper')
    });
    log.groupEnd();
  }

  const hasMainPanels = $('#side') || $('#pane-side');
  const isLoginScreen = $('.landing-wrapper') || $('[data-testid="qrcode"]');
  const hasChatIndicators = $('[aria-label="chat-list-filters"]') || $('[aria-controls="chat-list"]');
  const isReady = (hasMainPanels || hasChatIndicators) && !isLoginScreen;

  if (isReady) {
    log.success(`WhatsApp detectado (intento ${initRetryCount})`);
    OperatorMode.init();
  } else if (initRetryCount < MAX_RETRIES) {
    log.info(`Esperando WhatsApp... (${initRetryCount}/${MAX_RETRIES})`);
    setTimeout(attemptInit, RETRY_DELAY);
  } else {
    log.error('No se pudo detectar WhatsApp Web después de múltiples intentos');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(attemptInit, 500));
} else {
  setTimeout(attemptInit, 500);
}

window.addEventListener('beforeunload', () => {
  OperatorMode.observer?.disconnect();
  if (OperatorMode.statsInterval) clearInterval(OperatorMode.statsInterval);
});

log.success('Content script cargado');
