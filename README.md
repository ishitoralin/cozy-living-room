# Cozy Living Room · 極簡 3D 客廳動物互動遊戲

可愛、溫馨、療癒的 3D 客廳。開啟網頁後直接進入場景，沒有任何 UI、沒有音效。

技術：Vite · React · TypeScript · Three.js · React Three Fiber · Drei · Rapier（@react-three/rapier）· GLTF/GLB

## 操作

| 操作 | 功能 |
| --- | --- |
| 點一下畫面 | 鎖定游標（之後滑鼠移動直接轉動鏡頭；按 Esc 解除） |
| W / A / S / D | 依鏡頭方向前後左右移動 |
| 滑鼠移動 | 轉動第三人稱鏡頭 |
| 滑鼠左鍵（可按住） | 撫摸畫面中央指向的動物 |
| 滑鼠右鍵 | 餵食畫面中央指向的動物 |

- 互動距離限制為 2 公尺（`src/game/config.ts` → `INTERACTION.maxDistance`）。
- 距離稍遠時，角色會自動走近一點並轉向動物；鏡頭也會慢慢繞到斜側方，避免角色擋住動物。
- 沒有準星或提示：被指到的動物會自己轉頭、歪頭看你。
- 若瀏覽器不允許鎖定游標（例如網頁被嵌入在 iframe 中），會自動改成「移動滑鼠轉動鏡頭、以游標位置指向動物」。

## 開發

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # 輸出到 dist/
npm run preview
```

## 部署到 GitHub Pages

1. 把專案推到 GitHub repository 的 `main` 分支。
2. 到 repository 的 **Settings → Pages → Build and deployment → Source**，選擇 **GitHub Actions**。
3. 每次 push 到 `main`，`.github/workflows/deploy.yml` 會自動建置並部署。

網址為 `https://<使用者名稱>.github.io/<repo 名稱>/`。
Workflow 會把 `BASE_PATH=/<repo 名稱>/` 傳給 Vite（見 `vite.config.ts`），因此支援 repository 子路徑；
本機或其他靜態主機則預設使用相對路徑 `./`。
所有貼圖都在瀏覽器端用 Canvas 產生，物理引擎的 WASM 已內嵌在 JS 中，不需要任何 API Key、後端或登入。

## 專案結構

```
src/
  App.tsx                     Canvas、物理世界與所有系統的組合
  game/
    config.ts                 房間尺寸、移動速度、鏡頭、互動距離等參數
    input.ts / InputManager   鍵盤與滑鼠（Pointer Lock）輸入，不經過 React state
    gameState.ts              每幀共享的遊戲狀態（玩家位置、鏡頭角度、動物清單）
    InteractionSystem.tsx     瞄準判定、左鍵撫摸、右鍵餵食
  player/
    Player.tsx                Rapier 角色控制器（碰撞、沿牆滑動、依鏡頭方向移動）
    PlayerModel.tsx           玩家角色模型與走路／撫摸／餵食動畫
    ThirdPersonCamera.tsx     越肩第三人稱鏡頭（平滑、不穿牆、互動輔助）
  animals/
    types.ts                  AnimalPose（姿勢參數）、AnimalDefinition 介面
    AnimalBrain.ts            行為狀態機：待機 / 撫摸 / 餵食（期待→靠近→咀嚼→滿足）
    Animal.tsx                組合：行為 + 模型 + 碰撞 + 命中體 + 食物 + 愛心
    registry.ts               場景中的動物清單（位置、個性、模型路徑）
    models/
      ProceduralCritter.tsx   程序化建模的暫代角色（藍色圓糰子、貓、兔子、小狗）
      GLBAnimalModel.tsx      GLB 模型轉接器
    Food.tsx / Hearts.tsx     餵食小碗、開心時冒出的立體愛心
  scene/
    LivingRoom.tsx            地板、牆壁、（可選）天花板、窗戶
    Furniture.tsx             電視、矮桌、坐墊、植物、落地燈、書櫃、寵物床等
    Lighting.tsx              柔和室內光與陰影
    textures.ts               Canvas 產生的木地板、地毯、電視畫面、掛畫貼圖
```

## 動畫架構與 GLB 替換

行為與外觀是分開的：

1. `AnimalBrain` 每幀計算一組 `AnimalPose`（呼吸、彈跳、擠壓、前傾、搖晃、頭部轉動、眼睛開合、開心瞇眼、嘴巴開合、尾巴、耳朵、臉紅，以及 idle / pet / eat 三層權重）。
   所有狀態只提供「目標值」，再以阻尼平滑逼近並交叉淡入淡出，因此動作之間是連續過渡，不是直接切換姿勢。
2. 模型元件只負責把 `AnimalPose` 套用到節點上。

替換成 GLB：

1. 把模型放到 `public/models/`，例如 `public/models/mochi.glb`。
2. 在 `src/animals/registry.ts` 對應的動物加上 `modelUrl: 'models/mochi.glb'`。

`GLBAnimalModel` 會：
- 若 GLB 內含名稱為 `Idle`、`Pet`、`Eat` 的動畫片段，依 `pose.weights` 自動混合；
- 若找到名稱含 `head`、`tail`、`ear` 的節點／骨骼，直接套用頭部轉動、尾巴與耳朵擺動；
- 即使是靜態模型，也會套用整體的呼吸、彈跳、擠壓、前傾與轉向。

模型載入期間會先顯示程序化暫代模型。

> 關於咖波：目前沒有可合法使用的咖波模型，因此場景中的藍色角色（`mochi`）是原創的圓潤暫代角色。
> 取得正式授權的模型後，依上述方式設定 `modelUrl` 即可替換。

## 效能

- 所有每幀更新都在 R3F 的 `useFrame` 迴圈內，直接修改 Three.js 物件，不觸發 React 重新渲染。
- 幾何體與材質共用；愛心粒子使用物件池。
- 只有一盞方向光投射陰影（2048 陰影貼圖）；物理引擎只做靜態碰撞與運動學角色控制器，沒有重力或剛體模擬。
- `dpr` 上限 1.75，貼圖最大 512×512。
