// ========================================================================
// 💾 LocalStorage 資料持久化（純資料層，無 UI 依賴）
// ========================================================================

const LISTS_KEY = 'gift_exchange_lists_v2';
const MAX_LISTS = 10;
const MAX_PEOPLE_PER_LIST = 100;

function getLists() {
    try {
        const raw = localStorage.getItem(LISTS_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (e) {}
    return [];
}

function saveLists(lists) {
    try {
        localStorage.setItem(LISTS_KEY, JSON.stringify(lists));
    } catch (e) {}
}

function saveCurrentList(listName) {
    if (!listName || !listName.trim()) return { ok: false, msg: '請輸入名單名稱' };
    if (participants.length === 0) return { ok: false, msg: '名單尚無人員，無法儲存' };
    if (participants.length > MAX_PEOPLE_PER_LIST) return { ok: false, msg: `一個名單最多 ${MAX_PEOPLE_PER_LIST} 人` };

    const lists = getLists();
    const existingIdx = lists.findIndex(l => l.name === listName.trim());

    if (existingIdx !== -1) {
        lists[existingIdx] = { id: lists[existingIdx].id, name: listName.trim(), participants: [...participants] };
    } else {
        if (lists.length >= MAX_LISTS) return { ok: false, msg: `最多只能儲存 ${MAX_LISTS} 組名單` };
        lists.push({ id: 'list_' + Date.now().toString(36), name: listName.trim(), participants: [...participants] });
    }

    saveLists(lists);
    return { ok: true, msg: '名單已儲存' };
}

function loadList(listId) {
    const lists = getLists();
    const found = lists.find(l => l.id === listId);
    if (!found) return false;
    participants = found.participants.map(p => ({ ...p }));
    saveNames();
    return true;
}

function deleteList(listId) {
    const lists = getLists();
    const filtered = lists.filter(l => l.id !== listId);
    saveLists(filtered);
    return filtered.length !== lists.length;
}

function getListName(listId) {
    const lists = getLists();
    const found = lists.find(l => l.id === listId);
    return found ? found.name : '';
}

function loadPrefs() {
    try {
        const raw = localStorage.getItem(PREFS_KEY);
        if (raw) {
            const p = JSON.parse(raw);
            if (typeof p.muted === 'boolean') isMuted = p.muted;
            if (typeof p.haptic === 'boolean') isHapticOn = p.haptic;
            Object.keys(modeDurations).forEach(m => {
                const sec = p.durations && p.durations[m];
                if (Number.isInteger(sec)) modeDurations[m] = Math.max(minDuration(m), Math.min(30, sec));
            });
            if (Number.isInteger(p.pinballRows)) pinballRows = Math.max(3, Math.min(15, p.pinballRows));
        }
    } catch (e) {}
}

function savePrefs() {
    try {
        localStorage.setItem(PREFS_KEY, JSON.stringify({ muted: isMuted, haptic: isHapticOn, durations: modeDurations, pinballRows }));
    } catch (e) {}
}

function loadSavedNames() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                participants = parsed;
                return;
            }
        }
    } catch (e) {}
    participants = [];
}

function saveNames() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(participants));
    } catch (e) {}
}

function genId() {
    return 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function getName(id) {
    const p = participants.find(x => x.id === id);
    return p ? p.name : '';
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
