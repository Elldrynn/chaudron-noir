// =======================
// OBJETS OFFICIELS
// =======================

const ITEMS = {
    "Épée": {cat:"arme", hab:1},
    "Lance": {cat:"arme", hab:1, adr:1},
    "Morgenstern": {cat:"arme", hab:1, end:1, degat:1},

    "Cotte de maille": {cat:"equip", hab:3, adr:4, end:2, armure:2},
    "Marmite": {cat:"equip", end:2, armure:1},
    "Pamphlet touristique": {cat:"equip", cha:3},
    "Kit de soin": {cat:"equip", cha:1, healDouble:true},

    "Fourche": {cat:"outil", hab:1, end:4},
    "Dague": {cat:"outil", hab:1, crit:4},
    "Kit d'escalade": {cat:"outil", adr:1},
    "Sac de grains": {cat:"outil", end:2, cha:2}
};

const BASE = {hab:2,end:2,adr:2,cha:2,degat:0,armure:0,crit:0};

// TABLE DES SITUATIONS
const SITUATION_TABLE = {
    "-7": {1:[0,2], 2:[1,7], 3:[1,8], 4:[4,3], 5:[4,3], 6:[7,0]},
    "-6": {1:[0,2], 2:[1,7], 3:[1,8], 4:[4,3], 5:[4,3], 6:[8,1]},
    "-5": {1:[1,7], 2:[1,6], 3:[2,5], 4:[2,5], 5:[3,4], 6:[6,1]},
    "-4": {1:[1,6], 2:[1,6], 3:[2,5], 4:[2,5], 5:[3,4], 6:[5,2]},
    "-3": {1:[1,7], 2:[2,6], 3:[2,5], 4:[2,4], 5:[3,3], 6:[5,2]},
    "-2": {1:[1,8], 2:[2,6], 3:[2,5], 4:[2,4], 5:[3,3], 6:[5,2]},
    "-1": {1:[1,8], 2:[2,5], 3:[2,5], 4:[3,4], 5:[3,3], 6:[6,2]},
    "0": {1:[1,8], 2:[2,6], 3:[2,5], 4:[2,4], 5:[3,3], 6:[9,1]},
    "1": {1:[3,6], 2:[3,5], 3:[3,4], 4:[3,3], 5:[3,4], 6:[12,0]},
    "2": {1:[3,5], 2:[3,5], 3:[4,3], 4:[3,3], 5:[3,4], 6:[9,0]},
    "3": {1:[3,4], 2:[3,3], 3:[4,3], 4:[4,2], 5:[3,3], 6:[8,1]},
    "4": {1:[3,4], 2:[3,3], 3:[5,2], 4:[4,2], 5:[4,3], 6:[6,2]},
    "5": {1:[2,5], 2:[3,4], 3:[5,2], 4:[5,2], 5:[5,2], 6:[6,2]},
    "6": {1:[2,4], 2:[3,4], 3:[3,4], 4:[5,2], 5:[4,3], 6:[5,2]},
    "7+": {1:[3,4], 2:[2,5], 3:[2,6], 4:[1,8], 5:[0,9], 6:[1,7]}
};

// =======================
// VARIABLES GLOBALES
// =======================

let currentBilly = {};
let currentCharacter = "";
let loot = [];
let startingItems = [];
let itemsConfirmed = false;

// Bonus de stats
let statBonuses = {
    hab: 0,
    end: 0,
    adr: 0,
    cha: 0,
    degat: 0,
    armure: 0,
    crit: 0,
    pvMax: 0,
    chanceMax: 0
};

// Resources actuelles
let currentPV = 0;
let currentChance = 0;

// Variables de combat
let combatActive = false;
let combatRound = 1;
let billyPV = 0;
let enemyPV = 0;
let enemyMaxPV = 0;
let enemyHAB = 0;
let enemyARM = 0;
let enemyName = "";
let situation = 0;
let dodgeAttempts = 0;
let rerollUsed = false;

// =======================
// INITIALISATION
// =======================

function init(){
    const selects = ["obj1","obj2","obj3"];

    selects.forEach(id=>{
        let select = document.getElementById(id);
        Object.keys(ITEMS).forEach(item=>{
            let option = document.createElement("option");
            option.value=item;
            option.textContent=item;
            select.appendChild(option);
        });
        select.addEventListener("change", updateCharacter);
    });

    createTrack("gloire",12,"active");
    createTrack("richesse",12,"active");

    updateCharacter();
    autoLoadGame();
}

init();

// =======================
// CONFIRMATION DES OBJETS DE DÉPART
// =======================

function confirmStartingItems(){
    startingItems = [
        document.getElementById("obj1").value,
        document.getElementById("obj2").value,
        document.getElementById("obj3").value
    ];
    
    // Ajouter les objets à l'inventaire
    startingItems.forEach(item => {
        if(item && !loot.includes(item)){
            loot.push(item);
        }
    });
    
    renderLoot();
    itemsConfirmed = true;
    
    // Cacher la section de choix des objets
    document.getElementById("startingItemsBox").style.display = "none";
    
    alert("✅ Objets de départ confirmés et ajoutés à l'inventaire !\nVotre aventure commence...");
}

// =======================
// MODIFICATION DES STATS
// =======================

function modifyStat(stat, amount){
    statBonuses[stat] += amount;
    
    // Mettre à jour l'affichage du bonus
    const bonusElement = document.getElementById(`bonus${stat.toUpperCase()}`);
    if(bonusElement){
        bonusElement.textContent = statBonuses[stat] >= 0 ? `+${statBonuses[stat]}` : statBonuses[stat];
    }
    
    // Recalculer le personnage
    updateCharacter();
}

// =======================
// CREATION TRACK
// =======================

function createTrack(id,max,className){
    let container = document.getElementById(id);
    container.innerHTML="";
    for(let i=0;i<max;i++){
        let div = document.createElement("div");
        div.classList.add("point");
        div.addEventListener("click",()=>{
            div.classList.toggle(className);
        });
        container.appendChild(div);
    }
}

// =======================
// CALCUL PERSONNAGE
// =======================

function updateCharacter(){
    let billy = JSON.parse(JSON.stringify(BASE));

    let selected = [
        document.getElementById("obj1").value,
        document.getElementById("obj2").value,
        document.getElementById("obj3").value
    ];

    let catCount = {arme:0,equip:0,outil:0};

    selected.forEach(item=>{
        let obj = ITEMS[item];
        catCount[obj.cat]++;
        for(let stat in obj){
            if(stat!=="cat" && stat!=="healDouble"){
                billy[stat]+=obj[stat];
            }
        }
    });

    let character="Débrouillard";

    if(catCount.arme>=2){
        character="Guerrier";
        billy.hab+=2;
        billy.cha-=1;
        billy.degat+=1;
    }
    else if(catCount.equip>=2){
        character="Prudent";
        billy.cha+=2;
        billy.hab-=1;
    }
    else if(catCount.outil>=2){
        character="Paysan";
        billy.end+=2;
        billy.adr-=1;
    }
    else{
        billy.adr+=2;
        billy.end-=1;
    }
    
    // Appliquer les bonus de stats
    for(let stat in statBonuses){
        if(stat in billy){
            billy[stat] += statBonuses[stat];
        }
    }
    
    // Limites
    if(billy.adr>5) billy.adr=5;
    if(billy.end<1) billy.end=1;

    // Calculer PV et CHANCE max
    billy.pvMax = billy.end*3 + statBonuses.pvMax;
    billy.chanceMax = billy.cha + statBonuses.chanceMax;

    currentBilly=billy;
    currentCharacter=character;

    displayBilly(character);
    updateResourceBars();
}

function displayBilly(character){
    let powerDescription = "";
    
    if(character === "Guerrier") {
        powerDescription = "<br><small style='color:#ff6b6b;'>⚔️ Pouvoir: +1 DÉGÂTS à toutes les attaques</small>";
    } else if(character === "Prudent") {
        powerDescription = "<br><small style='color:#4caf50;'>🍀 Pouvoir: Utiliser CHANCE pour esquiver le combat ou survivre à la mort</small>";
    } else if(character === "Paysan") {
        powerDescription = "<br><small style='color:#ffa726;'>🛡️ Pouvoir: Maximum 3 PV de dégâts par phase d'attaque</small>";
    } else if(character === "Débrouillard") {
        powerDescription = "<br><small style='color:#9c27b0;'>🎲 Pouvoir: Relancer le dé d'attaque 1x par tour</small>";
    }
    
    document.getElementById("character").innerHTML=`
    <b>Caractère :</b> ${character}${powerDescription}<br><br>
    <b>HAB :</b> ${currentBilly.hab} ${statBonuses.hab !== 0 ? `<small>(${statBonuses.hab > 0 ? '+' : ''}${statBonuses.hab})</small>` : ''}<br>
    <b>END :</b> ${currentBilly.end} ${statBonuses.end !== 0 ? `<small>(${statBonuses.end > 0 ? '+' : ''}${statBonuses.end})</small>` : ''}<br>
    <b>ADR :</b> ${currentBilly.adr} ${statBonuses.adr !== 0 ? `<small>(${statBonuses.adr > 0 ? '+' : ''}${statBonuses.adr})</small>` : ''}<br>
    <b>CHA :</b> ${currentBilly.cha} ${statBonuses.cha !== 0 ? `<small>(${statBonuses.cha > 0 ? '+' : ''}${statBonuses.cha})</small>` : ''}<br><br>
    <b>PV MAX :</b> ${currentBilly.pvMax} ${statBonuses.pvMax !== 0 ? `<small>(${statBonuses.pvMax > 0 ? '+' : ''}${statBonuses.pvMax})</small>` : ''}<br>
    <b>CHANCE MAX :</b> ${currentBilly.chanceMax} ${statBonuses.chanceMax !== 0 ? `<small>(${statBonuses.chanceMax > 0 ? '+' : ''}${statBonuses.chanceMax})</small>` : ''}<br><br>
    <b>DÉGÂTS :</b> ${currentBilly.degat} ${statBonuses.degat !== 0 ? `<small>(${statBonuses.degat > 0 ? '+' : ''}${statBonuses.degat})</small>` : ''}<br>
    <b>ARMURE :</b> ${currentBilly.armure} ${statBonuses.armure !== 0 ? `<small>(${statBonuses.armure > 0 ? '+' : ''}${statBonuses.armure})</small>` : ''}<br>
    <b>CRITIQUE :</b> ${currentBilly.crit} ${statBonuses.crit !== 0 ? `<small>(${statBonuses.crit > 0 ? '+' : ''}${statBonuses.crit})</small>` : ''}
    `;
}

// =======================
// GESTION DES RESOURCES (PV et CHANCE)
// =======================

function updateResourceBars(){
    // Initialiser si première fois
    if(currentPV === 0 && currentChance === 0){
        currentPV = currentBilly.pvMax;
        currentChance = currentBilly.chanceMax;
    }
    
    // Ajuster si les max ont changé
    if(currentPV > currentBilly.pvMax) currentPV = currentBilly.pvMax;
    if(currentChance > currentBilly.chanceMax) currentChance = currentBilly.chanceMax;
    
    // Affichage PV
    document.getElementById("currentPV").textContent = currentPV;
    document.getElementById("maxPV").textContent = currentBilly.pvMax;
    const pvPercent = (currentPV / currentBilly.pvMax) * 100;
    document.getElementById("pvBar").style.width = `${pvPercent}%`;
    
    // Affichage CHANCE
    document.getElementById("currentChance").textContent = currentChance;
    document.getElementById("maxChance").textContent = currentBilly.chanceMax;
    const chancePercent = (currentChance / currentBilly.chanceMax) * 100;
    document.getElementById("chanceBar").style.width = `${chancePercent}%`;
}

function modifyPV(amount){
    currentPV += amount;
    if(currentPV < 0) currentPV = 0;
    if(currentPV > currentBilly.pvMax) currentPV = currentBilly.pvMax;
    updateResourceBars();
}

function resetPV(){
    currentPV = currentBilly.pvMax;
    updateResourceBars();
}

function modifyChance(amount){
    currentChance += amount;
    if(currentChance < 0) currentChance = 0;
    if(currentChance > currentBilly.chanceMax) currentChance = currentBilly.chanceMax;
    updateResourceBars();
}

function resetChance(){
    currentChance = currentBilly.chanceMax;
    updateResourceBars();
}

// =======================
// LANCEUR DE DÉS
// =======================

function rollGenericDice(){
    const result = rollDice();
    const resultDiv = document.getElementById("diceResult");
    resultDiv.innerHTML = `<span class="dice-roll">${result}</span>`;
    setTimeout(() => {
        resultDiv.style.animation = 'none';
        setTimeout(() => {
            resultDiv.style.animation = '';
        }, 10);
    }, 500);
}

function rollChance(){
    if(currentChance <= 0){
        alert("⚠️ Vous n'avez plus de points de CHANCE !");
        return;
    }
    
    const result = rollDice();
    const success = result <= currentChance;
    
    let message = `🎲 Résultat: ${result}\n`;
    message += `🍀 CHANCE actuelle: ${currentChance}\n\n`;
    
    if(success){
        message += "✅ JET DE CHANCE RÉUSSI !";
    } else {
        message += "❌ JET DE CHANCE RATÉ...";
    }
    
    // Consommer 1 point de chance
    modifyChance(-1);
    
    alert(message);
}

// =======================
// LOOT
// =======================

function addLoot(){
    let val=document.getElementById("newLoot").value.trim();
    if(val){
        loot.push(val);
        renderLoot();
        document.getElementById("newLoot").value="";
    }
}

function removeLoot(index){
    loot.splice(index, 1);
    renderLoot();
}

function renderLoot(){
    let list=document.getElementById("lootList");
    list.innerHTML="";
    loot.forEach((item, index)=>{
        let li=document.createElement("li");
        li.innerHTML = `
            <span>${item}</span>
            <button class="delete-btn" onclick="removeLoot(${index})">🗑️ Supprimer</button>
        `;
        list.appendChild(li);
    });
}

// =======================
// SYSTÈME DE COMBAT
// =======================

function toggleCombat(){
    const combatInterface = document.getElementById("combatInterface");
    const btn = document.getElementById("toggleCombatBtn");
    
    if(combatInterface.style.display === "none"){
        combatInterface.style.display = "block";
        btn.textContent = "Fermer le système de combat";
    } else {
        combatInterface.style.display = "none";
        btn.textContent = "Démarrer un combat";
        if(combatActive) {
            endCombat();
        }
    }
}

function startCombat(){
    enemyName = document.getElementById("enemyName").value.trim() || "Adversaire";
    enemyMaxPV = parseInt(document.getElementById("enemyPV").value) || 10;
    enemyHAB = parseInt(document.getElementById("enemyHAB").value) || 3;
    enemyARM = parseInt(document.getElementById("enemyARM").value) || 0;
    
    enemyPV = enemyMaxPV;
    billyPV = currentPV; // Utiliser les PV actuels
    combatRound = 1;
    combatActive = true;
    dodgeAttempts = 0;
    rerollUsed = false;
    
    situation = currentBilly.hab - enemyHAB;
    
    document.getElementById("combatSetup").style.display = "none";
    document.getElementById("combatState").style.display = "block";
    document.getElementById("combatLog").innerHTML = "";
    
    updateCombatDisplay();
    addLogEntry(`⚔️ <b>Combat contre ${enemyName} commencé !</b>`, "info");
    addLogEntry(`📊 Situation: ${situation >= 0 ? '+' : ''}${situation} (HAB Billy: ${currentBilly.hab} - HAB Ennemi: ${enemyHAB})`, "info");
    
    startRound();
}

function updateCombatDisplay(){
    document.getElementById("billyCurrentPV").textContent = Math.max(0, billyPV);
    document.getElementById("billyMaxPV").textContent = currentBilly.pvMax;
    document.getElementById("billyHAB").textContent = currentBilly.hab;
    const billyPercent = Math.max(0, (billyPV/currentBilly.pvMax)*100);
    document.getElementById("billyHPBar").style.width = `${billyPercent}%`;
    
    document.getElementById("enemyNameDisplay").textContent = `👹 ${enemyName}`;
    document.getElementById("enemyCurrentPV").textContent = Math.max(0, enemyPV);
    document.getElementById("enemyMaxPV").textContent = enemyMaxPV;
    document.getElementById("enemyHABDisplay").textContent = enemyHAB;
    document.getElementById("enemyARMDisplay").textContent = enemyARM;
    const enemyPercent = Math.max(0, (enemyPV/enemyMaxPV)*100);
    document.getElementById("enemyHPBar").style.width = `${enemyPercent}%`;
    
    let situationText = "";
    if(situation <= -7) situationText = "AVANTAGE ULTIME (Ennemi)";
    else if(situation <= -5) situationText = "AVANTAGE (Ennemi)";
    else if(situation <= -3) situationText = "DÉSAVANTAGE";
    else if(situation <= -1) situationText = "DÉSAVANTAGE (Léger)";
    else if(situation === 0) situationText = "ÉGALITÉ";
    else if(situation <= 2) situationText = "AVANTAGE (Léger)";
    else if(situation <= 4) situationText = "AVANTAGE";
    else if(situation <= 6) situationText = "AVANTAGE (Fort)";
    else situationText = "DOMINATION";
    
    document.getElementById("situationValue").textContent = situation >= 0 ? `+${situation}` : situation;
    document.getElementById("situationText").textContent = situationText;
    document.getElementById("roundNumber").textContent = combatRound;
}

function startRound(){
    if(!combatActive) return;
    
    addLogEntry(`<br>═══════ <b>TOUR ${combatRound}</b> ═══════`, "info");
    rerollUsed = false;
    
    const actions = document.getElementById("actionButtons");
    actions.innerHTML = "";
    
    if(currentBilly.adr >= 2){
        const attackBtn = document.createElement("button");
        attackBtn.className = "attack-btn";
        attackBtn.textContent = "🗡️ Attaquer";
        attackBtn.onclick = () => performAttackPhase();
        
        const dodgeBtn = document.createElement("button");
        dodgeBtn.className = "dodge-btn";
        dodgeBtn.textContent = "🛡️ Tenter une esquive";
        dodgeBtn.onclick = () => attemptDodge();
        
        actions.appendChild(attackBtn);
        actions.appendChild(dodgeBtn);
        
        if(currentCharacter === "Prudent" && currentChance > 0){
            const luckyDodgeBtn = document.createElement("button");
            luckyDodgeBtn.className = "special-btn";
            luckyDodgeBtn.textContent = "🍀 Esquive chanceuse - Fuir (CHANCE)";
            luckyDodgeBtn.onclick = () => attemptLuckyDodge();
            actions.appendChild(luckyDodgeBtn);
        }
    } else {
        const attackBtn = document.createElement("button");
        attackBtn.className = "attack-btn";
        attackBtn.textContent = "🗡️ Attaquer (ADR insuffisante pour esquive)";
        attackBtn.onclick = () => performAttackPhase();
        actions.appendChild(attackBtn);
    }
}

function performAttackPhase(){
    const diceRoll = rollDice();
    addLogEntry(`🎲 <b>Vous lancez le dé:</b> <span class="dice-roll">${diceRoll}</span>`, "attack");
    
    if(currentCharacter === "Débrouillard" && !rerollUsed){
        const actions = document.getElementById("actionButtons");
        actions.innerHTML = "";
        
        const keepBtn = document.createElement("button");
        keepBtn.className = "attack-btn";
        keepBtn.textContent = `✓ Garder le ${diceRoll}`;
        keepBtn.onclick = () => resolveAttackPhase(diceRoll);
        
        const rerollBtn = document.createElement("button");
        rerollBtn.className = "special-btn";
        rerollBtn.textContent = "🎲 Relancer (Pouvoir Débrouillard)";
        rerollBtn.onclick = () => {
            rerollUsed = true;
            const newRoll = rollDice();
            addLogEntry(`🎲 <b>Relance!</b> Nouveau résultat: <span class="dice-roll">${newRoll}</span>`, "attack");
            resolveAttackPhase(newRoll);
        };
        
        actions.appendChild(keepBtn);
        actions.appendChild(rerollBtn);
    } else {
        resolveAttackPhase(diceRoll);
    }
}

function resolveAttackPhase(diceRoll){
    const situationKey = situation <= -7 ? "-7" : situation >= 7 ? "7+" : situation.toString();
    const damages = SITUATION_TABLE[situationKey][diceRoll];
    
    let billyBaseDamage = damages[0];
    let enemyBaseDamage = damages[1];
    
    let enemyDamage = enemyBaseDamage + currentBilly.degat;
    
    if(currentCharacter === "Guerrier"){
        enemyDamage += 1;
        addLogEntry("⚔️ <i>Pouvoir Guerrier: +1 dégâts</i>", "info");
    }
    
    enemyDamage = Math.max(0, enemyDamage - enemyARM);
    
    let billyDamage = billyBaseDamage;
    billyDamage = Math.max(0, billyDamage - currentBilly.armure);
    
    if(currentCharacter === "Paysan" && billyDamage > 3){
        addLogEntry(`🛡️ <i>Pouvoir Paysan: Dégâts réduits de ${billyDamage} à 3</i>`, "dodge");
        billyDamage = 3;
    }
    
    addLogEntry(`💥 Vous infligez <span class="damage-number">${enemyDamage}</span> dégâts à ${enemyName}`, "attack");
    addLogEntry(`💔 Vous subissez <span class="damage-number">${billyDamage}</span> dégâts`, "attack");
    
    billyPV -= billyDamage;
    enemyPV -= enemyDamage;
    
    // Mettre à jour les PV réels
    currentPV = billyPV;
    updateResourceBars();
    
    const enemyDies = enemyPV <= 0;
    const billyDies = billyPV <= 0;
    
    if(billyDies && enemyDies){
        addLogEntry("⚔️ <b>Vous tuez votre adversaire en mourant!</b>", "crit");
        billyPV = 0;
        enemyPV = 0;
        currentPV = 0;
        updateResourceBars();
        updateCombatDisplay();
        addLogEntry("☠️ <b>MATCH NUL</b>", "info");
        setTimeout(() => endCombat(), 2000);
        return;
    }
    
    if(billyDies){
        if(currentCharacter === "Prudent" && currentChance >= (dodgeAttempts + 1)){
            const actions = document.getElementById("actionButtons");
            actions.innerHTML = "";
            
            const dieBtn = document.createElement("button");
            dieBtn.className = "end-combat-btn";
            dieBtn.textContent = "☠️ Accepter la mort";
            dieBtn.onclick = () => handleDefeat();
            
            const surviveBtn = document.createElement("button");
            surviveBtn.className = "special-btn";
            surviveBtn.textContent = `🍀 Survie miraculeuse (${dodgeAttempts + 1} CHANCE)`;
            surviveBtn.onclick = () => attemptMiraculousSurvival();
            
            actions.appendChild(surviveBtn);
            actions.appendChild(dieBtn);
            return;
        } else {
            handleDefeat();
            return;
        }
    }
    
    updateCombatDisplay();
    
    if(enemyDies){
        addLogEntry(`🎉 <b>${enemyName} est vaincu!</b>`, "crit");
        addLogEntry("✅ <b>VICTOIRE!</b>", "info");
        setTimeout(() => endCombat(), 2000);
        return;
    }
    
    nextRound();
}

function attemptMiraculousSurvival(){
    const cost = dodgeAttempts + 1;
    const chanceRoll = rollDice();
    
    addLogEntry(`🍀 <b>Survie miraculeuse!</b> Dé: ${chanceRoll}, Chance: ${currentChance}`, "dodge");
    
    if(chanceRoll <= currentChance){
        addLogEntry("✨ <b>Survie réussie!</b>", "crit");
        modifyChance(-cost);
        billyPV = 1;
        currentPV = 1;
        updateResourceBars();
        dodgeAttempts++;
        updateCombatDisplay();
        nextRound();
    } else {
        addLogEntry("💀 Survie échouée...", "attack");
        modifyChance(-cost);
        handleDefeat();
    }
}

function handleDefeat(){
    billyPV = 0;
    currentPV = 0;
    updateResourceBars();
    updateCombatDisplay();
    addLogEntry("💀 <b>DÉFAITE</b>", "info");
    setTimeout(() => endCombat(), 2000);
}

function attemptDodge(){
    const diceRoll = rollDice();
    addLogEntry(`🎲 <b>Esquive!</b> Dé: ${diceRoll}, ADR: ${currentBilly.adr}`, "dodge");
    
    if(diceRoll <= currentBilly.adr){
        addLogEntry("✅ <b>Esquive réussie!</b>", "dodge");
        
        if(diceRoll === 1){
            performCriticalCounter();
        } else {
            nextRound();
        }
    } else {
        addLogEntry("❌ Esquive ratée!", "attack");
        performAttackPhase();
    }
}

function attemptLuckyDodge(){
    const chanceRoll = rollDice();
    addLogEntry(`🍀 <b>Esquive chanceuse!</b> Dé: ${chanceRoll}, CHANCE: ${currentChance}`, "dodge");
    
    if(chanceRoll <= currentChance){
        modifyChance(-1);
        addLogEntry("✨ <b>Vous fuyez le combat!</b>", "crit");
        setTimeout(() => endCombat(), 2000);
    } else {
        modifyChance(-1);
        addLogEntry("💔 Échec! Combat continue", "attack");
        performAttackPhase();
    }
}

function performCriticalCounter(){
    addLogEntry("⚡ <b>CONTRE-ATTAQUE CRITIQUE!</b>", "crit");
    
    const situationKey = situation <= -7 ? "-7" : situation >= 7 ? "7+" : situation.toString();
    let maxDamage = 0;
    
    for(let dice = 1; dice <= 6; dice++){
        const dmg = SITUATION_TABLE[situationKey][dice][1];
        if(dmg > maxDamage) maxDamage = dmg;
    }
    
    let critDamage = maxDamage + currentBilly.degat + currentBilly.crit;
    
    if(currentCharacter === "Guerrier"){
        critDamage += 1;
    }
    
    critDamage = Math.max(0, critDamage - enemyARM);
    
    addLogEntry(`💥 <span class="damage-number">${critDamage}</span> dégâts critiques!`, "crit");
    
    enemyPV -= critDamage;
    updateCombatDisplay();
    
    if(enemyPV <= 0){
        addLogEntry(`🎉 <b>${enemyName} vaincu!</b>`, "crit");
        addLogEntry("✅ <b>VICTOIRE CRITIQUE!</b>", "info");
        setTimeout(() => endCombat(), 2000);
        return;
    }
    
    nextRound();
}

function nextRound(){
    combatRound++;
    updateCombatDisplay();
    setTimeout(() => startRound(), 500);
}

function endCombat(){
    combatActive = false;
    document.getElementById("combatSetup").style.display = "block";
    document.getElementById("combatState").style.display = "none";
    combatRound = 1;
    dodgeAttempts = 0;
    rerollUsed = false;
}

function addLogEntry(text, type){
    const log = document.getElementById("combatLog");
    const entry = document.createElement("div");
    entry.className = `log-entry log-${type}`;
    entry.innerHTML = text;
    log.appendChild(entry);
    log.scrollTop = log.scrollHeight;
}

function rollDice(){
    return Math.floor(Math.random() * 6) + 1;
}

// =======================
// SAUVEGARDE / CHARGEMENT
// =======================

function getCurrentSlot(){
    return document.getElementById("saveSlot").value;
}

function getSaveKey(){
    return `chaudronNoir_save_slot${getCurrentSlot()}`;
}

function updateSaveSlotInfo(){
    const slot = getCurrentSlot();
    const saveKey = getSaveKey();
    const saved = localStorage.getItem(saveKey);
    const infoDiv = document.getElementById("saveSlotInfo");
    
    if(saved){
        const gameState = JSON.parse(saved);
        const characterName = gameState.characterName || currentCharacter || "Inconnu";
        const timestamp = gameState.timestamp || "Date inconnue";
        infoDiv.innerHTML = `
            <strong style="color:var(--primary-gold);">✓ Sauvegarde existante</strong><br>
            <small>Personnage: ${characterName} | Sauvegardé le: ${timestamp}</small>
        `;
        infoDiv.style.color = "#4caf50";
    } else {
        infoDiv.innerHTML = `<i>Emplacement vide - Aucune sauvegarde</i>`;
        infoDiv.style.color = "#aaa";
    }
}

function saveGame(){
    const gloirePoints = Array.from(document.getElementById("gloire").children).map(p => p.classList.contains("active"));
    const richessePoints = Array.from(document.getElementById("richesse").children).map(p => p.classList.contains("active"));
    
    const gameState = {
        characterName: currentCharacter,
        obj1: document.getElementById("obj1").value,
        obj2: document.getElementById("obj2").value,
        obj3: document.getElementById("obj3").value,
        loot: loot,
        startingItems: startingItems,
        itemsConfirmed: itemsConfirmed,
        statBonuses: statBonuses,
        currentPV: currentPV,
        currentChance: currentChance,
        notes: document.getElementById("notes").value,
        gloire: gloirePoints,
        richesse: richessePoints,
        timestamp: new Date().toLocaleString('fr-FR')
    };
    
    const saveKey = getSaveKey();
    localStorage.setItem(saveKey, JSON.stringify(gameState));
    updateSaveSlotInfo();
    alert(`✅ Partie sauvegardée dans l'emplacement ${getCurrentSlot()} !`);
}

function loadGame(){
    const saveKey = getSaveKey();
    const saved = localStorage.getItem(saveKey);
    if(!saved){
        alert(`❌ Aucune sauvegarde dans l'emplacement ${getCurrentSlot()}`);
        return;
    }
    
    const gameState = JSON.parse(saved);
    
    document.getElementById("obj1").value = gameState.obj1;
    document.getElementById("obj2").value = gameState.obj2;
    document.getElementById("obj3").value = gameState.obj3;
    
    loot = gameState.loot || [];
    startingItems = gameState.startingItems || [];
    itemsConfirmed = gameState.itemsConfirmed || false;
    statBonuses = gameState.statBonuses || {hab:0,end:0,adr:0,cha:0,degat:0,armure:0,crit:0,pvMax:0,chanceMax:0};
    currentPV = gameState.currentPV || 0;
    currentChance = gameState.currentChance || 0;
    
    renderLoot();
    document.getElementById("notes").value = gameState.notes || "";
    
    for(let stat in statBonuses){
        const elem = document.getElementById(`bonus${stat.toUpperCase()}`);
        if(elem){
            elem.textContent = statBonuses[stat] >= 0 ? `+${statBonuses[stat]}` : statBonuses[stat];
        }
    }
    
    if(itemsConfirmed){
        document.getElementById("startingItemsBox").style.display = "none";
    }
    
    updateCharacter();
    
    if(gameState.gloire) restoreTrack("gloire", gameState.gloire, "active");
    if(gameState.richesse) restoreTrack("richesse", gameState.richesse, "active");
    
    alert(`✅ Partie ${getCurrentSlot()} chargée !\nSauvegardée le : ${gameState.timestamp}`);
}

function deleteSave(){
    const slot = getCurrentSlot();
    const saveKey = getSaveKey();
    const saved = localStorage.getItem(saveKey);
    
    if(!saved){
        alert(`❌ Aucune sauvegarde à supprimer dans l'emplacement ${slot}`);
        return;
    }
    
    if(confirm(`⚠️ Êtes-vous sûr de vouloir supprimer la partie ${slot} ?\nCette action est irréversible !`)){
        localStorage.removeItem(saveKey);
        updateSaveSlotInfo();
        alert(`✅ Partie ${slot} supprimée`);
    }
}

function autoLoadGame(){
    // Charger automatiquement la première sauvegarde trouvée
    for(let i = 1; i <= 5; i++){
        const saved = localStorage.getItem(`chaudronNoir_save_slot${i}`);
        if(saved){
            document.getElementById("saveSlot").value = i.toString();
            updateSaveSlotInfo();
            
            const gameState = JSON.parse(saved);
            
            document.getElementById("obj1").value = gameState.obj1;
            document.getElementById("obj2").value = gameState.obj2;
            document.getElementById("obj3").value = gameState.obj3;
            
            loot = gameState.loot || [];
            startingItems = gameState.startingItems || [];
            itemsConfirmed = gameState.itemsConfirmed || false;
            statBonuses = gameState.statBonuses || {hab:0,end:0,adr:0,cha:0,degat:0,armure:0,crit:0,pvMax:0,chanceMax:0};
            currentPV = gameState.currentPV || 0;
            currentChance = gameState.currentChance || 0;
            
            renderLoot();
            document.getElementById("notes").value = gameState.notes || "";
            
            for(let stat in statBonuses){
                const elem = document.getElementById(`bonus${stat.toUpperCase()}`);
                if(elem){
                    elem.textContent = statBonuses[stat] >= 0 ? `+${statBonuses[stat]}` : statBonuses[stat];
                }
            }
            
            if(itemsConfirmed){
                document.getElementById("startingItemsBox").style.display = "none";
            }
            
            updateCharacter();
            
            if(gameState.gloire) restoreTrack("gloire", gameState.gloire, "active");
            if(gameState.richesse) restoreTrack("richesse", gameState.richesse, "active");
            
            return; // Charger seulement la première trouvée
        }
    }
    
    // Si aucune sauvegarde, afficher l'info de l'emplacement 1
    updateSaveSlotInfo();
}

function restoreTrack(id, states, className){
    const container = document.getElementById(id);
    const points = container.children;
    states.forEach((isActive, index) => {
        if(index < points.length){
            if(isActive){
                points[index].classList.add(className);
            } else {
                points[index].classList.remove(className);
            }
        }
    });
}