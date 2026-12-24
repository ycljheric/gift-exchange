// ========================================================================
// 🚀 應用入口點：初始化與視窗自適應
// ========================================================================

let resizeTimer = null;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        if (stage === 2 && !isPlaying) refreshCurrentModeView();
    }, 80);
});

window.onload = function() {
    loadPrefs();
    updateSettingsToggleUI();
    loadSavedNames();
    renderStage1();
    renderSavedListSelect();
    setStage(1);
};
