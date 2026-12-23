@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ========================================================
echo   交換禮物小遊戲 — 一鍵推送至 GitHub 並觸發 Release APK 編譯
echo ========================================================
echo.

where git >nul 2>&1
if errorlevel 1 (
    echo [錯誤] 尚未安裝 Git！請先安裝 Git for Windows 後再執行。
    pause
    exit /b 1
)

if not exist ".git" (
    echo [錯誤] 目前資料夾不是 Git 專案（找不到 .git）。
    pause
    exit /b 1
)

REM 安全防呆：檢查是否還殘留合併衝突標記
findstr /S /N /C:"<<<<<<<" /C:">>>>>>>" www\index.html www\css\*.css www\js\*.js >nul 2>&1
if not errorlevel 1 (
    echo [錯誤] 偵測到檔案內還有未解決的 Git 衝突標記 ^(^<^<^<^<^<^<^<^)，已停止推送！
    pause
    exit /b 1
)

echo [1/4] 目前遠端專案網址：
git remote get-url origin
echo.

echo [2/4] 檢查變更檔案...
git status -s
echo.

set "MSG="
set /p MSG=請輸入更新說明（直接按 Enter 使用預設時間）: 
if "%MSG%"=="" (
    for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH:mm"') do set "MSG=Update %%i"
)

echo.
echo [3/4] 正在提交並推送到 GitHub (main)...
git add -A
git diff --cached --quiet
if errorlevel 1 (
    git commit -m "%MSG%"
) else (
    echo 沒有新的檔案變更，略過 commit，仍會嘗試推送既有提交...
)

git push -u origin main
if errorlevel 1 (
    echo.
    echo [錯誤] 推送失敗！可能原因：
    echo   1. GitHub 帳號尚未登入，或新帳號沒有此 Repo 權限
    echo   2. 遠端有尚未拉回的新提交（可先執行 git pull --rebase origin main）
    pause
    exit /b 1
)

echo.
echo [4/4] 推送成功！GitHub Actions 正在雲端自動編譯 Release APK！
for /f "delims=" %%u in ('git remote get-url origin') do set "REPO_URL=%%u"
set "REPO_URL=%REPO_URL:.git=%"
echo 正在為您開啟編譯頁面：%REPO_URL%/actions
start "" "%REPO_URL%/actions"
echo.
pause
