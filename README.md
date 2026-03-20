# Chord Ear Trainer

一个移动端优先的和弦进行听力训练应用（React + Vite + Capacitor）。

## 功能简介

- 听和弦进行、单选作答、自动统计正确/错误
- 每轮 10 题，支持上一题/下一题、再来一轮
- 设置项：
  - 难度选择（初级/高级/进阶/大师）
  - 调式选择（默认 5 个常用调，可开启 12 调扩展）
  - 套路偏好（偏流行/均衡/偏功能）
  - 播放模式（柱式和弦/分解和弦）
  - 选项显示（和弦名称/阿拉伯数字级数）
  - 音量、速度
- 题库导入/导出 JSON

## 技术栈

- React 19
- Vite 8
- TypeScript
- Capacitor（Android）
- Web Audio API（和弦与标准音播放）

## 本地开发

```bash
npm install
npm run dev
```

## 构建 Web 产物

```bash
npm run build
```

## Android 开发/打包

同步前端资源到 Android 工程：

```bash
npm run android:sync
```

打开 Android Studio：

```bash
npm run android:open
```

命令行生成调试 APK：

```bash
cd android
gradlew assembleDebug
```

APK 位置通常为：

`android/app/build/outputs/apk/debug/app-debug.apk`

## 题库 JSON 说明

支持两种导入格式：

1) 直接数组：

```json
[
  {
    "id": 1,
    "keyLabel": "C 调",
    "category": "流行套路",
    "level": "初级",
    "instruction": "聆听和弦进行，判断是什么级数",
    "progression": "Am-F-C-G-C-G-C",
    "options": [
      "Am-F-C-G-C-G-C",
      "Am-Em-F-G-C-G-C",
      "Am-Em-F-C-Dm-G-C",
      "Am-C-Dm-G-C-Dm-G"
    ],
    "correctIndex": 0
  }
]
```

2) 包装对象：

```json
{
  "version": 1,
  "questions": [
    {
      "id": 1,
      "keyLabel": "C 调",
      "category": "流行套路",
      "level": "初级",
      "instruction": "聆听和弦进行，判断是什么级数",
      "progression": "Am-F-C-G-C-G-C",
      "options": [
        "Am-F-C-G-C-G-C",
        "Am-Em-F-G-C-G-C",
        "Am-Em-F-C-Dm-G-C",
        "Am-C-Dm-G-C-Dm-G"
      ],
      "correctIndex": 0
    }
  ]
}
```

字段约束：

- `options` 必须恰好 4 个
- `correctIndex` 必须在 `0-3`
- `progression` 不能为空

## 目录说明

- `src/App.tsx`: 主页面与核心逻辑
- `src/App.css`: 页面样式
- `capacitor.config.ts`: Capacitor 配置
- `android/`: Android 原生工程

## 许可证

仅用于学习与个人练习。如需商业化，请自行补充版权与授权声明。
