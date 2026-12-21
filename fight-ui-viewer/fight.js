// The same turn is shown in all views. IDs match game/contents/gui.
const spells = [
    { id: 126, name: 'Karcham', ap: 4, range: '1' },
    { id: 132, name: 'Chamrak', ap: 2, range: '1–4', locked: 'Carry an ally first.' },
    { id: 129, name: 'Pandatak', ap: 5, range: '2–5' },
    { id: 407, name: 'Boozer', ap: 2, range: 'Self' },
    { id: 131, name: 'Alcoholic Breath', ap: 3, range: '1', locked: 'Cast Boozer first.' },
    { id: 130, name: 'Stabilization', ap: 1, range: '0–1' },
];
const specials = [
    { id: 184, name: 'Engluement', ap: 1, range: '0–8', image: 'spell-184.png' },
    { id: 189, name: 'Célérité', ap: 1, range: '0–8', image: 'spell-189.png' },
    { id: 0, name: 'Action héroïque', ap: null, range: '—', image: 'action%20heroique.png' },
];
const events = [
    { id: 7, name: 'Goddess Cra', info: 'Cras gain +1 range and +25% critical chance this turn.' },
    { id: 3, name: 'Goddess Sacrier', info: 'Sacriers gain 2 MP and +10% damage for one turn.' },
    { id: 20, name: 'Bifidous Activous', info: 'All fighters gain 30% resistance to all elements for one turn.' },
];
const directions = { nw: 'Northwest', ne: 'Northeast', sw: 'Southwest', se: 'Southeast' };
let facing = 'sw';
window.fightPreviewOptions = { blueCount: 4, redCount: 5, spellCount: 6, specialCount: 2, cameraMove: 'one' };

const paths = {
    chevron: '<path d="m5 9 7 7 7-7"/>',
    flag: '<path d="M5 22V4m0 1c5-6 8 4 15-1v11c-7 5-10-5-15 1z"/>',
    chat: '<path d="M21 13a5 5 0 0 1-5 5h-5l-6 4v-5a5 5 0 0 1-3-4V8a5 5 0 0 1 5-5h9a5 5 0 0 1 5 5z"/><path d="M7 9h9m-9 4h5"/>',
    tools: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    grid: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M9 3v18m6 0V3M3 9h18M3 15h18"/>',
    layers: '<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
    eye: '<path d="M2 12Q12-3 22 12 12 27 2 12z"/><circle cx="12" cy="12" r="3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-4v.5"/>',
    height: '<path d="M12 3v18m-5-5 5 5 5-5M7 8l5-5 5 5"/>',
    face: '<path d="M3 11 21 3l-8 18-2-8z" fill="currentColor"/>',
    diagonal: '<path d="M5 19 19 5M6 5h13v13" stroke-width="3"/>',
    book: '<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',
    settings: '<path d="M4 8h4m4 0h8M4 16h8m4 0h4"/><circle cx="10" cy="8" r="2"/><circle cx="14" cy="16" r="2"/>',
    end: '<path d="M4 17v-2a6 6 0 0 1 6-6h10m-6-6 6 6-6 6" stroke-width="3"/>',
    heart: '<path fill="currentColor" d="M12 21 3.2 12C-2 5 7-1 12 6 17-1 26 5 20.8 12Z"/>',
    star: '<path fill="currentColor" d="m12 2 3.1 6.4 7 1-5 5 1.1 7L12 18l-6.2 3.4 1.1-7-5-5 7-1z"/>',
    boot: '<path fill="currentColor" d="M10 3h10v4h-1l-1 10 2 2-1 2H4c-4-1-2-5 0-5 6 0 7-4 7-9H9z"/><path d="M11 7h8" stroke="#142114"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    time: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[name] + '</svg>';

// Positions in the 1507 × 1023 source. The HUD regions stay anchored to the
// corners and bottom independently of the camera crop on wider screens.
function original() {
    return `
        <div class="legacy timeline-art" role="img" aria-label="Fighter timeline"></div>
        <div class="legacy events-art" role="img" aria-label="Current event and next two events"></div>
        <div class="legacy dock-art" role="img" aria-label="Fighter HP, AP and MP, countdown, forfeit, end turn, melee, spells, coach spells, toolbar and chat"></div>`;
}

function timeline(timerHud = false) {
    // Character classes and generated names for the sample combat.
    const blue = [
        { index: 0, name: 'Aelyra', asset: 'cra.png' },
        { index: 1, name: 'Miloza', asset: 'eniripsa.png' },
        { index: 2, name: 'Zelko', asset: 'xelor.png' },
        { index: 3, name: 'Ravka', asset: 'Sacrieur.png' },
        { index: 4, name: 'Sylven', asset: 'Sadida.png' },
        { index: 5, name: 'Bamboulin', asset: 'panda.png' },
        { index: 6, name: 'Rikiki', asset: 'roublard.png' },
    ];
    const red = [
        { index: 7, name: 'Miawka', asset: 'eca.png' },
        { index: 8, name: 'Brakmar', asset: 'iop.png' },
        { index: 9, name: 'Nyx', asset: 'sram.png' },
        { index: 10, name: 'Flècheline', asset: 'cra.png' },
        { index: 11, name: 'Chronos', asset: 'xelor.png' },
        { index: 12, name: 'Karnage', asset: 'Sacrieur.png' },
        { index: 13, name: 'Feuillombre', asset: 'Sadida.png' },
    ];
    const blueCount = Math.max(1, Math.min(7, window.fightPreviewOptions?.blueCount ?? 4));
    const redCount = Math.max(1, Math.min(7, window.fightPreviewOptions?.redCount ?? 5));
    const blueTeam = blue.slice(0, blueCount);
    const redTeam = red.slice(0, redCount);
    const fighterButton = (fighter, side) => {
        const { index, name } = fighter;
        const art = `<img class="fighter-portrait" src="assets/${fighter.asset}" alt="${name}">`;
        return `<button class="fighter ${side}" data-fighter="${index}" title="Inspect ${name}"
                aria-label="${side === 'red' ? 'Red team, ' : 'Blue team, '}${name}">
            ${art}
        </button>`;
    };
    return `<div class="timeline" aria-label="Turn order">
        ${blueTeam.map(fighter => fighterButton(fighter, 'blue')).join('')}
        <span class="turn-marker" role="img" aria-label="Turn 3 begins"><span class="turn-marker-arrow">↪</span><b>3</b></span>
        ${redTeam.map(fighter => fighterButton(fighter, 'red')).join('')}
    </div>`;
}
function eventStrip() {
    return `<div class="events" aria-label="Fight events">
        ${events.map(({ id, name }, i) => `
            <button class="event" data-detail="event-${i}" aria-label="Turn ${i + 1}, ${name}">
                <img src="assets/event-${id}.png" alt="">

            </button>`).join('')}
    </div>`;
}

function stats() {
    return `<button class="stats" data-fighter="0" aria-label="Current fighter details" title="Inspect active fighter">
        <span class="hp" aria-label="80 points de vie">${icon('heart')}<strong>80</strong><small>PDV</small></span>
        <span class="ap" aria-label="6 points d'action">${icon('star')}<strong>6</strong><small>PA</small></span>
        <span class="mp" aria-label="3 points de mouvement">${icon('boot')}<strong>3</strong><small>PM</small></span>
    </button>`;
}

function spellBar(hand) {
    return `<div class="spells" aria-label="Fighter spells">
        ${spells.slice(0, window.fightPreviewOptions?.spellCount ?? 6).map(({ id, name, ap, locked }, i) => `
            <button class="spell${locked ? ' locked' : ''}" data-detail="spell-${i}"
                    aria-label="${name}, ${ap} AP${locked ? ', unavailable' : ''}">
                <img src="assets/${hand ? 'spell' : 'icon'}-${id}.png" alt="">
                ${hand ? '<strong>' + name + '</strong>' : ''}
                <b class="cost">${ap}</b>
            </button>`).join('')}
    </div>`;
}

function coachBar() {
    return `<div class="coach" aria-label="Coach spells">
        <button class="open-coach" data-fighter="0" data-buffs aria-label="Coach, view active buffs" title="View buffs">
            <span>Coach ${icon('chevron')}</span>
        </button>
        ${specials.slice(0, window.fightPreviewOptions?.specialCount ?? 2).map((card, i) => `
            <button class="coach-card" data-detail="coach-${i}" aria-label="${card.name}${card.ap == null ? '' : ', ' + card.ap + ' AP'}">
                <img src="assets/${card.image}" alt="">
                ${card.ap == null ? '' : '<b class="cost">' + card.ap + '</b>'}
            </button>`).join('')}
    </div>`;
}

function verticalScrollBar() {
    const selectedSpecials = specials.slice(0, window.fightPreviewOptions?.specialCount ?? 2);
    return `<div class="vertical-rail" aria-label="Combat actions, scroll to see all nine">
        <button class="melee" data-detail="melee" aria-label="Corps à corps, 5 PA" title="Corps à corps — 5 PA">
            <img src="assets/melee.png" alt="">
            <b class="cost">5</b>
        </button>
        ${spells.slice(0, window.fightPreviewOptions?.spellCount ?? 6).map(({ id, name, ap, locked }, i) => `
            <button class="spell${locked ? ' locked' : ''}" data-detail="spell-${i}"
                    aria-label="${name}, ${ap} AP${locked ? ', unavailable' : ''}" title="${name}">
                <img src="assets/icon-${id}.png" alt="">
                <b class="cost">${ap}</b>
            </button>`).join('')}
        ${selectedSpecials.map((card, i) => `
            <button class="coach-card" data-detail="coach-${i}" aria-label="${card.name}" title="${card.name}">
                <img src="assets/${card.image}" alt="">
                ${card.ap == null ? '' : '<b class="cost">' + card.ap + '</b>'}
            </button>`).join('')}
    </div>`;
}
function facingControl() {
    return `<div class="facing" data-facing="${facing}">
        <button class="utility facing-trigger" data-face aria-expanded="false"
                aria-label="Change facing, ${directions[facing]}" title="Tap or drag to face a direction">
            ${icon('face')} Facing
        </button>
        <div class="facing-map">
            <button class="etera-target" data-fighter="4" aria-label="Inspect Etera" title="Inspect Etera"></button>
            <div class="facing-tile">
                <button class="facing-target" data-face aria-expanded="false"
                        aria-label="Change facing, ${directions[facing]}">
                    <svg viewBox="-45 -30 90 60" aria-hidden="true">
                        <ellipse rx="27" ry="14"/>
                        <path d="M21 -18 42 -23 28 -6 28 -14Z"/>
                    </svg>
                </button>
                <div class="directions" role="group" aria-label="Face a direction" hidden>
                    ${Object.entries(directions).map(([dir, name]) => `
                        <button data-dir="${dir}" aria-label="Face ${name}" aria-pressed="${dir === facing}">
                            ${icon('diagonal')}
                        </button>`).join('')}
                </div>
            </div>
        </div>
    </div>`;
}

function mobile(hand, verticalScroll = false, timerHud = false, v7 = false, v8 = false) {
    const clock = `<div class="clock"><span>Turn 1</span><strong>${icon('time')}27s</strong></div>`;
    const timerProgress = timerHud ? '<div class="turn-progress" role="img" aria-label="30 seconds remaining"><span></span></div>' : '';
    const endButton = timerHud
        ? '<button class="end end-icon-only" data-detail="end" aria-label="End turn"><span class="seconds">30s</span><svg viewBox="0 0 64 48" aria-hidden="true"><path d="M7 39V27C7 12 18 4 33 4H43V0L63 16 43 33V26H33C24 26 19 30 19 39Z" fill="currentColor"/></svg></button>'
        : ` <button class="end" data-detail="end">End turn ${icon('end')}</button>`;
    return `
        ${timerProgress}
        ${timeline(timerHud)} ${eventStrip()} ${facingControl()}
        ${v7 ? '' : '<button class="utility forfeit" data-detail="forfeit" aria-label="Forfeit" title="Forfeit">' + icon('flag') + '</button>'}
        ${v7 ? '<div class="v7-stats-slot">' + stats() + '</div>' : ''}
        <div class="utilities">
            <button class="utility" data-detail="menu" aria-label="Menu" title="Menu">${icon('menu')}</button>
            <button class="utility chat" data-detail="chat" aria-label="Chat" title="Chat">${icon('chat')}</button>
        </div>
        ${hand || timerHud ? '' : clock}
        ${hand ? stats() : ''}
        <div class="dock">
            ${verticalScroll ? (v7 ? '' : stats()) + verticalScrollBar() : `
                ${hand ? coachBar() : stats()}
                <button class="melee" data-detail="melee" aria-label="Melee attack"><img src="assets/melee.png" alt=""><b class="cost">5</b></button>
                ${spellBar(hand)}
                ${hand ? '' : coachBar()}`}
            <div class="turn">
                ${hand || timerHud ? '' : clock}
                ${endButton}
            </div>
        </div>`;
}

function fightScreen(id) {
    const timerHud = id === 'vertical-scroll-timer' || id === 'vertical-scroll-timer-v7';
    const verticalScroll = id === 'vertical-scroll' || timerHud;
    return `<div class="game ${id}${timerHud ? " vertical-scroll" : ""}">
        <div class="board"></div>
        ${id === 'original' ? original() : mobile(id === 'cards', verticalScroll, timerHud, id === 'vertical-scroll-timer-v7', false)}
        ${id === "original" ? "" : `
            <button class="rule-tool" type="button" aria-label="Règle" title="Règle" hidden>
                <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 5h38v38H5z" fill="#262313" stroke="#a99a60" stroke-width="2.5"/><path d="M11 37 37 11v26z" fill="#b9aa70" fill-opacity=".16" stroke="#c3b477" stroke-width="2"/><path d="M11 37h26V11" fill="none" stroke="#e0d39a" stroke-width="2.5"/><path d="M15 33l4-4m1 0 3-3m1 0 3-3m1 0 3-3" stroke="#a99a60" stroke-width="1.5"/></svg>
            </button>
            <button class="fighter-info-tool" type="button" aria-label="Informations combattants" title="Informations combattants" hidden>
                <svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="5" width="38" height="38" rx="3" fill="#302b16" stroke="#b5a15b" stroke-width="2.5"/><path d="M10 10h28v8H10z" fill="#d4bd58"/><path d="M14 34c0-6 4-9 10-9s10 3 10 9v3H14z" fill="#c6ad4f"/><circle cx="24" cy="21" r="5" fill="#d8c46e"/></svg>
            </button>
            <div class="fighter-info-overlay" aria-hidden="true">
                <div class="fighter-info blue-info" style="--x:17%;--y:35%"><b>Aelyra</b><span>80/80 PDV</span></div>
                <div class="fighter-info blue-info" style="--x:18%;--y:53%"><b>Miloza</b><span>90/90 PDV</span></div>
                <div class="fighter-info blue-info" style="--x:57%;--y:53%"><b>Zelko</b><span>70/70 PDV</span></div>
                <div class="fighter-info blue-info" style="--x:36%;--y:73%"><b>Ravka</b><span>60/60 PDV</span></div>
                <div class="fighter-info blue-info" style="--x:48%;--y:75%"><b>Sylven</b><span>65/65 PDV</span></div>
                <div class="fighter-info blue-info" style="--x:72%;--y:83%"><b>Bamboulin</b><span>130/130 PDV</span></div>
                <div class="fighter-info blue-info" style="--x:10%;--y:82%"><b>Rikiki</b><span>80/80 PDV</span></div>
                <div class="fighter-info red-info" style="--x:84%;--y:18%"><b>Miawka</b><span>80/80 PDV</span></div>
                <div class="fighter-info red-info" style="--x:79%;--y:72%"><b>Brakmar</b><span>60/60 PDV</span></div>
                <div class="fighter-info red-info" style="--x:65%;--y:27%"><b>Nyx</b><span>90/90 PDV</span></div>
                <div class="fighter-info red-info" style="--x:48%;--y:15%"><b>Flècheline</b><span>70/70 PDV</span></div>
                <div class="fighter-info red-info" style="--x:91%;--y:47%"><b>Chronos</b><span>70/70 PDV</span></div>
                <div class="fighter-info red-info" style="--x:30%;--y:18%"><b>Karnage</b><span>60/60 PDV</span></div>
                <div class="fighter-info red-info" style="--x:59%;--y:42%"><b>Feuillombre</b><span>65/65 PDV</span></div>
            </div>`}    </div>`;
}

// Live preview countdown shared by the top progress strip and end-turn control.
setInterval(() => {
    document.querySelectorAll('.vertical-scroll-timer, .vertical-scroll-timer-v7').forEach(game => {
        let remaining = Number(game.dataset.remaining || 30);
        remaining = remaining <= 1 ? 30 : remaining - 1;
        game.dataset.remaining = String(remaining);
        const label = game.querySelector('.end-icon-only .seconds');
        const progress = game.querySelector('.turn-progress span');
        if (label) label.textContent = remaining + 's';
        if (progress) progress.style.width = (remaining / 30 * 100) + '%';
        const bar = game.querySelector('.turn-progress');
        if (bar) {
            bar.classList.toggle('critical', remaining <= 10);
            bar.classList.toggle('urgent', remaining <= 5);
        }
        const endButton = game.querySelector('.end-icon-only');
        if (endButton) {
            endButton.classList.toggle('critical', remaining <= 10);
            endButton.classList.toggle('urgent', remaining <= 5);
        }
        const strip = game.querySelector('.turn-progress');
        if (strip) strip.setAttribute('aria-label', remaining + ' seconds remaining');
    });
}, 1000);


/* Touch navigation for the arena map: two-finger pan + pinch zoom. */
const boardGestures = new WeakMap();
function initBoardGestures(board) {
    if (boardGestures.has(board)) return;
    const state = { pointers: new Map(), scale: 1, x: 0, y: 0, gesture: null };
    boardGestures.set(board, state);
    const apply = () => { board.style.transform = `translate3d(${state.x}px, ${state.y}px, 0) scale(${state.scale})`; };
    const mode = () => window.fightPreviewOptions?.cameraMove || 'one';
    const makeGesture = () => {
        const pts = [...state.pointers.values()];
        if (pts.length >= 2) return {
            type: 'two', distance: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
            centerX: (pts[0].x + pts[1].x) / 2, centerY: (pts[0].y + pts[1].y) / 2,
            scale: state.scale, x: state.x, y: state.y
        };
        if (pts.length === 1 && mode() === 'one') return {
            type: 'one', centerX: pts[0].x, centerY: pts[0].y, x: state.x, y: state.y
        };
        return null;
    };
    board.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        event.preventDefault();
        board.setPointerCapture(event.pointerId);
        state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        state.gesture = makeGesture();
    });
    board.addEventListener('pointermove', event => {
        if (!state.pointers.has(event.pointerId)) return;
        event.preventDefault();
        state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        const g = state.gesture;
        if (!g) return;
        const pts = [...state.pointers.values()];
        if (g.type === 'one' && pts.length === 1 && mode() === 'one') {
            state.x = g.x + pts[0].x - g.centerX;
            state.y = g.y + pts[0].y - g.centerY;
            apply();
        } else if (g.type === 'two' && pts.length >= 2) {
            const distance = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            const centerX = (pts[0].x + pts[1].x) / 2;
            const centerY = (pts[0].y + pts[1].y) / 2;
            state.scale = Math.min(4, Math.max(1, g.scale * distance / Math.max(1, g.distance)));
            state.x = g.x + centerX - g.centerX;
            state.y = g.y + centerY - g.centerY;
            apply();
        }
    });
    const finish = event => {
        state.pointers.delete(event.pointerId);
        state.gesture = makeGesture();
    };
    board.addEventListener('pointerup', finish);
    board.addEventListener('pointercancel', finish);
    board.addEventListener('lostpointercapture', finish);
    board.addEventListener('wheel', event => {
        event.preventDefault();
        const rect = board.getBoundingClientRect();
        const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
        const next = Math.min(4, Math.max(1, state.scale * factor));
        const ratio = next / state.scale;
        const px = event.clientX - rect.left;
        const py = event.clientY - rect.top;
        state.x = px - (px - state.x) * ratio;
        state.y = py - (py - state.y) * ratio;
        state.scale = next;
        apply();
    }, { passive: false });
}
// Preview-only popovers. The match, chat and turn clock remain frozen.
function detailContent(key) {
    const [type, index] = key.split('-');
    if (type === 'spell' || type === 'coach') {
        const { id, name, ap, range, locked, image } = (type === 'spell' ? spells : specials)[index];
        const displayName = type === 'coach' ? (id === 184 ? 'Engluement' : id === 189 ? 'Célérité' : name) : name;
        return `<img src="assets/${image || 'spell-' + id + '.png'}" alt="">
            <div><small>${type === 'coach' ? 'Carte spéciale' : 'Sort'}</small>
            <strong>${displayName}</strong>${ap == null ? '' : ap + ' PA · '}${range === 'Self' ? range : range === '—' ? '' : 'Portée ' + range}
            ${locked ? '<p>' + locked + '</p>' : ''}</div>`;
    }
    if (type === 'event') {
        const { id, name, info } = events[index];
        return `<img src="assets/event-${id}.png" alt="">
            <div><small>Turn ${Number(index) + 1}</small><strong>${name}</strong>${info}</div>`;
    }
    if (type === 'menu') {
        const items = ['Abandonner combat', 'Options', 'Se déconnecter', 'Quitter', 'Aide', 'Toolbar'];
        return '<div class="game-menu"><strong>Menu</strong>' + items.map((name, i) =>
            '<button type="button" data-menu-action="' + ['abandon','options','logout','quit','help','toolbar'][i] + '">' + name + '</button>'
        ).join('') + '</div>';
    }
    if (type === 'tools') {
        const tools = {
            grid: 'Grid', layers: 'Tactical', eye: 'Visibility', info: 'Fighter info',
            height: 'Height', face: 'Facing', book: 'Rules', settings: 'Settings',
        };
        const items = Object.entries(tools).map(([key, name]) => {
            const label = icon(key) + name;
            if (key === 'face') return '<button data-face>' + label + '</button>';
            if (key === 'info') return '<button data-fighter="0">' + label + '</button>';
            return '<span>' + label + '</span>';
        });
        return '<div><strong>Toolbar</strong><div class="tool-list">' + items.join('') + '</div></div>';
    }
    const panels = {
        chat: '<div><strong>General chat</strong><p><b>Ally</b> &nbsp; Cover the bridge!</p><div class="chat-box">Message…</div></div>',
        forfeit: icon('flag') + '<div><strong>Forfeit fight?</strong><div class="confirm"><button>Cancel</button><button>Forfeit</button></div></div>',
        end: icon('end') + '<div><strong>End turn</strong>6 AP and 3 MP remaining.</div>',
        melee: '<img class="punch" src="assets/melee.png" alt=""><strong>Melee attack</strong>',
    };
    return panels[type];
}

function showFacing(control, open, direction = facing) {
    control.dataset.facing = direction;
    (control.querySelector('.directions') || document.querySelector('.moving-board .directions')).hidden = !open;
    for (const button of control.querySelectorAll('[data-face]')) {
        button.setAttribute('aria-expanded', open);
        button.setAttribute('aria-label', 'Change facing, ' + directions[direction]);
    }
    for (const arrow of (control.querySelectorAll('[data-dir]').length ? control.querySelectorAll('[data-dir]') : document.querySelectorAll('.moving-board [data-dir]'))) {
        arrow.setAttribute('aria-pressed', arrow.dataset.dir === direction);
    }
}

function setFacing(direction) {
    facing = direction;
    window.dispatchEvent(new CustomEvent('facingchange', { detail: { direction } }));
    // Keep the mobile layouts and their comparison previews on the same turn.
    document.querySelectorAll('.facing').forEach(control => showFacing(control, false));
}

// Drag relative to the finger's starting point, even when starting on the HUD.
// Returning to the center before releasing cancels the change.
function startFacingDrag(start) {
    const handle = start.target.closest('.facing [data-face]');
    if (!handle || !start.isPrimary || start.button !== 0) return;
    const control = handle.closest('.facing');
    const container = start.currentTarget;
    let dragged = false;
    let preview;
    handle.setPointerCapture(start.pointerId);
    handle.onpointermove = event => {
        const dx = event.clientX - start.clientX;
        const dy = event.clientY - start.clientY;
        const next = Math.hypot(dx, dy) < 14 ? null : (dy < 0 ? 'n' : 's') + (dx < 0 ? 'w' : 'e');
        if ((!dragged && !next) || next === preview) return;
        if (!dragged) closeDetail(container);
        dragged = true;
        preview = next;
        showFacing(control, true, preview || facing);
    };
    handle.onpointerup = () => {
        if (dragged) setFacing(preview || facing);
    };
    handle.onlostpointercapture = () => {
        if (dragged) showFacing(control, false);
        handle.onpointermove = handle.onpointerup = handle.onlostpointercapture = null;
    };
    // Pointer capture can deliver a click after release. Only taps should toggle the picker.
    handle.onclick = event => {
        if (dragged && event.detail) event.stopPropagation();
    };
}

function closeDetail(container) {
    container.querySelector('.detail')?.remove();
    container.querySelector('.selected')?.classList.remove('selected');
    const control = container.querySelector('.facing');
    if (control) showFacing(control, false);
}

function inspectFight(event) {
    const menuAction = event.target.closest('[data-menu-action]');
    if (menuAction) {
        const action = menuAction.dataset.menuAction;
        const container = event.currentTarget;
        if (action === 'toolbar') {
            closeDetail(container);
            const detail = document.createElement('div');
            detail.className = 'detail';
            detail.innerHTML = detailContent('tools') + '<button aria-label="Close">' + icon('close') + '</button>';
            container.querySelector('.game').append(detail);
        } else if (action === 'options') {
            document.querySelector('#general-options')?.click();
            closeDetail(container);
        } else {
            const labels = { abandon: 'Abandonner combat', logout: 'Se déconnecter', quit: 'Quitter', help: 'Aide' };
            const detail = menuAction.closest('.detail');
            detail.innerHTML = '<div><strong>' + labels[action] + '</strong><p>Action de démonstration.</p></div><button aria-label="Close">' + icon('close') + '</button>';
        }
        return;
    }
    const opener = event.target.closest('[data-fighter]');
    if (opener) {
        const container = event.currentTarget;
        closeDetail(container);
        const page = event.target.closest('[data-buffs]') ? 'Buffs' : 'Stats';
        const returnFocus = opener.isConnected ? opener : container.querySelector('[data-detail="tools"]');
        openCoach(container, Number(opener.dataset.fighter), page, returnFocus);
        return;
    }
    const control = event.currentTarget.querySelector('.facing');
    const direction = event.target.closest('[data-dir]');
    if (direction) {
        setFacing(direction.dataset.dir);
        control.querySelector('.facing-trigger').focus({ preventScroll: true });
        return;
    }
    if (event.target.closest('[data-face]')) {
        const directions = control.querySelector('.directions') || document.querySelector('.moving-board .directions');
        const open = directions.hidden;
        closeDetail(event.currentTarget);
        showFacing(control, open);
        if (open && !event.detail) control.querySelector('[aria-pressed=true]').focus();
        return;
    }
    const button = event.target.closest('[data-detail]');
    const selected = button?.classList.contains('selected');
    closeDetail(event.currentTarget);
    if (!button || selected) return;
    button.classList.add('selected');
    const detail = document.createElement('div');
    detail.className = 'detail';
    detail.setAttribute('role', 'status');
    detail.innerHTML = detailContent(button.dataset.detail)
        + '<button aria-label="Close">' + icon('close') + '</button>';
    button.closest('.game').append(detail);
}
