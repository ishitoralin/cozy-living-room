# Cozy Living Room — AI 開發說明

極簡 3D 客廳動物互動遊戲。可愛、溫馨、療癒。純前端，部署於 GitHub Pages：
https://ishitoralin.github.io/cozy-living-room/

## 不可違反的規則
- 畫面完全不能有 UI / HUD / 選單 / 互動提示 / 對話框，也不能有任何音效或音樂。
- 只有一個客廳場景，不要新增其他房間或戶外場景。
- 每幀更新在 useFrame 內直接修改 Three.js 物件，不用 React state（避免重複渲染）。
- 資源路徑用 import.meta.env.BASE_URL；網站在 /cozy-living-room/ 子路徑。
- 藍色角色 mochi 是原創暫代模型，不可使用未授權的咖波造型或名稱。

## 技術與指令
Vite + React 19 + TypeScript + three + @react-three/fiber 9 + drei 10 + @react-three/rapier 2
- npm install / npm run dev / npm run build（tsc --noEmit + vite build）
- push 到 main 後由 .github/workflows/deploy.yml 自動部署（BASE_PATH=/repo名/）

## 架構
- src/game/：config.ts（所有可調參數）、input.ts + InputManager（Pointer Lock）、gameState.ts（每幀共享狀態）、InteractionSystem.tsx（瞄準、左鍵撫摸、右鍵餵食）
- src/player/：Player.tsx（Rapier 角色控制器）、PlayerModel.tsx、ThirdPersonCamera.tsx（越肩、防穿牆、互動時自動繞到側面）
- src/animals/：AnimalBrain.ts 計算 AnimalPose（行為與動畫），模型只套用 pose；registry.ts 是動物清單，加 modelUrl 即可換 GLB
- src/scene/：LivingRoom、Furniture（含碰撞體）、Lighting、textures.ts（Canvas 產生貼圖）

## 目前狀態
- 已完成：WASD 移動、滑鼠第三人稱視角、牆壁與家具碰撞、4 隻動物（mochi、貓、兔子、小狗）的待機／撫摸／餵食動畫、GitHub Pages 部署
- 尚未驗證：實際 GLB 模型替換、一般電腦上的實際幀率
- 已知限制：鏡頭只防牆壁不防家具；repo 沒有 package-lock.json（部署用 npm install）

## 待辦
- （請在這裡記錄下一步）

## 維護方式
每次開發結束，請更新「目前狀態」與「待辦」。
