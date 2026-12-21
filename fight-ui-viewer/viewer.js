const fightLayouts = [
    { id: 'original', name: 'Original', caption: 'The desktop HUD scaled to fit a phone.' },
    { id: 'touch', name: 'Touch layout', caption: 'Larger spells and an End turn button by your right thumb.' },
    { id: 'cards', name: 'Card hand', caption: 'Each card shows the spell name and AP cost.' },
    { id: 'vertical', name: 'Vertical', caption: 'Six spells line the right edge, with coach spells and melee beside them.' },
    { id: 'vertical-scroll', name: 'Vertical scroll', caption: 'Six spells, melee and two coach cards in a scrollable right-side rail.' },
    { id: 'vertical-scroll-timer', name: 'Vertical scroll + timer', caption: 'Vertical spell rail, orange end-turn arrow and dual turn timer.' },
    { id: 'vertical-scroll-timer-v7', name: 'V7 · Vertical stats', caption: 'V6 duplicated: no forfeit button, vertical HP/AP/MP under the Panda.' },
    { id: 'v7-tactical', name: 'v7_Tactical', caption: 'V7 HUD with isometric tactical grid, movement and facing controls.' },
];

const teamLayouts = [
    { id: 'legacy-team', name: 'Original', caption: 'The desktop Elite dialog fitted to a phone. Reference image only.' },
    { id: 'lineup', name: 'Lineup', caption: 'Tap a fighter to equip or edit. Tap the team name to switch teams.' },
    { id: 'tiles', name: 'Grid', caption: 'Two rows leave room to compare spells and equipment across all six fighters.' },
    { id: 'focus', name: 'Split view', caption: 'Select a fighter on the left to inspect their stats and loadout on the right.' },
];

const movingState = { row: 8, col: 8, pm: 3, preview: null };
const movingObstacles = new Set(['3,4','3,5','4,4','5,12','6,12','11,3','12,3','12,4','10,10','10,11','11,10','14,13']);
// Camera state survives the Moving screen redraws caused by previewing or confirming a move.
const movingCamera = { scale: 1, x: 0, y: 0 };
let movingCharacterScale = 0.4;
let movingCharacterOffsetX = 1;
let movingCharacterOffsetY = 5;
window.movingFacing = 'sw';

function movingCharacter(x, y, ghost = false) {
    return `<g class="iso-character${ghost ? ' iso-character-ghost' : ''}" transform="translate(${x + movingCharacterOffsetX} ${y - 22 + movingCharacterOffsetY})">
        ${ghost ? '' : '<g aria-hidden="true" transform="translate(0 -48) scale(.25)"><g class="panda-marker-arrow"><path d="M0 -91 L-9 -103 L-3 -103 L-3 -119 L3 -119 L3 -103 L9 -103 Z" fill="#16bfff" stroke="#d7f7ff" stroke-width="1.8" stroke-linejoin="round"/></g></g>'}
        <image class="iso-character-sprite" href="assets/Panda_combat.png" x="-30" y="-52" width="60" height="74" preserveAspectRatio="xMidYMax meet"/>
    </g>`;
}

function applyMovingCharacterOptions(root = document) {
    root.querySelectorAll('.iso-character-sprite').forEach(sprite => {
        sprite.setAttribute('width', String(60 * movingCharacterScale));
        sprite.setAttribute('height', String(74 * movingCharacterScale));
        sprite.setAttribute('x', String(-30 * movingCharacterScale));
        sprite.setAttribute('y', String(22 - 74 * movingCharacterScale));
    });
    const board = root.querySelector('.moving-board');
    const facingMap = root.querySelector('.facing-map');
    const character = root.querySelector('.iso-character');
    if (board && facingMap && character && facingMap.parentElement !== board) {
        board.appendChild(facingMap);
    }
    if (board && facingMap && character) {
        const matrix = character.transform.baseVal.consolidate()?.matrix;
        const svg = board.querySelector('.iso-grid');
        if (matrix && svg) {
            // Convert the panda's tile anchor all the way to board pixels. This includes
            // SVG letterboxing and the moving-world camera pan/zoom, avoiding drift.
            const point = svg.createSVGPoint();
            // The sprite offsets are purely visual. Anchor Facing to the un-offset
            // logical tile center so changing the panda artwork never moves the arrows.
            point.x = matrix.e - movingCharacterOffsetX;
            point.y = matrix.f + 22 - movingCharacterOffsetY;
            const screenPoint = point.matrixTransform(svg.getScreenCTM());
            const boardRect = board.getBoundingClientRect();
            facingMap.style.left = (screenPoint.x - boardRect.left) + 'px';
            facingMap.style.top = (screenPoint.y - boardRect.top) + 'px';
            // Facing is a sibling of the zoomed world, so do not apply inverse zoom.
            facingMap.style.transform = 'translate(-50%, -50%)';
        }
    }
}
window.addEventListener('facingchange', event => {
    window.movingFacing = event.detail.direction;
    applyMovingCharacterOptions(display);
});

function movingV2Screen() {
    // Reuse the exact V7 fight HUD, replacing only its arena background with the Moving board.
    const hud = fightScreen('vertical-scroll-timer-v7');
    const board = movingScreen()
        .replace(/<span class="movement-points">[\s\S]*?<\/span>/, '')
        .replace(/<button class="moving-pass[\s\S]*?<\/button>/, '');
    return hud.replace('<div class="board"></div>', '<div class="board moving-v2-background"></div>' + board)
        .replace('class="game vertical-scroll-timer-v7 vertical-scroll"', 'class="game vertical-scroll-timer-v7 vertical-scroll moving-v2-game"');
}

function movingScreen() {
    const halfW = 17.5;
    const halfH = halfW * Math.tan(Math.PI / 6);
    const originX = 300;
    const originY = 20;
    const { row: currentRow, col: currentCol, pm, preview } = movingState;
    const lines = [];
    const tiles = [];
    const previewPath = [];

    for (let i = 0; i <= 17; i++) {
        lines.push(`<path d="M ${originX + i * halfW} ${originY + i * halfH} L ${originX + (i - 17) * halfW} ${originY + (i + 17) * halfH}"/>`);
        lines.push(`<path d="M ${originX - i * halfW} ${originY + i * halfH} L ${originX + (17 - i) * halfW} ${originY + (17 + i) * halfH}"/>`);
    }


    // Breadth-first search computes legal movement paths around impassable holes.
    const findPath = (targetRow, targetCol) => {
        const queue = [{ row: currentRow, col: currentCol, path: [] }];
        const visited = new Set([currentRow + ',' + currentCol]);
        const directions = [[-1,0],[1,0],[0,-1],[0,1]];
        while (queue.length) {
            const node = queue.shift();
            if (node.row === targetRow && node.col === targetCol) return node.path;
            for (const [dr, dc] of directions) {
                const row = node.row + dr, col = node.col + dc, key = row + ',' + col;
                if (row < 0 || row >= 17 || col < 0 || col >= 17 || visited.has(key) || movingObstacles.has(key)) continue;
                visited.add(key);
                queue.push({ row, col, path: node.path.concat([{ row, col }]) });
            }
        }
        return null;
    };
    for (let row = 0; row < 17; row++) {
        for (let col = 0; col < 17; col++) {
            const x = originX + (col - row) * halfW;
            const y = originY + (col + row) * halfH;
            const key = row + ',' + col;
            const hole = movingObstacles.has(key);
            const path = hole ? null : findPath(row, col);
            const reachable = !!path && path.length <= pm;
            const selected = preview && preview.row === row && preview.col === col;
            const checker = (row + col) % 2 === 0 ? ' checker-a' : ' checker-b';
            tiles.push(`<path class="iso-tile-hit${checker}${reachable ? ' is-reachable' : ''}${hole ? ' is-hole' : ''}${selected ? ' is-selected' : ''}" data-row="${row}" data-col="${col}" d="M ${x} ${y} l ${halfW} ${halfH} l -${halfW} ${halfH} l -${halfW} -${halfH} Z"/>`);
            if (hole) {
                // Empty cells occupy the full standard tile footprint.
                tiles.push(`<path class="iso-hole" d="M ${x} ${y} l ${halfW} ${halfH} l -${halfW} ${halfH} l -${halfW} -${halfH} Z"/>`);
            }
        }
    }
    if (preview) {
        const route = findPath(preview.row, preview.col) || [];
        route.forEach(cell => {
            const x = originX + (cell.col - cell.row) * halfW;
            const y = originY + (cell.col + cell.row) * halfH;
            previewPath.push(`<path class="iso-route-tile" d="M ${x} ${y} l ${halfW} ${halfH} l -${halfW} ${halfH} l -${halfW} -${halfH} Z"/>`);
        });
    }
    const charX = originX + (currentCol - currentRow) * halfW;
    const charY = originY + (currentCol + currentRow) * halfH + halfH;
    const ghostX = preview ? originX + (preview.col - preview.row) * halfW : 0;
    const ghostY = preview ? originY + (preview.col + preview.row) * halfH + halfH : 0;

    return `<div class="moving-board" aria-label="Isometric grid, 17 by 17 with impassable holes. Click a reachable tile once to preview, twice to move.">
        <div class="moving-world">
        <svg class="iso-grid" viewBox="0 0 600 386" preserveAspectRatio="xMidYMid meet" role="img" aria-label="17 by 17 isometric grid with orthogonal movement">
            <path class="iso-diamond" d="M 300 20 L 597.5 191.75 L 300 363.5 L 2.5 191.75 Z"/>
            <g class="iso-tiles">${tiles.join('')}</g>
            <g class="iso-route">${previewPath.join('')}</g>
            <g class="iso-lines">${lines.join('')}</g>
            ${movingCharacter(charX, charY)}
            ${preview ? movingCharacter(ghostX, ghostY, true) : ''}
        </svg>
        </div>
        <span class="movement-points">${pm} PM</span>
        <button class="moving-pass end end-icon-only" type="button" aria-label="Passer et récupérer 3 PM" title="Passer">
            <svg viewBox="0 0 64 48" aria-hidden="true"><path d="M7 39V27C7 12 18 4 33 4H43V0L63 16 43 33V26H33C24 26 19 30 19 39Z" fill="currentColor"/></svg>
            <span>Passer</span>
        </button>
    </div>`;
}

let layouts, renderScreen;
const picker = document.querySelector('.device-picker select');
const strip = document.querySelector('nav');
const viewer = document.querySelector('#viewer');
const compare = document.querySelector('#compare');
const display = document.querySelector('#display');
let active = 0;
const apOptions = { show: true, icon: 'circle', position: 'bottom-right', greyBrightness: 48 };
const fightOptions = { endColor: '#b8e85a', blueCount: 4, redCount: 5, showRule: true, showFighterInfo: true, backgroundOpacity: 50, spellCount: 6, specialCount: 2 };
function refreshAPOptions() {
    document.querySelectorAll('.game').forEach(game => {
        if (game.classList.contains('original')) return;
        game.classList.toggle('ap-hidden', !apOptions.show);
        game.classList.toggle('ap-star', apOptions.icon === 'star');
        game.style.setProperty('--disabled-brightness', apOptions.greyBrightness / 100);
        game.style.setProperty('--end-button-color', fightOptions.endColor);
        game.style.setProperty('--button-bg-opacity', fightOptions.backgroundOpacity / 100);
        const rule = game.querySelector('.rule-tool');
        if (rule) rule.hidden = !fightOptions.showRule;
        const infoTool = game.querySelector('.fighter-info-tool');
        if (infoTool) infoTool.hidden = !fightOptions.showFighterInfo;
        const infoLabels = game.querySelectorAll('.fighter-info-overlay .fighter-info');
        let blueIndex = 0, redIndex = 0;
        infoLabels.forEach(label => {
            if (label.classList.contains('blue-info')) {
                label.hidden = blueIndex >= fightOptions.blueCount;
                blueIndex++;
            } else if (label.classList.contains('red-info')) {
                label.hidden = redIndex >= fightOptions.redCount;
                redIndex++;
            }
        });
        for (const pos of ['top-left','top-right','bottom-left','bottom-right']) game.classList.toggle('ap-' + pos, apOptions.position === pos);
    });
}


// Start touch previews close to 1:1 when expanded, while keeping the manual size picker.
if (location.hash === '#teams' && matchMedia('(pointer: coarse)').matches) {
    const width = Math.max(innerWidth, innerHeight);
    const nearest = [...picker.options].sort((a, b) =>
        Math.abs(parseInt(a.value) - width) - Math.abs(parseInt(b.value) - width));
    picker.value = nearest[0].value;
}

// Keep the HUD in phone CSS pixels even when the viewer is zoomed or showing thumbnails.
function scaleDisplay(element) {
    const [width, height] = picker.value.split('x').map(Number);
    const game = element.firstElementChild;
    game.style.width = width + 'px';
    game.style.height = height + 'px';
    game.style.transform = 'scale(' + element.getBoundingClientRect().width / width + ')';
    game.style.setProperty('--legacy-scale', (width - 42) / 1507);
}

const observer = new ResizeObserver(entries => {
    for (const { target } of entries) scaleDisplay(target);
});

function setSize() {
    const [width, height] = picker.value.split('x').map(Number);
    document.documentElement.style.setProperty('--ratio', width + ' / ' + height);
    document.documentElement.style.setProperty('--ratio-value', String(width / height));
    document.querySelectorAll('.display').forEach(scaleDisplay);
}

function showComparison(open) {
    if (open) display.querySelector('.coach-overlay .dismiss')?.click();
    viewer.classList.toggle('comparing', open);
    compare.setAttribute('aria-pressed', open);
    document.querySelector('#expand').hidden = open;
    window.scrollTo(0, 0);
}

function fitV7DeityCards(root = document) {
    root.querySelectorAll('.vertical-scroll-timer-v7').forEach(game => {
        const timeline = game.querySelector('.timeline');
        const events = game.querySelector('.events');
        if (!timeline || !events) return;
        const overlaps = timeline.getBoundingClientRect().right + 8 >= events.getBoundingClientRect().left;
        events.style.top = overlaps ? (timeline.offsetTop + timeline.offsetHeight + 8) + 'px' : '';
        events.style.bottom = '';
    });
}

function choose(index) {
    active = (index + layouts.length) % layouts.length;
    const layout = layouts[active];
    if (viewer.classList.contains('comparing')) showComparison(false);
    strip.querySelectorAll('.label').forEach((button, i) => button.setAttribute('aria-pressed', i === active));
    display.innerHTML = renderScreen(layout.id);
    display.setAttribute('aria-label', layout.name + (layouts === teamLayouts ? ' team builder' : ' fight screen'));
    document.querySelector('#caption').textContent = layout.caption;
    scaleDisplay(display);
    fitV7DeityCards(display);
    refreshAPOptions();
    applyMovingCharacterOptions(display);
    if (display.querySelector('.moving-board')) initMovingGestures();
}

function showScreen() {
    const teams = location.hash === '#teams';
    const moving = false;
    layouts = teams ? teamLayouts : fightLayouts;
    renderScreen = teams ? teamBuilder.screen : (id) => id === 'v7-tactical' ? movingV2Screen() : fightScreen(id);
    document.body.classList.toggle('team-mode', teams);
    document.body.classList.toggle('moving-mode', false);
    document.title = (moving ? 'Moving' : teams ? 'Elite teams' : 'Fight UI') + ' · Mobile preview';
    for (const link of document.querySelectorAll('.screens a')) {
        link.setAttribute('aria-current', link.hash === (moving ? '#moving' : teams ? '#teams' : '#fights') ? 'page' : 'false');
    }
    const comparing = viewer.classList.contains('comparing');
    strip.querySelectorAll('.display').forEach(element => observer.unobserve(element));
    strip.replaceChildren();
    layouts.forEach(({ id, name, caption }, i) => {
        const item = document.createElement('div');
        item.className = 'choice';
        item.innerHTML = `
            <div class="display" inert aria-hidden="true">${renderScreen(id)}</div>
            <button class="label"><span class="index">0${i + 1}</span>${name}</button>
            <p>${caption}</p>`;
        item.querySelector('.label').onclick = () => choose(i);
        strip.append(item);
        observer.observe(item.querySelector('.display'));
    });
    const defaultIndex = teams ? 1 : layouts.findIndex(layout => layout.id === 'v7-tactical');
    choose(defaultIndex >= 0 ? defaultIndex : 0);
    setSize();
    if (comparing) showComparison(true);
}

function expand(on) {
    document.body.classList.toggle('expanded', on);

    if (on) {
        // Request native browser fullscreen directly from the user's click.
        // Keep the v1.10.53 CSS sizing as the layout fallback and viewport geometry.
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(error => {
                console.warn('Native fullscreen was denied; keeping the expanded preview.', error);
            });
        }
        requestAnimationFrame(() => {
            scaleDisplay(display);
            fitV7DeityCards(display);
            if (display.querySelector('.moving-board')) initMovingGestures();
        });
    } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(error => {
            console.warn('Could not exit native fullscreen.', error);
        });
    }
}

document.addEventListener('fullscreenchange', () => {
    const active = !!document.fullscreenElement;
    document.body.classList.toggle('expanded', active);
    requestAnimationFrame(() => {
        scaleDisplay(display);
        fitV7DeityCards(display);
        if (display.querySelector('.moving-board')) initMovingGestures();
    });
});

picker.onchange = setSize;
compare.onclick = () => showComparison(!viewer.classList.contains('comparing'));
document.querySelector('#prev').onclick = () => choose(active - 1);
document.querySelector('#next').onclick = () => choose(active + 1);
document.querySelector('#expand').onclick = () => expand(true);
document.querySelector('#exit').onclick = () => expand(false);

document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target === picker) return;
    if (!viewer.classList.contains('comparing') && display.querySelector('.team-sheet')) {
        if (event.key === 'Escape') teamBuilder.back();
        return;
    }
    if (event.key === 'Escape') {
        const dismiss = display.querySelector('.coach-overlay .dismiss');
        if (dismiss) dismiss.click();
        else if (display.querySelector('.detail, .directions:not([hidden])')) closeDetail(display);
        else if (viewer.classList.contains('comparing')) showComparison(false);
        else expand(false);
    }
    if (event.key === 'f' && !viewer.classList.contains('comparing')) expand(!document.body.classList.contains('expanded'));
});

// Swipe navigation between layouts is intentionally disabled so touch gestures
// on the arena board remain available for pan and pinch zoom.
display.addEventListener('pointerdown', event => {
    const board = event.target.closest('.board');
    if (board) initBoardGestures(board);
    startFacingDrag(event);
});
display.addEventListener('click', event => {
    if (layouts === teamLayouts) teamBuilder.click(event);
    else if (display.querySelector('.moving-v2-game') && (event.target.closest('.iso-tile-hit') || event.target.closest('.moving-pass') || event.target.closest('.moving-v2-game .end-icon-only'))) return;
    else inspectFight(event);
});
display.addEventListener('teamchange', () => {
    strip.querySelectorAll('.display').forEach((element, index) => {
        element.innerHTML = renderScreen(layouts[index].id);
        scaleDisplay(element);
    });
});


function initMovingGestures() {
    const board = display.querySelector('.moving-board');
    const world = display.querySelector('.moving-world');
    if (!board || !world || world.dataset.gesturesReady) return;
    world.dataset.gesturesReady = 'true';
    const state = { pointers: new Map(), scale: movingCamera.scale, x: movingCamera.x, y: movingCamera.y, gesture: null, moved: false, suppressClick: false };
    const clamp = value => Math.min(3, Math.max(0.9, value));
    const clampPan = () => {
        const width = board.clientWidth, height = board.clientHeight;
        const fit = Math.min(width / 600, height / 386);
        const offsetX = (width - 600 * fit) / 2, offsetY = (height - 386 * fit) / 2;
        const margin = 24;
        const left = offsetX + 2.5 * fit, right = offsetX + 597.5 * fit;
        const top = offsetY + 20 * fit, bottom = offsetY + 363.4 * fit;
        const scaledWidth = (right - left) * state.scale, scaledHeight = (bottom - top) * state.scale;
        state.x = scaledWidth <= width - margin * 2 ? width / 2 - (left + right) * state.scale / 2
            : Math.max(width - margin - right * state.scale, Math.min(margin - left * state.scale, state.x));
        state.y = scaledHeight <= height - margin * 2 ? height / 2 - (top + bottom) * state.scale / 2
            : Math.max(height - margin - bottom * state.scale, Math.min(margin - top * state.scale, state.y));
    };
    const apply = () => {
        clampPan();
        movingCamera.scale = state.scale;
        movingCamera.x = state.x;
        movingCamera.y = state.y;
        world.style.transform = `translate3d(${state.x}px, ${state.y}px, 0) scale(${state.scale})`;
        applyMovingCharacterOptions(display);
    };
    apply();
    const makeGesture = () => {
        const pts = [...state.pointers.values()];
        if (pts.length >= 2) return {
            type: 'pinch',
            distance: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
            centerX: (pts[0].x + pts[1].x) / 2,
            centerY: (pts[0].y + pts[1].y) / 2,
            scale: state.scale, x: state.x, y: state.y
        };
        if (pts.length === 1) return { type: 'pan', x: state.x, y: state.y, startX: pts[0].x, startY: pts[0].y };
        return null;
    };
    world.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        event.preventDefault();
        world.setPointerCapture(event.pointerId);
        state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        state.gesture = makeGesture();
        state.moved = false;
    });
    world.addEventListener('pointermove', event => {
        if (!state.pointers.has(event.pointerId)) return;
        event.preventDefault();
        state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        const g = state.gesture;
        if (!g) return;
        const pts = [...state.pointers.values()];
        if (g.type === 'pan' && pts.length === 1) {
            const dx = pts[0].x - g.startX, dy = pts[0].y - g.startY;
            if (Math.abs(dx) + Math.abs(dy) > 5) state.moved = true;
            state.x = g.x + dx;
            state.y = g.y + dy;
            apply();
        } else if (g.type === 'pinch' && pts.length >= 2) {
            const distance = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            const centerX = (pts[0].x + pts[1].x) / 2;
            const centerY = (pts[0].y + pts[1].y) / 2;
            // Keep the exact point beneath the fingers fixed while scaling.
            // This makes the board move naturally with the pinch midpoint.
            const rect = board.getBoundingClientRect();
            const nextScale = clamp(g.scale * distance / Math.max(1, g.distance));
            const anchorX = (g.centerX - rect.left - g.x) / g.scale;
            const anchorY = (g.centerY - rect.top - g.y) / g.scale;
            state.x = (centerX - rect.left) - anchorX * nextScale;
            state.y = (centerY - rect.top) - anchorY * nextScale;
            state.scale = nextScale;
            state.moved = true;
            apply();
        }
    });
    const finish = event => {
        state.pointers.delete(event.pointerId);
        // Ignore only the synthetic click immediately following a drag/pinch.
        // Never leave a stale suppression flag that can eat the next deliberate tile tap.
        if (state.moved) state.suppressClickUntil = Date.now() + 250;
        state.gesture = makeGesture();
    };
    world.addEventListener('pointerup', finish);
    world.addEventListener('pointercancel', finish);
    world.addEventListener('lostpointercapture', finish);
    board.addEventListener('click', event => {
        if (Date.now() <= (state.suppressClickUntil || 0)) {
            state.suppressClickUntil = 0;
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }, true);
    world.addEventListener('wheel', event => {
        event.preventDefault();
        const rect = board.getBoundingClientRect();
        // Zoom towards the pointer, using board-local coordinates.
        const factor = Math.exp(-event.deltaY * 0.0007);
        const nextScale = clamp(state.scale * factor);
        const px = event.clientX - rect.left, py = event.clientY - rect.top;
        const anchorX = (px - state.x) / state.scale;
        const anchorY = (py - state.y) / state.scale;
        state.x = px - anchorX * nextScale;
        state.y = py - anchorY * nextScale;
        state.scale = nextScale;
        apply();
    }, { passive: false });
}

display.addEventListener('click', event => {
    if (!display.querySelector('.moving-v2-game')) return;
    if (event.target.closest('.moving-pass, .moving-v2-game .end-icon-only')) {
        movingState.pm = 3;
        movingState.preview = null;
        choose(active);
        return;
    }
    const tile = event.target.closest('.iso-tile-hit.is-reachable');
    if (!tile) return;
    const row = Number(tile.dataset.row);
    const col = Number(tile.dataset.col);
    if (row === movingState.row && col === movingState.col) {
        movingState.preview = null;
        choose(active);
        return;
    }
    const queue = [{ row: movingState.row, col: movingState.col, path: [] }];
    const seen = new Set([movingState.row + ',' + movingState.col]);
    let route = null;
    while (queue.length) {
        const node = queue.shift();
        if (node.row === row && node.col === col) { route = node.path; break; }
        for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = node.row + dr, nc = node.col + dc, key = nr + ',' + nc;
            if (nr < 0 || nr >= 17 || nc < 0 || nc >= 17 || seen.has(key) || movingObstacles.has(key)) continue;
            seen.add(key); queue.push({ row:nr, col:nc, path:node.path.concat([{row:nr,col:nc}]) });
        }
    }
    if (!route) return;
    if (movingState.preview && movingState.preview.row === row && movingState.preview.col === col) {
        const distance = route.length;
        const character = display.querySelector('.moving-board .iso-character');
        const world = display.querySelector('.moving-world');
        const start = { row: movingState.row, col: movingState.col };
        const steps = [start, ...route];
        if (!character || !world || distance === 0) return;
        movingState.preview = null;
        display.querySelectorAll('.iso-tile-hit').forEach(cell => { cell.style.pointerEvents = 'none'; });
        const halfW = 17.5, halfH = halfW * Math.tan(Math.PI / 6);
        const originX = 300, originY = 20;
        const positions = steps.map(cell => ({
            x: originX + (cell.col - cell.row) * halfW + movingCharacterOffsetX,
            y: originY + (cell.col + cell.row) * halfH + halfH - 22 + movingCharacterOffsetY
        }));
        const duration = Math.max(180, Math.min(720, distance * 145));
        const started = performance.now();
        const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
        const animate = now => {
            const progress = Math.min(1, (now - started) / duration);
            const scaled = ease(progress) * distance;
            const segment = Math.min(distance - 1, Math.floor(scaled));
            const local = progress === 1 ? 1 : scaled - segment;
            const a = positions[segment], b = positions[segment + 1];
            character.setAttribute('transform', `translate(${a.x + (b.x-a.x)*local} ${a.y + (b.y-a.y)*local})`);
            applyMovingCharacterOptions(display);
            if (progress < 1) requestAnimationFrame(animate);
            else {
                movingState.row = row;
                movingState.col = col;
                movingState.pm = Math.max(0, movingState.pm - distance);
                choose(active);
                initMovingGestures();
            }
        };
        requestAnimationFrame(animate);
    } else {
        movingState.preview = { row, col };
        choose(active);
        initMovingGestures();
    }
});
window.addEventListener('hashchange', showScreen);
window.addEventListener('resize', () => fitV7DeityCards(display));
observer.observe(display);
showScreen();


// General options affect the main preview and every comparison thumbnail.
const optionsButton = document.querySelector('#general-options');
const optionsPanel = document.querySelector('#general-options-panel');
optionsButton.onclick = () => {
    const open = optionsPanel.hidden;
    optionsPanel.hidden = !open;
    optionsButton.setAttribute('aria-expanded', String(open));
};
document.querySelector('#close-general-options').onclick = () => {
    optionsPanel.hidden = true;
    optionsButton.setAttribute('aria-expanded', 'false');
};
const characterSizeSlider = document.querySelector('#moving-character-size');
const characterSizeValue = document.querySelector('#moving-character-size-value');
if (characterSizeSlider) characterSizeSlider.oninput = event => {
    movingCharacterScale = Number(event.target.value) / 100;
    characterSizeValue.textContent = event.target.value + '%';
    applyMovingCharacterOptions(display);
};
for (const [id, axis] of [['moving-character-offset-x','x'], ['moving-character-offset-y','y']]) {
    const input = document.querySelector('#' + id);
    const value = document.querySelector('#' + id + '-value');
    if (input) input.oninput = event => {
        if (axis === 'x') movingCharacterOffsetX = Number(event.target.value);
        else movingCharacterOffsetY = Number(event.target.value);
        value.textContent = event.target.value + ' px';
        choose(active);
    };
}
const greySlider = document.querySelector('#ap-grey-brightness');
const greyValue = document.querySelector('#ap-grey-value');
greySlider.oninput = event => { apOptions.greyBrightness = Number(event.target.value); greyValue.textContent = apOptions.greyBrightness + '%'; refreshAPOptions(); };
document.querySelector('#ap-show').onchange = event => { apOptions.show = event.target.checked; refreshAPOptions(); };
document.querySelectorAll('input[name="ap-icon"]').forEach(input => input.onchange = event => {
    if (event.target.checked) { apOptions.icon = event.target.value; refreshAPOptions(); }
});
document.querySelectorAll('input[name="ap-position"]').forEach(input => input.onchange = event => {
    if (event.target.checked) { apOptions.position = event.target.value; refreshAPOptions(); }
});


const ruleToggle = document.querySelector('#show-rule-tool');
ruleToggle.checked = fightOptions.showRule;
ruleToggle.onchange = event => { fightOptions.showRule = event.target.checked; refreshAPOptions(); };
const infoToggle = document.querySelector('#show-fighter-info');
infoToggle.checked = fightOptions.showFighterInfo;
infoToggle.onchange = event => { fightOptions.showFighterInfo = event.target.checked; refreshAPOptions(); };
const endColorInput = document.querySelector('#end-button-color');
endColorInput.value = fightOptions.endColor;
endColorInput.oninput = event => {
    fightOptions.endColor = event.target.value;
    refreshAPOptions();
};
function updateTeamCount(team, value) {
    fightOptions[team + 'Count'] = Number(value);
    window.fightPreviewOptions[team + 'Count'] = Number(value);
    document.querySelector('#' + team + '-team-count-value').textContent = String(value);
    if (layouts === fightLayouts) choose(active);
    if (viewer.classList.contains('comparing')) showScreen();
}
function updateCardCounts() {
    fightOptions.spellCount = Number(document.querySelector('#spell-count').value);
    fightOptions.specialCount = Number(document.querySelector('#special-count').value);
    window.fightPreviewOptions.spellCount = fightOptions.spellCount;
    window.fightPreviewOptions.specialCount = fightOptions.specialCount;
    document.querySelector('#spell-count-value').textContent = fightOptions.spellCount;
    document.querySelector('#special-count-value').textContent = fightOptions.specialCount;
    if (layouts === fightLayouts) choose(active);
    if (viewer.classList.contains('comparing')) showScreen();
}
document.querySelector('#spell-count').value = String(fightOptions.spellCount);
document.querySelector('#special-count').value = String(fightOptions.specialCount);
document.querySelector('#spell-count').oninput = updateCardCounts;
document.querySelector('#special-count').oninput = updateCardCounts;

for (const team of ['blue', 'red']) {
    const control = document.querySelector('#' + team + '-team-count');
    control.value = String(fightOptions[team + 'Count']);
    control.oninput = event => updateTeamCount(team, event.target.value);
}


// Rule and fighter-info controls can be dragged inside the active fight screen.
let toolDrag = null;
display.addEventListener('pointerdown', event => {
    const tool = event.target.closest('.rule-tool, .fighter-info-tool');
    if (!tool || tool.hidden) return;
    const game = tool.closest('.game');
    const rect = game.getBoundingClientRect();
    const scale = rect.width / game.offsetWidth;
    toolDrag = { tool, game, pointerId: event.pointerId, scale, startX: event.clientX, startY: event.clientY,
        left: tool.offsetLeft, top: tool.offsetTop, moved: false };
    tool.setPointerCapture(event.pointerId);
    event.preventDefault();
});
display.addEventListener('pointermove', event => {
    if (!toolDrag || event.pointerId !== toolDrag.pointerId) return;
    const d = toolDrag, size = d.tool.offsetWidth;
    const dx = (event.clientX - d.startX) / d.scale;
    const dy = (event.clientY - d.startY) / d.scale;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    const maxX = d.game.clientWidth - size, maxY = d.game.clientHeight - size;
    d.tool.style.left = Math.max(0, Math.min(maxX, d.left + dx)) + 'px';
    d.tool.style.top = Math.max(0, Math.min(maxY, d.top + dy)) + 'px';
});
display.addEventListener('pointerup', event => {
    if (!toolDrag || event.pointerId !== toolDrag.pointerId) return;
    const d = toolDrag;
    if (d.tool.classList.contains('fighter-info-tool') && !d.moved) {
        d.game.classList.toggle('fighter-info-visible');
        d.tool.setAttribute('aria-pressed', String(d.game.classList.contains('fighter-info-visible')));
    }
    toolDrag = null;
});
display.addEventListener('pointercancel', () => { toolDrag = null; });



document.querySelectorAll('input[name="camera-move"]').forEach(input => input.onchange = event => {
    if (event.target.checked) window.fightPreviewOptions.cameraMove = event.target.value;
});

const backgroundOpacity = document.querySelector('#button-bg-opacity');
const backgroundOpacityValue = document.querySelector('[data-opacity-value="background"]');
backgroundOpacity.value = String(fightOptions.backgroundOpacity);
backgroundOpacityValue.textContent = backgroundOpacity.value + '%';
backgroundOpacity.oninput = event => {
    fightOptions.backgroundOpacity = Number(event.target.value);
    backgroundOpacityValue.textContent = event.target.value + '%';
    refreshAPOptions();
};
