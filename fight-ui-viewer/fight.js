// The same turn is shown in all views. IDs match game/contents/gui.
const spells = [
    { id: 126, name: 'Karcham', ap: 4, range: '1' },
    { id: 132, name: 'Chamrak', ap: 2, range: '1–4', locked: 'Carry an ally first.' },
    { id: 129, name: 'Pandatak', ap: 5, range: '2–5' },
    { id: 407, name: 'Boozer', ap: 2, range: 'Self' },
    { id: 131, name: 'Alcoholic Breath', ap: 3, range: '1', locked: 'Cast Boozer first.' },
    { id: 130, name: 'Stabilization', ap: 1, range: '0–1' },
];
const coach = [
    { id: 184, name: 'Paralysis', ap: 1, range: '0–8' },
    { id: 189, name: 'Dazzling Zipper', ap: 1, range: '0–8' },
];
const events = [
    { id: 7, name: 'Goddess Cra', info: 'Cras gain +1 range and +25% critical chance this turn.' },
    { id: 3, name: 'Goddess Sacrier', info: 'Sacriers gain 2 MP and +10% damage for one turn.' },
    { id: 20, name: 'Bifidous Activous', info: 'All fighters gain 30% resistance to all elements for one turn.' },
];
const directions = { nw: 'Northwest', ne: 'Northeast', sw: 'Southwest', se: 'Southeast' };
let facing = 'sw';

const paths = {
    chevron: '<path d="m5 9 7 7 7-7"/>',
    flag: '<path d="M5 22V4m0 1c5-6 8 4 15-1v11c-7 5-10-5-15 1z"/>',
    chat: '<path d="M21 13a5 5 0 0 1-5 5h-5l-6 4v-5a5 5 0 0 1-3-4V8a5 5 0 0 1 5-5h9a5 5 0 0 1 5 5z"/><path d="M7 9h9m-9 4h5"/>',
    tools: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>',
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
    const blue = [
        { index: 0, breed: 12, name: 'Pandawa' },
        { index: 1, breed: 4, name: 'Sram' },
        { index: 2, breed: 6, name: 'Ecaflip' },
        { index: 0, breed: 7, name: 'Eniripsa' },
    ];
    const red = [
        { index: 3, breed: 9, name: 'Cra' },
        { index: 4, breed: 11, name: 'Sacrier' },
        { index: 1, breed: 13, name: 'Rogue' },
        { index: 2, breed: 1, name: 'Feca' },
        { index: 4, breed: 5, name: 'Xelor' },
    ];
    const fighterButton = (fighter, side) => {
        const { index, breed, name } = fighter;
        const spriteIndex = (breed - 1) * 2;
        const x = (spriteIndex % 7) / 6 * 100;
        const y = Math.floor(spriteIndex / 7) / 3 * 100;
        const art = timerHud
            ? `<span class="timeline-avatar" aria-hidden="true" style="background-position:${x}% ${y}%"></span>`
            : portraitOf(roster[index]);
        return `<button class="fighter ${side}" data-fighter="${index}" title="Inspect ${name}"
                aria-label="${side === 'red' ? 'Red team, ' : 'Blue team, '}${name}">
            ${art}
        </button>`;
    };
    return `<div class="timeline" aria-label="Turn order">
        ${blue.map(fighter => fighterButton(fighter, 'blue')).join('')}
        <span class="turn-marker" role="img" aria-label="Turn 3 begins"><span class="turn-marker-arrow">↪</span><b>3</b></span>
        ${red.map(fighter => fighterButton(fighter, 'red')).join('')}
    </div>`;
}
let isoMove = { col: 2, row: 2, pm: 3, turn: 1 };
const isoBlocked = new Set(['4,1','4,2','4,3','3,4']);
const isoEnemies = new Map([['6,1','C'],['6,3','S'],['5,5','E']]);

function isoReachable() {
    const found = new Map();
    for(let row=0;row<7;row++) for(let col=0;col<8;col++) {
        const key=col+','+row, distance=Math.abs(col-isoMove.col)+Math.abs(row-isoMove.row);
        if(distance<=isoMove.pm && !isoBlocked.has(key) && !isoEnemies.has(key)) found.set(key,distance);
    }
    return found;
}
function isoBoard() {
    const reach=isoReachable(), tiles=[];
    for(let row=0;row<7;row++) for(let col=0;col<8;col++) {
        const key=col+','+row, active=col===isoMove.col&&row===isoMove.row;
        const enemy=isoEnemies.get(key), blocked=isoBlocked.has(key), cost=reach.get(key);
        const cls=['iso-tile',cost!==undefined?'can-move':'',active?'active-tile':'',enemy?'occupied':'',blocked?'blocked':''].filter(Boolean).join(' ');
        let token=active?'<span class="iso-panda"><b></b></span>':enemy?'<span class="iso-enemy">'+enemy+'</span>':blocked?'<span class="iso-rock"></span>':'';
        tiles.push('<button class="'+cls+'" data-iso="'+key+'" '+(cost===undefined||active?'disabled':'')+' aria-label="'+(active?'Active Pandawa':enemy?'Enemy occupied':blocked?'Obstacle':cost!==undefined?'Move here, '+cost+' PM':'Out of reach')+'">'+token+(cost!==undefined&&!active?'<small>'+cost+'</small>':'')+'</button>');
    }
    return '<div class="iso-scene"><div class="iso-status"><span><b>PANDAWA</b><small>ACTIVE FIGHTER</small></span><strong>'+isoMove.pm+' <small>PM</small></strong></div><div class="iso-grid">'+tiles.join('')+'</div><div class="iso-legend"><span><i></i>Move available</span><span><i></i>Occupied / blocked</span></div><div class="iso-message">Tap a highlighted tile to move</div></div>';
}
function isoMoveTo(game,key) {
    const cost=isoReachable().get(key);
    if(cost===undefined||cost===0) return;
    const [col,row]=key.split(',').map(Number);
    isoMove.col=col; isoMove.row=row; isoMove.pm-=cost;
    game.querySelector('.iso-scene').outerHTML=isoBoard();
    const mp=game.querySelector('.stats .mp');
    if(mp) mp.innerHTML=icon('boot')+isoMove.pm;
    game.querySelector('.iso-message').textContent=isoMove.pm?'Moved '+cost+' PM · '+isoMove.pm+' PM remaining':'No PM remaining · End turn to refresh';
}
function isoEndTurn(game) {
    isoMove.turn++;
    isoMove.col=2; isoMove.row=2; isoMove.pm=3;
    game.querySelector('.iso-scene').outerHTML=isoBoard();
    const mp=game.querySelector('.stats .mp');
    if(mp) mp.innerHTML=icon('boot')+'3';
    const hint=game.querySelector('.iso-message');
    if(hint) hint.textContent='Turn '+isoMove.turn+' · Pandawa has 3 PM';
    const marker=game.querySelector('.turn-marker b');
    if(marker) marker.textContent=isoMove.turn;
    const seconds=game.querySelector('.end-icon-only .seconds');
    if(seconds) seconds.textContent='30s';
    game.dataset.remaining='30';
    const progress=game.querySelector('.turn-progress span');
    if(progress) progress.style.width='100%';
    game.querySelector('.turn-progress')?.classList.remove('critical');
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
        <span class="hp" aria-label="75 HP">${icon('heart')}75</span>
        <span class="ap" aria-label="6 AP">${icon('star')}6</span>
        <span class="mp" aria-label="3 MP">${icon('boot')}3</span>
    </button>`;
}

function spellBar(hand) {
    return `<div class="spells" aria-label="Fighter spells">
        ${spells.map(({ id, name, ap, locked }, i) => `
            <button class="spell${locked ? ' locked' : ''}" data-detail="spell-${i}"
                    aria-label="${name}, ${ap} AP${locked ? ', unavailable' : ''}">
                <img src="assets/${hand ? 'spell' : 'icon'}-${id}.png" alt="">
                ${hand ? '<strong>' + name + '</strong>' : ''}
                <b class="cost">${ap}</b>
                ${locked ? icon('lock') : ''}
            </button>`).join('')}
    </div>`;
}

function coachBar() {
    return `<div class="coach" aria-label="Coach spells">
        <button class="open-coach" data-fighter="0" data-buffs aria-label="Coach, view active buffs" title="View buffs">
            <span>Coach ${icon('chevron')}</span>
        </button>
        ${coach.map(({ id, name, ap }, i) => `
            <button class="coach-card" data-detail="coach-${i}" aria-label="${name}, ${ap} AP">
                <img src="assets/spell-${id}.png" alt="">
                <b class="cost">${ap}</b>
            </button>`).join('')}
    </div>`;
}

function verticalScrollBar() {
    const coachNames = ['Engluement', 'Célérité'];
    return `<div class="vertical-rail" aria-label="Combat actions, scroll to see all nine">
        ${spells.map(({ id, name, ap, locked }, i) => `
            <button class="spell${locked ? ' locked' : ''}" data-detail="spell-${i}"
                    aria-label="${name}, ${ap} AP${locked ? ', unavailable' : ''}" title="${name}">
                <img src="assets/icon-${id}.png" alt="">
                <b class="cost">${ap}</b>
                ${locked ? icon('lock') : ''}
            </button>`).join('')}
        <button class="melee" data-detail="melee" aria-label="Corps à corps" title="Corps à corps">
            <img src="assets/melee.png" alt="">
        </button>
        ${coach.map(({ id, ap }, i) => `
            <button class="coach-card" data-detail="coach-${i}" aria-label="${coachNames[i]}, ${ap} AP" title="${coachNames[i]}">
                <img src="assets/spell-${id}.png" alt="">
                <b class="cost">${ap}</b>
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

function mobile(hand, verticalScroll = false, timerHud = false, movementHud = false) {
    const clock = `<div class="clock"><span>Turn 1</span><strong>${icon('time')}27s</strong></div>`;
    const timerProgress = timerHud ? '<div class="turn-progress" role="img" aria-label="30 seconds remaining"><span></span></div>' : '';
    const endButton = timerHud
        ? '<button class="end end-icon-only" data-detail="end" aria-label="End turn"><span class="seconds">30s</span><svg viewBox="0 0 64 48" aria-hidden="true"><path d="M7 39V27C7 12 18 4 33 4H43V0L63 16 43 33V26H33C24 26 19 30 19 39Z" fill="currentColor"/></svg></button>'
        : ` <button class="end" data-detail="end">End turn ${icon('end')}</button>`;
    return `
        ${timerProgress}
        ${timeline(timerHud)} ${eventStrip()} ${facingControl()}
        <button class="utility forfeit" data-detail="forfeit" aria-label="Forfeit" title="Forfeit">${icon('flag')}</button>
        <div class="utilities">
            <button class="utility" data-detail="tools" aria-label="Toolbar" title="Toolbar">${icon('tools')}</button>
            <button class="utility chat" data-detail="chat" aria-label="Chat" title="Chat">${icon('chat')}</button>
        </div>
        ${hand || timerHud ? '' : clock}
        ${hand ? stats() : ''}
        <div class="dock">
            ${verticalScroll ? stats() + verticalScrollBar() : `
                ${hand ? coachBar() : stats()}
                <button class="melee" data-detail="melee" aria-label="Melee attack"><img src="assets/melee.png" alt=""></button>
                ${spellBar(hand)}
                ${hand ? '' : coachBar()}`}
            <div class="turn">
                ${hand || timerHud ? '' : clock}
                ${endButton}
            </div>
        </div>`;
}

function fightScreen(id) {
    if (id === 'iso-only') return isoOnlyScreen();
    const movementHud = id === 'vertical-scroll-iso';
    const timerHud = id === 'vertical-scroll-timer' || movementHud;
    const verticalScroll = id === 'vertical-scroll' || timerHud;
    isoMove = { col: 2, row: 2, pm: 3, turn: 1 };
    return `<div class="game ${timerHud ? 'vertical-scroll-timer' : id} ${movementHud ? 'vertical-scroll-iso' : ''}">
        <div class="board">${movementHud ? isoBoard() : ''}</div>
        ${id === 'original' ? original() : mobile(id === 'cards', verticalScroll, timerHud)}
    </div>`;
}


function isoOnlyScreen() {
    const cols = 9, rows = 8, tiles = [];
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        const panda = col === 4 && row === 4;
        const centerX = (col - row + rows - 1) / (cols + rows - 2) * 100;
        const centerY = (col + row) / (cols + rows - 2) * 100;
        const left = centerX - 100 / (cols + rows - 2);
        const top = centerY - 100 / (cols + rows - 2);
        tiles.push('<div class="iso8-tile' + (panda ? ' has-panda' : '') +
            '" style="left:' + left + '%;top:' + top + '%">' +
            (panda ? '<div class="iso8-panda"><span class="ear left"></span><span class="ear right"></span><span class="head"><i></i><b></b></span><span class="body"></span></div>' : '') +
            '</div>');
    }
    return '<div class="game iso8-only"><div class="iso8-ground"><div class="iso8-board">' + tiles.join('') + '</div></div></div>';
}

// Live preview countdown shared by the top progress strip and end-turn control.
setInterval(() => {
    document.querySelectorAll('.vertical-scroll-timer').forEach(game => {
        let remaining = Number(game.dataset.remaining || 30);
        remaining = remaining <= 1 ? 30 : remaining - 1;
        game.dataset.remaining = String(remaining);
        const label = game.querySelector('.end-icon-only .seconds');
        const progress = game.querySelector('.turn-progress span');
        if (label) label.textContent = remaining + 's';
        if (progress) progress.style.width = (remaining / 30 * 100) + '%';
        const bar = game.querySelector('.turn-progress');
        if (bar) bar.classList.toggle('critical', remaining <= 10);
        const strip = game.querySelector('.turn-progress');
        if (strip) strip.setAttribute('aria-label', remaining + ' seconds remaining');
    });
}, 1000);

// Preview-only popovers. The match, chat and turn clock remain frozen.
function detailContent(key) {
    const [type, index] = key.split('-');
    if (type === 'spell' || type === 'coach') {
        const { id, name, ap, range, locked } = (type === 'spell' ? spells : coach)[index];
        const displayName = type === 'coach' ? (id === 184 ? 'Engluement' : id === 189 ? 'Célérité' : name) : name;
        return `<img src="assets/spell-${id}.png" alt="">
            <div><small>${type === 'coach' ? 'Coach spell' : 'Fighter spell'}</small>
            <strong>${displayName}</strong>${ap} AP · ${range === 'Self' ? range : 'Range ' + range}
            ${locked ? '<p>' + locked + '</p>' : ''}</div>`;
    }
    if (type === 'event') {
        const { id, name, info } = events[index];
        return `<img src="assets/event-${id}.png" alt="">
            <div><small>Turn ${Number(index) + 1}</small><strong>${name}</strong>${info}</div>`;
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
    control.querySelector('.directions').hidden = !open;
    for (const button of control.querySelectorAll('[data-face]')) {
        button.setAttribute('aria-expanded', open);
        button.setAttribute('aria-label', 'Change facing, ' + directions[direction]);
    }
    for (const arrow of control.querySelectorAll('[data-dir]')) {
        arrow.setAttribute('aria-pressed', arrow.dataset.dir === direction);
    }
}

function setFacing(direction) {
    facing = direction;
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
    const game = event.currentTarget.querySelector('.game');
    const isoTile = event.target.closest('[data-iso]');
    if (isoTile && !isoTile.disabled) { isoMoveTo(game, isoTile.dataset.iso); return; }
    if (event.target.closest('.end-icon-only') && game.classList.contains('vertical-scroll-iso')) { isoEndTurn(game); return; }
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
        const open = control.querySelector('.directions').hidden;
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
