/**
 * Logica per il Generatore di Verifiche di Moltiplicazione
 */

const { jsPDF } = window.jspdf;

// Funzione per gestire il cambio valore del numero di versioni (usata dai bottoni + e -)
function changeVersions(delta) {
  const input = document.getElementById('numVersions');
  if (!input) return;
  let val = parseInt(input.value) || 1;
  val = Math.max(1, val + delta);
  input.value = Math.floor(val);
}

// Funzione di utilità per verificare se una moltiplicazione ha il cambio
function hasCarry(v1, v2) {
  const u1 = v1 % 10;
  // Il cambio avviene se le unità del primo moltiplicando per il secondo superano 9
  return (u1 * v2) >= 10;
}

// Verifica la validità di tutte le operazioni e aggiorna la UI
function validateAll() {
  let isValid = true;
  const btnPDF = document.getElementById('btnGeneratePDF');

  // Controlla Sezione Senza Cambio
  document.querySelectorAll('#container-no-carry .operation-card').forEach(card => {
    const v1 = parseInt(card.querySelector('.v1').value);
    const v2 = parseInt(card.querySelector('.v2').value);
    const errorMsg = card.querySelector('.error-msg');

    if (v1 && v2 && hasCarry(v1, v2)) {
      card.classList.add('border-red-500', 'bg-red-50');
      errorMsg.textContent = "⚠️ Richiede cambio!";
      errorMsg.classList.remove('hidden');
      isValid = false;
    } else {
      card.classList.remove('border-red-500', 'bg-red-50');
      errorMsg.classList.add('hidden');
    }
  });

  // Controlla Sezione Con Cambio
  document.querySelectorAll('#container-with-carry .operation-card').forEach(card => {
    const v1 = parseInt(card.querySelector('.v1').value);
    const v2 = parseInt(card.querySelector('.v2').value);
    const errorMsg = card.querySelector('.error-msg');

    if (v1 && v2 && !hasCarry(v1, v2)) {
      card.classList.add('border-red-500', 'bg-red-50');
      errorMsg.textContent = "⚠️ Senza cambio!";
      errorMsg.classList.remove('hidden');
      isValid = false;
    } else {
      card.classList.remove('border-red-500', 'bg-red-50');
      errorMsg.classList.add('hidden');
    }
  });

  // Gestione stato pulsante PDF
  if (btnPDF) {
    if (!isValid) {
      btnPDF.disabled = true;
      btnPDF.classList.add('opacity-50', 'cursor-not-allowed');
      btnPDF.classList.remove('hover:bg-blue-700');
    } else {
      btnPDF.disabled = false;
      btnPDF.classList.remove('opacity-50', 'cursor-not-allowed');
      btnPDF.classList.add('hover:bg-blue-700');
    }
  }

  return isValid;
}

// Crea l'elemento UI per l'inserimento di un'operazione
function createOpInput(type, val1 = '', val2 = '') {
  const div = document.createElement('div');
  const isNoCarry = type === 'no-carry';

  div.className = `operation-card p-4 rounded-xl border-2 flex flex-col gap-2 relative transition-all ${isNoCarry ? 'bg-blue-50/50 border-blue-200' : 'bg-orange-50/50 border-orange-200'
    }`;

  div.innerHTML = `
        <div class="flex items-center gap-2">
            <input type="number" class="w-full p-2 border rounded-lg text-center font-bold v1 outline-none focus:border-blue-500" value="${val1}" oninput="validateAll()">
            <span class="font-black text-gray-400">×</span>
            <input type="number" class="w-full p-2 border rounded-lg text-center font-bold v2 outline-none focus:border-blue-500" value="${val2}" oninput="validateAll()">
        </div>
        <p class="error-msg text-[10px] text-red-600 font-bold hidden text-center m-0"></p>
        <button onclick="this.parentElement.remove(); validateAll();" class="text-[10px] text-red-500 hover:text-red-700 text-center uppercase font-black tracking-widest transition mt-1">
            Elimina
        </button>
    `;
  return div;
}

function addRow(type) {
  const container = document.getElementById(`container-${type}`);
  const count = container.querySelectorAll('.operation-card').length;

  // Controllo limite massimo 10 operazioni per sezione
  if (count >= 10) {
    showToast("⚠️ Al massimo puoi avere 10 operazioni per sezione. Rimuovine una per aggiungerne un'altra.");
    return;
  }

  container.appendChild(createOpInput(type));
  validateAll();
}

// Generazione dati casuali bilanciata
function generateRandomData() {
  const cNo = document.getElementById('container-no-carry');
  const cWith = document.getElementById('container-with-carry');
  cNo.innerHTML = '';
  cWith.innerHTML = '';

  // 10 Operazioni senza cambio
  for (let i = 0; i < 10; i++) {
    let v1, v2;
    do {
      v1 = Math.floor(Math.random() * 40) + 11;
      v2 = Math.floor(Math.random() * 4) + 2;
    } while (hasCarry(v1, v2));
    cNo.appendChild(createOpInput('no-carry', v1, v2));
  }

  // 10 Operazioni con cambio
  for (let i = 0; i < 10; i++) {
    let v1, v2;
    do {
      v1 = Math.floor(Math.random() * 45) + 12;
      v2 = Math.floor(Math.random() * 7) + 3;
    } while (!hasCarry(v1, v2));
    cWith.appendChild(createOpInput('with-carry', v1, v2));
  }
  validateAll();
  showToast("✨ Operazioni generate correttamente!");
}

function showToast(msg) {
  const t = document.getElementById('toast');
  if (t) {
    t.textContent = msg;
    t.classList.add('toast-visible');
    setTimeout(() => t.classList.remove('toast-visible'), 3500);
  }
}

function shuffleArray(array) {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

async function exportToPDF() {
  // Blocco di sicurezza: se ci sono errori nel form, non procedere
  if (!validateAll()) {
    showToast("⚠️ Impossibile generare il PDF: correggi gli errori in rosso.");
    return;
  }

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const versions = parseInt(document.getElementById('numVersions').value) || 1;

  const opsNoCarryBase = Array.from(document.querySelectorAll('#container-no-carry .operation-card')).map(card => ({
    v1: card.querySelector('.v1').value,
    v2: card.querySelector('.v2').value
  })).filter(o => o.v1 && o.v2);

  const opsWithCarryBase = Array.from(document.querySelectorAll('#container-with-carry .operation-card')).map(card => ({
    v1: card.querySelector('.v1').value,
    v2: card.querySelector('.v2').value
  })).filter(o => o.v1 && o.v2);

  for (let v = 0; v < versions; v++) {
    if (v > 0) doc.addPage();
    const opsNoCarry = shuffleArray(opsNoCarryBase);
    const opsWithCarry = shuffleArray(opsWithCarryBase);

    // Intestazione
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0);
    const headerText = "Nome ______________________  Classe _________  Data ____________";
    const headerWidth = doc.getTextWidth(headerText);
    doc.text(headerText, (pageWidth - headerWidth) / 2, 12);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(0, 102, 204);
    const title = "MOLTIPLICAZIONI IN COLONNA";
    const titleWidth = doc.getTextWidth(title);
    doc.text(title, (pageWidth - titleWidth) / 2, 25);

    let currentY = 38;

    const drawGrid = (x, y, v1, v2, showCarryBox) => {
      doc.setTextColor(0);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text(`${v1} x ${v2} =`, x - 5, y - 8);

      doc.setDrawColor(200);
      doc.setFontSize(9);
      doc.setTextColor(0, 102, 204);
      doc.text("da", x + 2, y - 2);
      doc.text("u", x + 10, y - 2);

      doc.setDrawColor(0, 102, 204);
      doc.setLineWidth(0.3);
      doc.line(x + 7, y - 6, x + 7, y + 25);

      doc.setDrawColor(180);
      doc.setLineWidth(0.2);
      doc.line(x - 5, y + 8, x + 18, y + 8);
      doc.line(x - 5, y + 17, x + 18, y + 17);
      doc.line(x - 5, y + 26, x + 18, y + 26);

      doc.setDrawColor(200);
      doc.setLineDash([1, 1], 0);
      doc.line(x - 5, y + 36, x + 18, y + 36);
      doc.setLineDash([], 0);

      if (showCarryBox) {
        doc.setDrawColor(200);
        doc.rect(x + 1, y + 1, 5, 5);
      }

      doc.setTextColor(0);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.text(Math.floor(v1 / 10).toString(), x + 2, y + 14);
      doc.text((v1 % 10).toString(), x + 10, y + 14);
      doc.text(v2.toString(), x + 10, y + 23);

      doc.setFontSize(10);
      doc.text("x", x + 21, y + 14);
      doc.text("=", x + 21, y + 23);
    };

    if (opsNoCarry.length > 0) {
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(40);
      doc.text("1. Metti in colonna e calcola.", 20, currentY);
      currentY += 15;
      let xPos = 25;
      opsNoCarry.forEach((op, index) => {
        if (index > 0 && index % 5 === 0) { xPos = 25; currentY += 52; }
        drawGrid(xPos, currentY, op.v1, op.v2, false);
        xPos += 35;
      });
      currentY += 58;
    }

    if (opsWithCarry.length > 0) {
      if (currentY > 240) { doc.addPage(); currentY = 20; }
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(40);
      doc.text("2. Metti in colonna e calcola (attenzione ai cambi).", 20, currentY);
      currentY += 15;
      let xPos = 25;
      opsWithCarry.forEach((op, index) => {
        if (index > 0 && index % 5 === 0) { xPos = 25; currentY += 52; }
        drawGrid(xPos, currentY, op.v1, op.v2, true);
        xPos += 35;
      });
    }

    doc.setFontSize(7);
    doc.setTextColor(180);
    doc.text(`Versione: ${v + 1} - Generato automaticamente`, 20, 290);
  }

  doc.save("Verifica_Moltiplicazioni.pdf");
  showToast("✅ PDF Creato con successo!");
}

window.onload = () => {
  generateRandomData();

  // Gestione input versioni per tastiera
  const input = document.getElementById('numVersions');
  if (input) {
    input.addEventListener('change', (e) => {
      let val = parseInt(e.target.value) || 1;
      if (val < 1) val = 1;
      e.target.value = Math.floor(val);
    });
  }
};