// app.js - VERSIÓ COMPLETA AMB GESTIÓ AVANÇADA DE RECEPTES

let quantitatsActuals = {};

function inicialitzarApp() {
    crearLlistaIngredientsPerGrups();
    afegirEventListeners();
}

function crearLlistaIngredientsPerGrups() {
    const contenidor = document.getElementById('llista-ingredients');
    contenidor.innerHTML = '';

    // Recórrer tots els grups definits
    for (const grupId in grupsIngredients) {
        const grupNom = grupsIngredients[grupId];
        
        const grupSection = document.createElement('div');
        grupSection.className = 'grup-ingredients';
        
        const grupHeader = document.createElement('div');
        grupHeader.className = 'grup-header';
        grupHeader.innerHTML = `
            <h3 style="border-bottom-color: ${obtenirColorGrup(grupId)}">${grupNom}</h3>
            <span class="toggle-icon">▼</span>
        `;
        
        const ingredientsGrup = document.createElement('div');
        ingredientsGrup.className = 'grup-content';
        
        // Recórrer tots els ingredients i afegir els del grup actual
        for (const id in ingredientsDB) {
            if (ingredientsDB[id].grup === grupId) {
                const ingredient = ingredientsDB[id];
                const div = document.createElement('div');
                div.className = 'ingredient';
                
                let infoExtra = '';
                if (ingredient.equivalencia) {
                    infoExtra = `<span class="equivalencia">${ingredient.equivalencia}</span>`;
                }
                
                div.innerHTML = `
                    <input type="checkbox" id="chk-${id}" class="ingredient-checkbox">
                    <div class="ingredient-info">
                        <label for="chk-${id}">${ingredient.nom}</label>
                        ${infoExtra}
                    </div>
                    <input type="number" id="qty-${id}" class="quantitat-input" 
                           placeholder="${ingredient.unitat}" min="0" step="0.5" disabled>
                `;
                ingredientsGrup.appendChild(div);
            }
        }
        
        // Només afegir el grup si té ingredients
        if (ingredientsGrup.children.length > 0) {
            grupHeader.onclick = () => {
                const estaAmagat = ingredientsGrup.classList.toggle('hidden');
                grupHeader.querySelector('.toggle-icon').classList.toggle('rotated', !estaAmagat);
            };
            
            grupSection.appendChild(grupHeader);
            grupSection.appendChild(ingredientsGrup);
            contenidor.appendChild(grupSection);
        }
    }
}

function obtenirColorGrup(grupId) {
    const colors = {
        'base_aquosa': '#20c997',
        'base_lactia': '#6f42c1',
        'fruites': '#20a0c9',
        'edulcorants': '#fd7e14',
        'espessidors': '#e83e8c',
        'aromes': '#ffc107',
        'fruits_secs': '#6610f2',
		'alcohols': '#dc3545'      // ← NOU COLOR PER ALCOHOLS
    };
    return colors[grupId] || '#b4e0ff';
}

function validarQuantitat(valor) {
    if (valor === '' || valor === null || valor === undefined) return false;
    const num = parseFloat(valor);
    return !isNaN(num) && num >= 0 && num <= 10000;
}

function afegirEventListeners() {
    let timeoutCalcul = null;
    
    document.querySelectorAll('.ingredient-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const id = this.id.replace('chk-', '');
            const inputQty = document.getElementById(`qty-${id}`);
            inputQty.disabled = !this.checked;
            
            if (this.checked) {
                setTimeout(() => {
                    inputQty.focus();
                }, 10);
            } else {
                inputQty.value = '';
                calcularResultats();
            }
        });
    });

    document.querySelectorAll('.quantitat-input').forEach(input => {
        input.addEventListener('input', function() {
            clearTimeout(timeoutCalcul);
            
            if (validarQuantitat(this.value)) {
                timeoutCalcul = setTimeout(() => {
                    calcularResultats();
                }, 300);
            } else if (this.value === '') {
                timeoutCalcul = setTimeout(() => {
                    calcularResultats();
                }, 100);
            }
        });
        
        input.addEventListener('blur', function() {
            clearTimeout(timeoutCalcul);
            
            if (this.value === '' || !validarQuantitat(this.value)) {
                this.value = '';
                calcularResultats();
            } else {
                calcularResultats();
            }
        });
    });
}

function reiniciarResultats() {
    document.getElementById('quantitat-total').textContent = '0';
    document.getElementById('calories-totals').textContent = '0';
    document.getElementById('calories-100').textContent = '0';
    document.getElementById('calories-250').textContent = '0';
    document.getElementById('sucre-total').textContent = '0';
    document.getElementById('greix-total').textContent = '0';
    document.getElementById('proteines-total').textContent = '0';
    document.getElementById('preu-total').textContent = '0';
    document.getElementById('preu-100').textContent = '0';
    
    document.getElementById('percentatge-cremositat').textContent = '0%';
    document.getElementById('percentatge-estructura').textContent = '0%';
    document.getElementById('percentatge-anticongelant').textContent = '0%';
    document.getElementById('percentatge-dolcor').textContent = '0%';
    
    document.getElementById('barra-cremositat').style.width = '0%';
    document.getElementById('barra-estructura').style.width = '0%';
    document.getElementById('barra-anticongelant').style.width = '0%';
    document.getElementById('barra-dolcor').style.width = '0%';
    
    const avisosContainer = document.getElementById('avisos-container');
    if (avisosContainer) avisosContainer.innerHTML = '';
}

function calcularResultats() {
    quantitatsActuals = {};
    let hiHaQuantitats = false;
    const inputs = document.querySelectorAll('.quantitat-input:enabled');
    
    inputs.forEach(input => {
        try {
            const valor = input.value.trim();
            if (valor && validarQuantitat(valor)) {
                const id = input.id.replace('qty-', '');
                quantitatsActuals[id] = parseFloat(valor);
                hiHaQuantitats = true;
            }
        } catch (error) {
            console.warn('Error processant input', input.id, error);
        }
    });

    if (hiHaQuantitats) {
        const resultats = calcularNouSistema(quantitatsActuals);
        mostrarResultats(resultats);
    } else {
        reiniciarResultats();
    }
}
///////////////////////////////////////////////////////////////////////////////	
///////////////////////////////////////////////////////////////////////////////
function calcularPoderAnticongelant(quantitats) {
    let pacEdulcorants = 0;
    let pacAltres = 0;
    let pesTotal = 0;

    Object.keys(quantitats).forEach(id => {
        const ing = ingredientsDB[id];
        const qty = quantitats[id];
        
        if (ing.pac !== undefined) {
            if (ing.grup === 'edulcorants' || ing.grup === 'alcohols') {
                // Edulcorants i alcohols: utilitzem el seu PAC específic
                pacEdulcorants += (ing.pac * qty);
            } else {
                // Altres ingredients: PAC = % de sucre
                pacAltres += ((ing.sucre || 0) * qty);
            }
        }
        
        pesTotal += qty;
    });

    if (pesTotal === 0) return 0;
    
    const pacTotal = pacEdulcorants + pacAltres;
    const pacPer100g = (pacTotal / pesTotal);
	// 18 pq un PAC 18 és congelació a -18º la temperatura d'un congelador domèstic
    return Math.min((pacPer100g / 18) * 100, 100);  
}
///////////////////////////////////////////////////////////////////////////////
function calcularDolcor(quantitats) {
    let dolcorTotal = 0;
    let totalQuantitat = 0;

    Object.keys(quantitats).forEach(id => {
        const ing = ingredientsDB[id];
        const qty = quantitats[id];
        totalQuantitat += qty;
        
        if (ing.pod) {
            dolcorTotal += (ing.pod * qty) / 100;
        }
    });

    return totalQuantitat > 0 
        ? Math.min((dolcorTotal / totalQuantitat) * 100, 100)
        : 0;
}
///////////////////////////////////////////////////////////////////////////////
function calcularEstructura(quantitats) {
    let solidsTotals = 0;
    let pesTotalGrams = 0;
    let eficienciaTotal = 0;
    let totalEspessidors = 0;

    Object.keys(quantitats).forEach(id => {
        const ing = ingredientsDB[id];
        let qtyGrams = quantitats[id];
        
        if (ing.base_liquida && ing.unitat === "mL") {
            qtyGrams = qtyGrams;
        }
        
        if (!ing || !qtyGrams) return;
        
        const solidsIngredient = ing.sucre + ing.greix + ing.proteines;
        const contribucioSolids = (solidsIngredient * qtyGrams) / 100;
        solidsTotals += contribucioSolids;
        pesTotalGrams += qtyGrams;
        
        if (ing.grup === 'espessidors') {
            totalEspessidors += qtyGrams;
        }
    });

    if (pesTotalGrams === 0) return 0;

    const percentatgeSolids = (solidsTotals / pesTotalGrams) * 100;
    const litres = pesTotalGrams / 1000;
    
    Object.keys(quantitats).forEach(id => {
        const ing = ingredientsDB[id];
        let qtyGrams = quantitats[id];
        
        if (ing.base_liquida && ing.unitat === "mL") {
            qtyGrams = qtyGrams;
        }
        
        if (ing.grup === 'espessidors' && ing.dosi_minima !== undefined) {
            const dosiOptima = ing.dosi_minima + (ing.factor_corr / percentatgeSolids);
            const dosiReal = qtyGrams / litres;
            
            const eficiencia = Math.min((dosiReal / dosiOptima) * 100, 100);
            const pes = qtyGrams / Math.max(totalEspessidors, 1);
            
            eficienciaTotal += eficiencia * pes;
        }
    });

    // Cos natural: dues fonts separades.
    // 1) Sòlids dissolts (sucre+greix+proteïna): aporten una mica de cos, però poc.
    // 2) Fibra/polpa (sobretot fruita): és molt més potent estructurant
    //    (la pectina de la poma o el plàtan és, de fet, un espessidor natural).
    let fibraTotals = 0;
    Object.keys(quantitats).forEach(id => {
        const ing = ingredientsDB[id];
        const qty = quantitats[id];
        if (ing.fibra) {
            fibraTotals += (ing.fibra * qty) / 100;
        }
    });
    const fibraPerLitre = fibraTotals / litres;

    const REFERENCIA_SOLIDS_DISSOLTS = 20; // % sòlids dissolts pel màxim de la seva part
    const PES_MAXIM_SOLIDS_DISSOLTS = 15;
    const REFERENCIA_FIBRA = 9; // g/L de fibra pel màxim de la seva part (fruita amb polpa real, no suc colat)
    const PES_MAXIM_FIBRA = 35;

    const cosDissolts = Math.min((percentatgeSolids / REFERENCIA_SOLIDS_DISSOLTS) * PES_MAXIM_SOLIDS_DISSOLTS, PES_MAXIM_SOLIDS_DISSOLTS);
    const cosFibra = Math.min((fibraPerLitre / REFERENCIA_FIBRA) * PES_MAXIM_FIBRA, PES_MAXIM_FIBRA);
    const cosNatural = cosDissolts + cosFibra;

    return Math.min(eficienciaTotal + cosNatural, 100);
}
///////////////////////////////////////////////////////////////////////////////
/*function calcularCremositat(quantitats) {
    let cremositatTotal = 0;
    let volumTotal = 0;
    
    Object.keys(quantitats).forEach(id => {
        const ing = ingredientsDB[id];
        const qty = quantitats[id];
        volumTotal += qty;
        
        let factor = 0;
        
        if (ing.greix) {
            factor = ing.greix * 0.03;
        }
        
        if (ing.grup === 'base_lactia') {
            factor += 0.15 + (ing.greix || 0) * 0.02;
        }
        
        if (ing.grup === 'espessidors') {
            factor += 0.08;
        }
        
        if (ing.nom.includes('nata') || ing.nom.includes('crema')) {
            factor += 0.3;
        }
        
        cremositatTotal += factor * qty;
    });
    
    return volumTotal > 0 ? Math.min((cremositatTotal / volumTotal) * 100, 100) : 0;
}*/
function calcularCremositat(quantitats) {
    let greixTotal = 0;
    let solidsTotals = 0;
    let proteinesTotals = 0;
    let sucreTotal = 0;
    let pesTotal = 0;
    let equivalenciaXantana = 0;
    
    // 1. RECOLLIDA DE DADES -------------------------------------------------
    // Recorrem tots els ingredients per calcular les propietats acumulades
    Object.keys(quantitats).forEach(id => {
        const ing = ingredientsDB[id];
        const qty = quantitats[id];
        
        // Greix: principal factor de cremositat (45% del pes)
        greixTotal += ((ing.greix || 0) * qty) / 100;
        
        // Sòlids totals: sucre + proteïnes + greix (15% del pes)
        const solidsIngredient = (ing.sucre || 0) + (ing.proteines || 0) + (ing.greix || 0);
        solidsTotals += (solidsIngredient * qty) / 100;
        
        // Proteïnes: emulsió i aireació (25% del pes)
        proteinesTotals += ((ing.proteines || 0) * qty) / 100;
        
        // Sucre: textura i suavitat (10% del pes)
        sucreTotal += ((ing.sucre || 0) * qty) / 100;
        
        pesTotal += qty;
        
        // Espessidors: convertim tots a equivalent de xantana (5% del pes)
        if (ing.grup === 'espessidors' && ing.equivalent_xantana) {
            equivalenciaXantana += (qty * ing.equivalent_xantana);
        }
    });
    
    if (pesTotal === 0) return 0;
    
    // 2. CÀLCUL DE PERCENTATGES --------------------------------------------
    const percentatgeGreix = (greixTotal / pesTotal) * 100;
    const percentatgeSolids = (solidsTotals / pesTotal) * 100;
    const percentatgeProteines = (proteinesTotals / pesTotal) * 100;
    const percentatgeSucre = (sucreTotal / pesTotal) * 100;
    const litres = pesTotal / 1000;
    
    // 3. TRANSFORMACIÓ LOGARÍTMICA (efectes no lineals) ---------------------
    // Greix: 45% pes màxim - escala logarítmica (rendiments decreixents)
    const factorGreix = Math.log1p(percentatgeGreix) / Math.log1p(24) * 45;
    
    // Proteïnes: 25% pes màxim - sinèrgia amb greix
    const factorProteines = Math.log1p(percentatgeProteines) / Math.log1p(12) * 25;
    
    // Sòlids: 15% pes màxim - contribueix a l'estructura
    const factorSolids = Math.log1p(percentatgeSolids) / Math.log1p(45) * 15;
    
    // Sucre: 10% pes màxim - textura i suavitat
    const factorSucre = Math.log1p(percentatgeSucre) / Math.log1p(25) * 10;
    
    // 4. ESPESSIDORS (mínim impacte - 5% màxim) ----------------------------
    // Convertim a equivalent xantana per litre
    const xantanaPerLitre = litres > 0 ? (equivalenciaXantana / litres) : 0;
    const factorEspessidors = Math.min((xantanaPerLitre / 2.0) * 5, 5);
    
    // 5. SINÈRGIES (interaccions entre factors) ----------------------------
    // Greix + Proteïnes: efecte multiplicatiu en l'aireació
    const sinergiaGreixProteines = (factorGreix * factorProteines) / 100;
    
    // 6. CÀLCUL FINAL ------------------------------------------------------
    const cremositatTotal = 
        factorGreix +
        factorProteines +
        factorSolids +
        factorSucre +
        factorEspessidors +
        sinergiaGreixProteines;
    
    // Assegurar que està entre 0-100%
    return Math.min(Math.max(cremositatTotal, 0), 100);
}
///////////////////////////////////////////////////////////////////////////////
///////////////////////////////////////////////////////////////////////////////
function calcularNouSistema(quantitats) {
    let caloriesTotals = 0;
    let totalQuantitat = 0;
    let sucreTotal = 0;
    let greixTotal = 0;
    let proteinesTotal = 0;
    let preuTotal = 0;
    
    Object.keys(quantitats).forEach(id => {
        const ing = ingredientsDB[id];
        const qty = quantitats[id];
        
        totalQuantitat += qty;
        caloriesTotals += (ing.calories * qty) / 100;
        preuTotal += (ing.preu * qty);
        
        if (ing.sucre) sucreTotal += (ing.sucre * qty) / 100;
        if (ing.greix) greixTotal += (ing.greix * qty) / 100;
        if (ing.proteines) proteinesTotal += (ing.proteines * qty) / 100;
    });
    
    const caloriesPer100 = totalQuantitat > 0 ? (caloriesTotals / totalQuantitat) * 100 : 0;
    const caloriesPer250 = totalQuantitat > 0 ? (caloriesTotals / totalQuantitat) * 250 : 0;
    const preuPer100 = totalQuantitat > 0 ? (preuTotal / totalQuantitat) * 100 : 0;
    
    const percentatgeCremositat = calcularCremositat(quantitats);
    const percentatgeEstructura = calcularEstructura(quantitats);
    const anticongelant = calcularPoderAnticongelant(quantitats);
    const dolcor = calcularDolcor(quantitats);
    
    return {
        quantitatTotal: totalQuantitat,
        calories: {
            totals: caloriesTotals,
            per100: caloriesPer100,
            per250: caloriesPer250
        },
        nutrients: {
            sucre: sucreTotal,
            greix: greixTotal,
            proteines: proteinesTotal
        },
        preu: {
            total: preuTotal,
            per100: preuPer100
        },
        percentatges: {
            cremositat: Math.min(percentatgeCremositat, 100),
            estructura: Math.min(percentatgeEstructura, 100),
            anticongelant: anticongelant,
            dolcor: dolcor
        }
    };
}

function obtenirColorSegonsPercentatge(percentatge) {
    if (percentatge < 40) return '#dc3545';
    if (percentatge < 60) return '#ffc107';
    if (percentatge < 80) return '#28a745';
    return '#007bff';
}

function obtenirColorCremositat(percentatge) {
    if (percentatge <= 25) return '#8bc34a';
    if (percentatge <= 50) return '#aed581';
    if (percentatge <= 75) return '#f48fb1';
    return '#e91e63';
}

function mostrarResultats(resultats) {
    document.getElementById('quantitat-total').textContent = resultats.quantitatTotal.toFixed(0);
    document.getElementById('calories-totals').textContent = resultats.calories.totals.toFixed(0);
    document.getElementById('calories-100').textContent = resultats.calories.per100.toFixed(0);
    document.getElementById('calories-250').textContent = resultats.calories.per250.toFixed(0);
    document.getElementById('sucre-total').textContent = resultats.nutrients.sucre.toFixed(1);
    document.getElementById('greix-total').textContent = resultats.nutrients.greix.toFixed(1);
    document.getElementById('proteines-total').textContent = resultats.nutrients.proteines.toFixed(1);
    document.getElementById('preu-total').textContent = resultats.preu.total.toFixed(2);
    document.getElementById('preu-100').textContent = resultats.preu.per100.toFixed(2);

    const percentatges = resultats.percentatges;
    
    document.getElementById('percentatge-cremositat').textContent = `${percentatges.cremositat.toFixed(0)}%`;
    document.getElementById('percentatge-estructura').textContent = `${percentatges.estructura.toFixed(0)}%`;
    document.getElementById('percentatge-anticongelant').textContent = `${percentatges.anticongelant.toFixed(0)}%`;
    document.getElementById('percentatge-dolcor').textContent = `${percentatges.dolcor.toFixed(0)}%`;
    
    const barraCremositat = document.getElementById('barra-cremositat');
    const barraEstructura = document.getElementById('barra-estructura');
    const barraAnticongelant = document.getElementById('barra-anticongelant');
    const barraDolcor = document.getElementById('barra-dolcor');
    
    barraCremositat.style.width = `${percentatges.cremositat}%`;
    barraEstructura.style.width = `${percentatges.estructura}%`;
    barraAnticongelant.style.width = `${percentatges.anticongelant}%`;
    barraDolcor.style.width = `${percentatges.dolcor}%`;
    
    barraCremositat.style.background = obtenirColorCremositat(percentatges.cremositat);
    barraEstructura.style.background = obtenirColorSegonsPercentatge(percentatges.estructura);
    barraAnticongelant.style.background = obtenirColorSegonsPercentatge(percentatges.anticongelant);
    barraDolcor.style.background = obtenirColorSegonsPercentatge(percentatges.dolcor);
    
    const avisos = [];
    if (percentatges.anticongelant < 40) {
        avisos.push(`Anticongelant insuficient (${percentatges.anticongelant.toFixed(0)}% < 40% mínim)`);
    }
    if (percentatges.estructura < 40) {
        avisos.push(`Estructura insuficient (${percentatges.estructura.toFixed(0)}% < 40% mínim)`);
    }
    
    const avisosContainer = document.getElementById('avisos-container') || crearContenidorAvisos();
    avisosContainer.innerHTML = avisos.length > 0 
        ? avisos.map(aviso => `<div class="aviso">⚠️ ${aviso}</div>`).join('')
        : '<div class="aviso ok">✅ Tot correcte (≥40%)</div>';
}

function crearContenidorAvisos() {
    const resultsSection = document.querySelector('.results-section');
    const avisosDiv = document.createElement('div');
    avisosDiv.id = 'avisos-container';
    avisosDiv.style.cssText = `
        margin-top: 18px;
        padding: 12px;
        background: #fff3cd;
        border: 1px solid #ffeaa7;
        border-radius: 6px;
    `;
    resultsSection.appendChild(avisosDiv);
    return avisosDiv;
}

// ============================================================
// FUNCIONS DE GESTIÓ DE RECEPTES (NOVES I MILLORADES)
// ============================================================

function obtenirReceptesGuardades() {
    const receptes = localStorage.getItem('gelatReceptes');
    return receptes ? JSON.parse(receptes) : {};
}

function guardarReceptes(receptes) {
    localStorage.setItem('gelatReceptes', JSON.stringify(receptes));
}

function mostrarModalGuardarRecepta() {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 25px;
        border-radius: 12px;
        box-shadow: 0 8px 25px rgba(0,0,0,0.3);
        z-index: 1000;
        width: 90%;
        max-width: 400px;
    `;
    
    modal.innerHTML = `
        <h3 style="color: #ff6b9d; margin-bottom: 15px; text-align: center;">Guardar Recepta</h3>
        <input type="text" id="nom-recepta" placeholder="Nom de la recepta" 
               style="width: 100%; padding: 10px; margin-bottom: 15px; border: 1px solid #ddd; border-radius: 6px;">
        <div style="display: flex; gap: 10px; justify-content: center;">
            <button onclick="guardarReceptaAmbNom()" style="
                background: #28a745;
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 6px;
                cursor: pointer;
                font-weight: 600;
            ">Guardar</button>
            <button onclick="tancarModal()" style="
                background: #6c757d;
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 6px;
                cursor: pointer;
            ">Cancel·lar</button>
        </div>
    `;
    
    const fons = document.createElement('div');
    fons.id = 'modal-fons';
    fons.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        z-index: 999;
    `;
    fons.onclick = tancarModal;
    
    document.body.appendChild(fons);
    document.body.appendChild(modal);
    document.getElementById('nom-recepta').focus();
}

function guardarReceptaAmbNom() {
    const nomRecepta = document.getElementById('nom-recepta').value.trim();
    
    if (!nomRecepta) {
        alert('Si us plau, introdueix un nom per a la recepta');
        return;
    }
    
    const receptes = obtenirReceptesGuardades();
    
    receptes[nomRecepta] = {
        quantitats: quantitatsActuals,
        data: new Date().toISOString(),
        resultats: calcularNouSistema(quantitatsActuals)
    };
    
    guardarReceptes(receptes);
    tancarModal();
    alert(`Recepta "${nomRecepta}" guardada correctament!`);
}

function mostrarModalCarregarRecepta() {
    const receptes = obtenirReceptesGuardades();
    const nomsReceptes = Object.keys(receptes);
    
    if (nomsReceptes.length === 0) {
        alert('No hi ha cap recepta guardada');
        return;
    }
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 25px;
        border-radius: 12px;
        box-shadow: 0 8px 25px rgba(0,0,0,0.3);
        z-index: 1000;
        width: 90%;
        max-width: 500px;
        max-height: 80vh;
        overflow-y: auto;
    `;
    
    let llistaHTML = nomsReceptes.map(nom => {
        const data = new Date(receptes[nom].data).toLocaleDateString('ca-ES');
        return `
            <div style="padding: 10px; border-bottom: 1px solid #eee; cursor: pointer;" 
                 onclick="carregarReceptaSeleccionada('${nom}')">
                <strong>${nom}</strong>
                <div style="font-size: 0.8em; color: #666;">Guardada: ${data}</div>
            </div>
        `;
    }).join('');
    
    modal.innerHTML = `
        <h3 style="color: #ff6b9d; margin-bottom: 15px; text-align: center;">Carregar Recepta</h3>
        <div style="margin-bottom: 15px;">
            ${llistaHTML}
        </div>
        <div style="display: flex; gap: 10px; justify-content: center;">
            <button onclick="tancarModal()" style="
                background: #6c757d;
                color: white;
                border: none;
                padding: 10px 20px;
                border-radius: 6px;
                cursor: pointer;
            ">Tancar</button>
        </div>
    `;
    
    const fons = document.createElement('div');
    fons.id = 'modal-fons';
    fons.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        z-index: 999;
    `;
    fons.onclick = tancarModal;
    
    document.body.appendChild(fons);
    document.body.appendChild(modal);
}

function carregarReceptaSeleccionada(nomRecepta) {
    const receptes = obtenirReceptesGuardades();
    const recepta = receptes[nomRecepta];
    
    if (!recepta) {
        alert('Recepta no trobada');
        return;
    }
    
    netejarTot();
    
    quantitatsActuals = recepta.quantitats;
    
    Object.keys(quantitatsActuals).forEach(id => {
        const checkbox = document.getElementById(`chk-${id}`);
        const input = document.getElementById(`qty-${id}`);
        
        if (checkbox && input) {
            checkbox.checked = true;
            input.disabled = false;
            input.value = quantitatsActuals[id];
        }
    });
    
    calcularResultats();
    tancarModal();
    alert(`Recepta "${nomRecepta}" carregada correctament!`);
}

function exportarRecepta() {
    const nomRecepta = prompt('Nom per a la recepta exportada:');
    if (!nomRecepta) return;
    
    const recepta = {
        nom: nomRecepta,
        versio: '2.4',
        data: new Date().toISOString(),
        quantitats: quantitatsActuals,
        ingredients: {}
    };
    
    Object.keys(quantitatsActuals).forEach(id => {
        recepta.ingredients[id] = {
            quantitat: quantitatsActuals[id],
            unitat: ingredientsDB[id].unitat
        };
    });
    
    const json = JSON.stringify(recepta, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `recepta_gelat_${nomRecepta.toLowerCase().replace(/\s+/g, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importarRecepta() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = function(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const recepta = JSON.parse(e.target.result);
                
                if (!recepta.quantitats && !recepta.ingredients) {
                    throw new Error('Format de fitxer invàlid');
                }
                
                const quantitats = recepta.quantitats || {};
                if (recepta.ingredients) {
                    Object.keys(recepta.ingredients).forEach(id => {
                        quantitats[id] = recepta.ingredients[id].quantitat;
                    });
                }
                
                netejarTot();
                quantitatsActuals = quantitats;
                
                Object.keys(quantitatsActuals).forEach(id => {
                    const checkbox = document.getElementById(`chk-${id}`);
                    const input = document.getElementById(`qty-${id}`);
                    
                    if (checkbox && input && ingredientsDB[id]) {
                        checkbox.checked = true;
                        input.disabled = false;
                        input.value = quantitatsActuals[id];
                    }
                });
                
                calcularResultats();
                alert(`Recepta "${recepta.nom || 'importada'}" carregada correctament!`);
                
            } catch (error) {
                alert('Error en importar la recepta: ' + error.message);
            }
        };
        reader.readAsText(file);
    };
    
    input.click();
}

function generarLlistaCompra() {
    let llista = "LLISTA DE LA COMPRA PER AL GELAT\r\n";
    llista += "=================================\r\n\r\n";
    
    Object.keys(quantitatsActuals).forEach(id => {
        if (quantitatsActuals[id] > 0) {
            const ingredient = ingredientsDB[id];
            const cost = (ingredient.preu * quantitatsActuals[id]).toFixed(2);
            llista += `- ${ingredient.nom}: ${quantitatsActuals[id]} ${ingredient.unitat} (${cost}€)\r\n`;
        }
    });
    
    const resultats = calcularNouSistema(quantitatsActuals);
    
    llista += "\r\n=================================\r\n";
    llista += `TOTAL: ${resultats.quantitatTotal.toFixed(0)} grams/mL\r\n`;
    llista += `CALORIES: ${resultats.calories.per100.toFixed(0)} kcal/100g\r\n`;
    llista += `SUCRE: ${resultats.nutrients.sucre.toFixed(1)}g | GREIX: ${resultats.nutrients.greix.toFixed(1)}g\r\n`;
    llista += `COST TOTAL: ${resultats.preu.total.toFixed(2)}€ (${resultats.preu.per100.toFixed(2)}€/100g)\r\n`;
    
    return llista;
}

function copiarLlistaCompra() {
    const llista = generarLlistaCompra();
    const elementTemporal = document.createElement('textarea');
    elementTemporal.value = llista;
    document.body.appendChild(elementTemporal);
    elementTemporal.select();
    document.execCommand('copy');
    document.body.removeChild(elementTemporal);
    alert('Llista de la compra copiada al porta-retalls!');
}

function mostrarLlistaCompra() {
    const llista = generarLlistaCompra();
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 20px;
        border-radius: 10px;
        box-shadow: 0 5px 25px rgba(0,0,0,0.3);
        z-index: 1000;
        max-width: 90%;
        max-height: 80vh;
        overflow-y: auto;
        font-family: monospace;
        white-space: pre-wrap;
        line-height: 1.4;
        font-size: 14px;
    `;
    
    modal.innerHTML = `
        <div style="text-align: center; margin-bottom: 15px;">
            <h3 style="color: #ff6b9d; margin: 0 0 10px 0;">Llista de la Compra</h3>
            <div style="display: flex; gap: 10px; justify-content: center;">
                <button onclick="copiarLlistaCompra()" style="
                    background: #ff6b9d;
                    color: white;
                    border: none;
                    padding: 8px 15px;
                    border-radius: 5px;
                    cursor: pointer;
                    font-size: 0.9rem;
                ">Copiar</button>
                <button onclick="tancarModal()" style="
                    background: #6c757d;
                    color: white;
                    border: none;
                    padding: 8px 15px;
                    border-radius: 5px;
                    cursor: pointer;
                    font-size: 0.9rem;
                ">Tancar</button>
            </div>
        </div>
        <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; border: 1px solid #ddd; white-space: pre-line;">
            ${llista.replace(/\r\n/g, '<br>')}
        </div>
    `;
    
    const fons = document.createElement('div');
    fons.id = 'modal-fons';
    fons.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.5);
        z-index: 999;
    `;
    fons.onclick = tancarModal;
    
    document.body.appendChild(fons);
    document.body.appendChild(modal);
}

function tancarModal() {
    const fons = document.getElementById('modal-fons');
    const modals = document.querySelectorAll('div[style*="position: fixed; top: 50%; left: 50%"]');
    
    if (fons) fons.remove();
    modals.forEach(modal => modal.remove());
}

function netejarTot() {
    document.querySelectorAll('.ingredient-checkbox').forEach(checkbox => {
        checkbox.checked = false;
    });
    
    document.querySelectorAll('.quantitat-input').forEach(input => {
        input.value = '';
        input.disabled = true;
    });
    
    quantitatsActuals = {};
    reiniciarResultats();
}

function confirmarReset() {
    netejarTot();
    tancarModal();
}

document.addEventListener('DOMContentLoaded', inicialitzarApp);