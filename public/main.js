import init, * as wasm from "./fingerprints/rust_pkg/wasm_app.js";
import BenchmarkModule from '/fingerprints/cpp_bm_fp/benchmarks.js';

import { collectFingerprintData } from "./fingerprintjs_collector.js";

// Referências aos botões
const btns = [
  document.getElementById("lab1"),
  document.getElementById("lab2"),
  document.getElementById("lab3"),
  document.getElementById("lab4")
];

// Elemento para feedback
let feedbackDiv = document.createElement('div');
feedbackDiv.id = 'feedback-msg';
feedbackDiv.style.position = 'fixed';
feedbackDiv.style.top = '20px';
feedbackDiv.style.right = '20px';
feedbackDiv.style.padding = '12px 24px';
feedbackDiv.style.background = '#222';
feedbackDiv.style.color = '#fff';
feedbackDiv.style.borderRadius = '8px';
feedbackDiv.style.zIndex = '9999';
feedbackDiv.style.display = 'none';
feedbackDiv.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';

// Botão de fechar
let closeBtn = document.createElement('button');
closeBtn.textContent = '×';
closeBtn.style.marginLeft = '16px';
closeBtn.style.background = 'transparent';
closeBtn.style.color = '#fff';
closeBtn.style.border = 'none';
closeBtn.style.fontSize = '20px';
closeBtn.style.cursor = 'pointer';
closeBtn.style.float = 'right';
closeBtn.addEventListener('click', () => {
  feedbackDiv.style.display = 'none';
});
feedbackDiv.appendChild(closeBtn);
document.body.appendChild(feedbackDiv);

btns.forEach(btn => {
  btn.addEventListener("click", () => collect(btn.id));
});

await init();

async function collect(labName) {
console.log("Botão clicado");
  // Desabilita todos os botões
  btns.forEach(btn => btn.disabled = true);

  var fingerprint_data = await collectFingerprintData()
  fingerprint_data = JSON.parse(fingerprint_data)

  var jsonAttributes = {}

  if (fingerprint_data.components != undefined){

        if (fingerprint_data.components.deviceMemory && fingerprint_data.components.deviceMemory.value !== undefined){
          jsonAttributes.deviceMemory = fingerprint_data.components.deviceMemory.value;
        }

        if (fingerprint_data.components.hardwareConcurrency && fingerprint_data.components.hardwareConcurrency.value !== undefined){
          jsonAttributes.hardwareConcurrency = fingerprint_data.components.hardwareConcurrency.value;
        }

        if (fingerprint_data.components.platform && fingerprint_data.components.platform.value !== undefined){
          jsonAttributes.platform = fingerprint_data.components.platform.value;
        }

        if (fingerprint_data.components.vendor && fingerprint_data.components.vendor.value !== undefined){
          jsonAttributes.vendor = fingerprint_data.components.vendor.value;
        }

        if (fingerprint_data.components.vendorFlavors && fingerprint_data.components.vendorFlavors.value !== undefined){
          jsonAttributes.vendorFlavors = fingerprint_data.components.vendorFlavors.value;
        }

        if (fingerprint_data.components.videoCard && fingerprint_data.components.videoCard.value !== undefined){
          if (fingerprint_data.components.videoCard.value.vendor != undefined){
            jsonAttributes.videoCardVendor = fingerprint_data.components.videoCard.value.vendor
          }
          if (fingerprint_data.components.videoCard.value.renderer != undefined){
            jsonAttributes.videoCardRenderer = fingerprint_data.components.videoCard.value.renderer
          }
        }

        if (fingerprint_data.components.architecture && fingerprint_data.components.architecture.value !== undefined){
          jsonAttributes.architecture = fingerprint_data.components.architecture.value;
        }

      }
  
  try {
    const fingerprintRs = await wasm.get_fingerprint();
    var fixed = removeStructNames(fixQuaseJson(removeSome(fingerprintRs.slice(11))));
    const fingerprint = JSON.parse(fixed);
    const Module = await BenchmarkModule();
    const jsonString = Module.run_benchmarks();
    const benchmark = JSON.parse(jsonString);

    

    let rsResp = await fetch('/fingerprint-rs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lab: labName, meta: jsonAttributes, attributes: fingerprint })
    });
    
    let cppResp = await fetch('/fingerprint-cpp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lab: labName, meta: jsonAttributes, attributes:  benchmark})
    });

    if (rsResp.ok && cppResp.ok) {
      showFeedback('✅ Dados enviados com sucesso!', true);
      // Oculta os botões após sucesso
      btns.forEach(btn => btn.style.display = 'none');
    } else {
      showFeedback('❌ Falha ao enviar dados!', false);
      // Reabilita os botões em caso de erro
      btns.forEach(btn => btn.disabled = false);
    }
    console.log('✅ Dados enviados para servidor com sucesso.');
  } catch (error) {
  showFeedback('❌ Erro ao coletar ou enviar fingerprint!', false);
  // Reabilita os botões em caso de erro
  btns.forEach(btn => btn.disabled = false);
  console.error('❌ Erro ao coletar ou enviar fingerprint:', error);
  }
function showFeedback(msg, success) {
  // Remove texto antigo, exceto botão
  feedbackDiv.childNodes.forEach(node => {
    if (node !== closeBtn) feedbackDiv.removeChild(node);
  });
  let msgSpan = document.createElement('span');
  msgSpan.textContent = msg;
  feedbackDiv.insertBefore(msgSpan, closeBtn);
  feedbackDiv.style.background = success ? '#222' : '#b71c1c';
  feedbackDiv.style.display = 'block';
}
}

function fixQuaseJson(quaseJson) {
  let step1 = quaseJson.replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":');

  let step2 = step1.replace(/:\s*([a-zA-Z_][a-zA-Z0-9_\-]*)\s*(,|})/g, ': "$1"$2');

  return step2;
}

function removeSome(texto) {
  // Remove espaços desnecessários no começo e fim
  texto = texto.trim();

  // Verifica se o texto começa com Some( e termina com )
  if (texto.startsWith('Some(') && texto.endsWith(')')) {
    // Pega o conteúdo interno
    const interno = texto.slice(5, -1);
    // Chama a função recursivamente no conteúdo interno
    return removeSome(interno);
  }

  // Se não começa com Some(, mas ainda tem Some( dentro, vamos tratar partes internas
  let resultado = '';
  let i = 0;
  while (i < texto.length) {
    if (texto.slice(i, i + 5) === 'Some(') {
      i += 5;
      let open = 1;
      let start = i;
      while (i < texto.length && open > 0) {
        if (texto[i] === '(') open++;
        else if (texto[i] === ')') open--;
        i++;
      }
      const conteudoSome = texto.slice(start, i - 1);
      resultado += removeSome(conteudoSome);
    } else {
      resultado += texto[i];
      i++;
    }
  }

  return resultado;
}

function removeStructNames(texto) {
  return texto.replace(/([a-zA-Z0-9_]+)\s*\{/g, '{');
}
