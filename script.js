import * as templats from "./data/templats.js";
const data = templats.data;

const DEFAULT_DATA = {
    level: 1,
    maxLP: 3,
    school: "Abydos High School",
    club: "Clube de Engenharia",
    clase: "Assalto",
    lineage: "Humano",
    str: 10,
    dex: 10,
    con: 10,
    int: 10,
    wis: 10,
    cha: 10,
    skills: {},
    arms: {},
    armors: {},
    items: {},
}

//https://i.pinimg.com/736x/bf/1e/e3/bf1ee30c7bebae0f8f56f0b8370427cf.jpg

if(!localStorage.getItem("character")){
    localStorage.setItem("character", JSON.stringify(DEFAULT_DATA));
    console.log("Personagem criado!");
}

let character = JSON.parse(localStorage.getItem("character"));
function saveCharacter(key, value){
    character[key] = value;
    localStorage.setItem("character", JSON.stringify(character));
}

function searchElements(selector, callback){
    document.querySelectorAll(selector).forEach(callback);
}

const clean = document.getElementById("clean-button");
clean.addEventListener("click", () => {
    if(confirm("Deseja realmente limpar os dados do personagem?")){
        localStorage.removeItem("character");
        window.location.reload();
    }
});

const picture = document.getElementById("character-pic");
picture.src = character.image || "";
picture.addEventListener("click", () => {
    const newPicture = prompt("Digite a URL da nova imagem:");
    if(!newPicture)return;
    saveCharacter("image", newPicture);
    picture.src = newPicture;
});

const loadValuesList = [["[data-number]", 0], ["[data-text]"]];
function loadValues(target, fallback = ""){
    searchElements(target, (field) => {
        const match = target.match(/\[([^\]=]+)/);
        const key = field.getAttribute(match[1]);
        const item = character[key];
        field["value" in field ? "value" : "textContent"] = item ?? fallback;
    });
}

loadValuesList.forEach((items) => loadValues(...items))

function minMax(value, min, max){
    const newValue = Math.max(min, Math.min(max, value));
    return newValue;
}

const nameInput = document.getElementById("profile-name");
nameInput.addEventListener("input", () => {
    saveCharacter("name", nameInput.value);
    loadValues("[data-text=name]");
})

const playerInput = document.getElementById("profile-player");
playerInput.addEventListener("change", () => {
    saveCharacter("player", playerInput.value);
})

const levelInput = document.getElementById("profile-level");
levelInput.addEventListener("change", () => {
    const newValue = minMax(Number(levelInput.value), 1, 20);
    levelInput.value = newValue;
    saveCharacter("level", newValue);
    levelStars();
})

function levelStars(){
    const stars = document.getElementById("stars-row");
    const percent = ((character.level - 1) / (20 - 1)) * 100;
    stars.style.setProperty("--percent", `${percent}%`);
}

levelStars();

function defense(){
    const defense = document.getElementById("defense");
    const value = 9 + (character.bonusDefense || 0) + Number(character.dodgeTotal || 0);
    defense.textContent = value;
}

defense();

function statusBar(){
    searchElements(".status-hud .status-row", (element) => {
        const status = element.getAttribute("data-attribute");
        const current = element.querySelectorAll("input")[0];
        const max = element.querySelectorAll("input")[1];
        const bar = element.querySelector(".status-bar");

        const configs = { HP: '#7CFF4D', LP: '#2F9DFF', NG: '#FF2F2F' };

        const sync = () => {
            const percent = ((Math.abs(current.value) * 100) / max.value) || 0;
            bar.style.setProperty("--color", current.value > 0 ? configs[status] : configs.NG);
            bar.style.setProperty("--percent", `${percent}%`);
        }

        function updateValues(save = true){
            const maxValue = minMax(Number(max.value)|| 1, 1, Infinity);
            const currentMin = status === "LP" ? 0 : maxValue * -1;
            const currentValue = minMax(Number(current.value) || 0, currentMin, maxValue);

            max.value = maxValue;

            current.min = currentMin;
            current.max = max.value;
            current.value = currentValue;

            if(save){
                saveCharacter(`current${status}`, Number(current.value));
                saveCharacter(`max${status}`, Number(max.value));
            }
            
            sync();
        }

        current.addEventListener("input", () => sync());
        current.addEventListener("change", () => updateValues());
        max.addEventListener("change", () => updateValues());
        updateValues(false);
    })
}

statusBar();

function bonusStatus(){
    searchElements(".status-bonus .status-container", (element) =>{
        const input = element.querySelector("input");
        const field = input.getAttribute("data-number");
        input.addEventListener("input", () => {
            const newValue = minMax(Number(input.value), 0, Infinity);
            saveCharacter(field, newValue);
            input.value = newValue;
            if(field === "bonusDefense")defense();
        });        
    })
}

bonusStatus();

const note = document.getElementById("notes");
note.addEventListener("change", () => {
    saveCharacter("notes", note.value);
});

function moveStatus(){
    searchElements(".init-speed input", (element) => {
        const type = element.getAttribute("type");
        const field = element.getAttribute(`data-${type}`);
        element.addEventListener("input", () => {
            const value = element.value;
            saveCharacter(field, value);
        })
    })
}

moveStatus();

function identity(firstLoad = false){
    searchElements(".identity-row select", (element) => {
        const field = element.getAttribute("data-text");
        element.addEventListener("change", () => {
            const value = element.value;
            saveCharacter(field, value);
            loadValues(`[data-text=${field}]`);
            updateIdentity(field);
        })
    })

    function updateIdentity(target){
        searchElements(`.identity-content p[data-text=${target}]`, (element) => {
            const value = data[target][character[target]];
            element.textContent = value;
        })
    }

    if(firstLoad){
        const fields = ["school", "club", "clase", "lineage"];
        fields.forEach((items) => updateIdentity(items));
    }
}

identity(true);

function calcModifier(value){
    const modifier = Math.floor((value - 10) / 2);
    return modifier;
}

function getModifier(attribute){
    const value = character[attribute] || 10;
    const modifier = calcModifier(Number(value));
    return modifier;
}

function attributePanel(){
    searchElements(".attribute-card", (element) => {
        const output = element.querySelector("output");
        const input = element.querySelector("input");
        const field = input.getAttribute("data-number");
        const attribute = input.getAttribute("data-number");     

        function attModifier(firstLoad = true){
            const value = Number(input.value) || 0;
            const modifier = calcModifier(value);
            output.textContent = modifier;
            saveCharacter(field, value);
            if(!firstLoad)expertisePanel(attribute, false);
        }

        input.addEventListener("change", () => {
            const newValue = minMax(Number(input.value), 0, Infinity);
            input.value = newValue;
            attModifier(false);
        })

        const add = element.querySelectorAll("button")[0];
        const sub = element.querySelectorAll("button")[1];

        add.addEventListener("click", () => {
            const newValue = minMax(Number(input.value) + 1, 0, Infinity) ;
            input.value = newValue;
            attModifier(false);
        })

        sub.addEventListener("click", () => {
            const newValue = minMax(Number(input.value) - 1, 0, Infinity);
            input.value = newValue;
            attModifier(false);
        })

        attModifier();
    })
}

attributePanel();

function expertisePanel(attribute, buttons = true){
    searchElements(`.expertise-row[data-attribute=${attribute}]`, (element) => {
        const attribute = element.getAttribute("data-attribute");
        const bonus = element.querySelector("input");
        const bonusField = bonus.getAttribute("data-number");
        const domain = element.querySelector("select");
        const domainField = domain.getAttribute("data-number");
        const expertise = domainField.split("Domain")[0];

        function syncTotal(){
            const totalBonus = (Number(character[bonusField]) || 0) + (Number(character[domainField]) || 0) + getModifier(attribute);
            const total = element.querySelector("output");
            total.textContent = Number(totalBonus);
            if(expertise === "dodge"){
                saveCharacter("dodgeTotal", Number(totalBonus));
                defense();
            }
            syncDiamond();
        }

        function syncDiamond(){
            const configs = ['#F1F8FF', '#FCFF39', '#2FFF5F', '#2F9DFF'];
            const diamond = element.querySelector(".diamond");
            const value = Number(domain.value);
            diamond.style.setProperty("--bg", configs[value]);
            diamond.style.setProperty("--bd", value === 0 ? "#2F9DFF" : configs[value]);
        }

        function changeExpertise(target, field){
            target.addEventListener("change", () => {
                saveCharacter(field, target.value);
                syncTotal();
            })
        }

        if(buttons){
            changeExpertise(bonus, bonusField);
            changeExpertise(domain, domainField);
        }
        syncTotal();
    })
}

const att = ["str", "dex", "con", "int", "wis", "cha", "cbt"];
att.forEach((attribute) => expertisePanel(attribute));

let modalEdit = false;
let obj = null;

function createDelete(pop){
    const dialog = document.querySelector(`dialog[data-pop=${pop}]`);
    const menu = dialog.querySelector("menu");
    const delet =  document.createElement("button");
    delet.setAttribute("type", "button");
    delet.setAttribute("name", "delet");
    delet.textContent = "Excluir";
    delet.classList.add("delet");
    menu.appendChild(delet);
}

function destroyDelete(){
    searchElements("dialog button.delet", (element) => element.remove());
}

function makeList(){
const items = {...character.arms, ...character.armors, ...character.items} || {};
const skills = character.skills || {} ;

searchElements(".cards-row", (element) => {
    const pop = element.getAttribute("name");
    if(pop === "items"){
        element.innerHTML = "";
        const card = document.createElement("item-card");
        Object.entries(items).forEach(([key, value]) => {
            const newCard = card.cloneNode();
            newCard.setAttribute("name", value.name.trim());
            newCard.setAttribute("defense", value.defense || "");
            newCard.setAttribute("damage", value.damage || "");
            newCard.setAttribute("count", value.count || "");
            newCard.setAttribute("icon", value.cat || "");
            newCard.setAttribute("pop", value.pop || "");
            element.appendChild(newCard);
            newCard.classList.add("card");
            })
        }

    else if(pop === "skills"){
        element.innerHTML = "";
        const card = document.createElement("skill-card");
        Object.entries(skills).forEach(([key, value]) => {
            const newCard = card.cloneNode();
            newCard.setAttribute("name", value.name.trim());
            newCard.setAttribute("desc", value.desc || "");
            newCard.setAttribute("icon", value.cat || "");
            newCard.setAttribute("pop", value.pop || "");
            element.appendChild(newCard);
            newCard.classList.add("card");
            })
        }
    })
}

makeList();

function addCard(pop, key){
    const data = character[pop][key];
    const list = {
        items: ["items", "arms", "armors"], 
        skills: ["skills"]
    }

    const row = Object.entries(list).find(([key, value]) => value.includes(pop));
    searchElements(`.cards-row[name=${row[0]}]`, (element) => {
        if(row[0] === "items"){
            const card = document.createElement("item-card");
            card.setAttribute("name", data.name.trim());
            card.setAttribute("defense", data.defense || "");
            card.setAttribute("damage", data.damage || "");
            card.setAttribute("count", data.count || "");
            card.setAttribute("icon", data.cat || "");
            card.setAttribute("pop", data.pop || "");
            element.appendChild(card);
            card.classList.add("card");
        }

        if(row[0] === "skills"){
            const card = document.createElement("skill-card");
            card.setAttribute("name", data.name.trim());
            card.setAttribute("desc", data.desc || "");
            card.setAttribute("icon", data.cat || "");
            card.setAttribute("pop", data.pop || "");
            element.appendChild(card);
            card.classList.add("card");
        }
    })
}

function removeCard(obj){
    const card = document.querySelector(`.card[name="${obj}"]`);
    if(card) card.remove();
}

function editMode(modal){
    const title = modal.querySelector("header");
    const pop = modal.getAttribute("data-pop");
    const form = modal.querySelector("form");

    title.textContent = pop === "skills" ? "NOVA HABILIDADE" :
    pop === "arms" ? "NOVA ARMA" :
    pop === "armors" ? "NOVO COLETE" :
    pop === "items" ? "NOVO ITEM" : "";

    modalEdit = false;
    obj = null;
    destroyDelete();
    form.reset();
}

function saveDialog(pop){
    const dialog = document.querySelector(`dialog[data-pop=${pop}]`);
    const form = dialog.querySelector("form");
    const formData = Object.fromEntries(new FormData(form));

    let key = formData.name.trim();
    if(key === ""){
        alert("Adicione um nome!");
        return;
    }

    if(character[pop][key] && key !== obj){
        const conf = confirm("Esse objeto ja existe. Deseja substituir?");
        if(!conf)return;
        removeCard(key);
    }

    if(modalEdit){
        removeCard(obj);
        delete character[pop][obj];
        localStorage.setItem("character", JSON.stringify(character));
    }

    formData.pop = pop;
    character[pop][key] = formData;
    localStorage.setItem("character", JSON.stringify(character));
    dialog.close();
    form.reset();
    if(modalEdit) editMode(dialog);
    addCard(pop, key);
}

function deleteObject(){
    const dialog = document.querySelector("dialog[open]");
    const pop = dialog.getAttribute("data-pop");

    if(!obj) return;
    const target = obj;
    const conf = confirm("Deseja realmente excluir?");
    if(conf){
        removeCard(target);
        delete character[pop][target];
        localStorage.setItem("character", JSON.stringify(character));
        dialog.close();
        editMode(dialog);
    }
}

function cleanDialog(pop){
    const dialog = document.querySelector(`dialog[data-pop=${pop}]`);
    const form = dialog.querySelector("form");
    dialog.close();
    form.reset();
    if(modalEdit) editMode(dialog);
}

function modalClose(modal){
    modal.close();
    if(modalEdit) editMode(modal);
}

searchElements("button[data-pop].open", (element) => {
    element.addEventListener("click", () => {
        const pop = element.getAttribute("data-pop");
        const dialog = document.querySelector(`dialog[data-pop=${pop}]`);
        dialog.showModal();
    })
})


searchElements(".dialog form button", (element) => {
    const pop = element.closest("dialog").getAttribute("data-pop");
    const dialog = document.querySelector(`dialog[data-pop=${pop}]`);
    const action = element.getAttribute("name");
    element.addEventListener("click", () => {
        action === "close" ? modalClose(dialog) :
        action === "cancel" ? cleanDialog(pop) :
        action === "confirm" ? saveDialog(pop) :
        null;
    })
})

function showModal(pop, obj){
    const dialog = document.querySelector(`dialog[data-pop=${pop}]`);
    const form = dialog.querySelector("form");
    const data = character[pop][obj];
    Object.entries(data).forEach(([key, value]) => {
        const field = form.elements[key];
        if(field) field.value = value;
    })

    const title = dialog.querySelector("header");
    title.textContent = data.name.toUpperCase();
    dialog.showModal();
}

document.addEventListener("click", (event) => {
    const card = event.target.closest(".card");
    if(card) {
        const target = card.getAttribute("name");
        const pop = card.getAttribute("pop");
        createDelete(pop);
        showModal(pop, target);
        modalEdit = true;
        obj = target;
    } 
})

document.addEventListener("click", (event) => {
    const delet = event.target.closest("button.delet");
    if(delet) deleteObject();
})

document.addEventListener("click", (event) => {
    searchElements("dialog", (element) => {
        if(event.target === element){
            if(modalEdit) editMode(element);
            element.close();
        }
    })
})

document.addEventListener("keydown", (event) => {
    searchElements("dialog", (element) => {
        if(event.key === "Escape" && element.open){
            if(modalEdit) editMode(element);
            element.close();
        }
    })
})








class itemCard extends HTMLElement{
    static get observedAttributes(){
        return ["name", "damage", "defense", "count", "icon"];
    }

    connectedCallback(){
        this.render();
    }

    attributeChangedCallback(name, oldValue, newValue){
        if(!this.isConnected || oldValue === newValue)return;
        this.render();
    }

    render(){
        const defense = this.getAttribute("defense") || "";
        const damage = this.getAttribute("damage") || "";
        const count = this.getAttribute("count") || "";
        const name = this.getAttribute("name") || "";
        const pop = this.getAttribute("pop") || "";
        const icon = this.getAttribute("icon");

        const info = damage ? `Dano: ${damage}` 
            : defense ? `Defesa: ${defense}` 
            : count ? `${count}x ` 
            : "";

        this.innerHTML = `
        <div class="card-item" style="--bg: ${data.icons[icon][1] ?? "#2F9DFF"}">
            <h3>${name}</h3>
            <p>${info}</p>
            <span class="icon">${data.icons[icon]?.[0] ?? ""}</span>
        </div>
        `
    }
}

customElements.define("item-card", itemCard);

class skillCard extends HTMLElement{
    static get observedAttributes(){
        return ["name", "desc", "icon"];
    }

    connectedCallback(){
        this.render();
    }

    attributeChangedCallback(name, oldValue, newValue){
        if(!this.isConnected || oldValue === newValue)return;
        this.render();
    }

    render(){
        const name = this.getAttribute("name") || "";
        const desc = this.getAttribute("desc") || "";
        const pop = this.getAttribute("pop") || "";
        const icon = this.getAttribute("icon");

        this.innerHTML = `
        <div class="card-skill">
            <header style="--bg: ${data.icons[icon][1] ?? "#2F9DFF"}">
                <h3>${name}</h3><span class="icon">${data.icons[icon][0] ?? ""}</span>
            </header>
            <p>${desc}</p>
        </div>`
    }
}

customElements.define("skill-card", skillCard);






























