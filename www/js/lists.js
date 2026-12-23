// ========================================================================
// 📋 名單管理：儲存、載入、刪除、下拉選單
// ========================================================================

let selectedListId = null;

function renderSavedListSelect() {
    const select = document.getElementById('savedListSelect');
    const countBadge = document.getElementById('listCountBadge');
    if (!select) return;

    const lists = getLists();
    select.innerHTML = '<option value="">選擇已儲存名單</option>';
    lists.forEach(l => {
        select.innerHTML += `<option value="${l.id}">${escapeHtml(l.name)} (${l.participants.length}人)</option>`;
    });
    select.value = selectedListId || '';

    if (countBadge) {
        countBadge.textContent = `${lists.length} / ${MAX_LISTS} 組`;
    }
}

function saveCurrentListAction() {
    const input = document.getElementById('listNameInput');
    const name = input.value.trim();
    const result = saveCurrentList(name);
    if (!result.ok) {
        showToast(result.msg, '⚠️');
        return;
    }
    input.value = '';
    selectedListId = null;
    renderSavedListSelect();
    renderStage1();
    SoundManager.play('ui_click', { volume: 0.7 });
    triggerHaptic(12);
    showToast(result.msg, '💾');
}

function onSelectSavedList() {
    const select = document.getElementById('savedListSelect');
    const listId = select.value;
    if (!listId) {
        selectedListId = null;
        return;
    }

    const ok = loadList(listId);
    if (!ok) {
        showToast('載入名單失敗', '⚠️');
        return;
    }

    selectedListId = listId;
    const listName = getListName(listId);
    const nameInput = document.getElementById('listNameInput');
    if (nameInput) nameInput.value = listName;

    renderStage1();
    SoundManager.play('ui_click', { volume: 0.7 });
    triggerHaptic(12);
    showToast(`已載入名單「${listName}」`, '📂');
}

function deleteCurrentListAction() {
    if (!selectedListId) {
        showToast('請先選擇要刪除的名單', '⚠️');
        return;
    }

    const listName = getListName(selectedListId);
    openConfirm('刪除名單？', `將會刪除「${escapeHtml(listName)}」這個儲存的名單。`, () => {
        const deleted = deleteList(selectedListId);
        if (deleted) {
            selectedListId = null;
            const nameInput = document.getElementById('listNameInput');
            if (nameInput) nameInput.value = '';
            const select = document.getElementById('savedListSelect');
            if (select) select.value = '';
            renderSavedListSelect();
            showToast('名單已刪除', '🗑️');
        }
        SoundManager.play('ui_click', { volume: 0.7 });
    });
}
