// 🔍 DEBUGGING AUTOMÁTICO - Pega esto en la consola (F12)

console.clear();
console.log('🔍 DEBUGGING WhatsApp Operator Mode...\n');

const results = {};

// TEST 1: ¿#main existe?
const main = document.querySelector('#main');
results.mainExists = !!main;
console.log(`1. ¿#main existe? ${results.mainExists ? '✅ SÍ' : '❌ NO'}`);

if (!main) {
  console.error('❌ CRÍTICO: #main no existe. WhatsApp no está cargado correctamente.');
} else {
  // TEST 2: Propiedades CSS de #main
  const mainStyle = window.getComputedStyle(main);
  results.mainCSS = {
    display: mainStyle.display,
    visibility: mainStyle.visibility,
    zIndex: mainStyle.zIndex,
    position: mainStyle.position,
    left: mainStyle.left,
    top: mainStyle.top,
    width: mainStyle.width,
    height: mainStyle.height
  };
  console.log('2. CSS de #main:', results.mainCSS);
  
  // TEST 3: Rectángulo de #main (posición visual)
  const mainRect = main.getBoundingClientRect();
  results.mainRect = {
    visible: mainRect.width > 0 && mainRect.height > 0,
    width: Math.round(mainRect.width),
    height: Math.round(mainRect.height),
    top: Math.round(mainRect.top),
    left: Math.round(mainRect.left),
    right: Math.round(mainRect.right)
  };
  console.log(`3. Rectángulo #main: ${results.mainRect.visible ? '✅ VISIBLE' : '❌ NO VISIBLE'}`, results.mainRect);
  
  // TEST 4: ¿Tiene contenido?
  const contentLength = main.innerHTML.length;
  results.hasContent = contentLength > 100;
  console.log(`4. ¿Tiene contenido? ${results.hasContent ? '✅ SÍ' : '❌ NO'} (${contentLength} caracteres)`);
  
  if (results.hasContent) {
    console.log('   Preview:', main.innerHTML.substring(0, 200) + '...');
  }
}

// TEST 5: Panel personalizado
const panel = document.querySelector('.operator-custom-panel');
results.panelExists = !!panel;
console.log(`5. ¿Panel personalizado existe? ${results.panelExists ? '✅ SÍ' : '❌ NO'}`);

if (panel) {
  const panelRect = panel.getBoundingClientRect();
  results.panelRect = {
    visible: panelRect.width > 0 && panelRect.height > 0,
    width: Math.round(panelRect.width),
    height: Math.round(panelRect.height),
    left: Math.round(panelRect.left)
  };
  console.log(`   Posición: ${results.panelRect.visible ? '✅ VISIBLE' : '❌ NO VISIBLE'}`, results.panelRect);
}

// TEST 6: ¿operator-mode-active está activada?
const operatorModeActive = document.body.classList.contains('operator-mode-active');
results.operatorModeActive = operatorModeActive;
console.log(`6. ¿operator-mode-active? ${operatorModeActive ? '✅ SÍ' : '❌ NO'}`);

// TEST 7: #side oculto?
const side = document.querySelector('#side');
results.sideExists = !!side;
if (side) {
  const sideDisplay = window.getComputedStyle(side).display;
  results.sideHidden = sideDisplay === 'none';
  console.log(`7. ¿#side oculto? ${results.sideHidden ? '✅ OCULTO (BIEN)' : '❌ VISIBLE (MAL)'}`);
}

// RESUMEN
console.log('\n📊 RESUMEN:');
console.table(results);

// DIAGNÓSTICO AUTOMÁTICO
console.log('\n🔧 DIAGNÓSTICO:');

if (!results.mainExists) {
  console.error('❌ PROBLEMA: #main no existe. Recarga la página.');
} else if (!results.mainRect.visible) {
  console.error('❌ PROBLEMA: #main existe pero NO es visible.');
  console.log('   - Posición left:', results.mainRect.left);
  console.log('   - Ancho:', results.mainRect.width);
  console.log('   - Alto:', results.mainRect.height);
  console.log('   → Intenta ejecutar: document.body.classList.add("operator-mode-active")');
} else if (!results.hasContent) {
  console.warn('⚠️ AVISO: #main es visible pero está vacío.');
  console.log('   → Haz click en un chat y espera 1 segundo');
  console.log('   → Luego ejecuta este script de nuevo');
} else {
  console.log('✅ TODO PARECE CORRECTO');
  console.log('   - Panel: visible');
  console.log('   - #main: visible con contenido');
  console.log('   - El chat debería aparecer a la derecha');
}
