---
name: jiemao-ui-standard
description: 街猫 App 的 UI 视觉规范，手机端 375×812。包含首页（浅色基调）和猫猫直播间（深色基调）两套页面规范，以及两个页面共用的底部 tab 点击、页面跳转、底部面板（浮层、底部弹窗）。当用户要构建或生成街猫 App 的页面、流程、原型，或提到首页、猫猫直播间、直播间、浮层、底部弹窗、底部面板、街猫规范时使用。
---
# 街猫 UI 规范（JIemao Standardized Beta）

这个仓库里只有两份要读的文件：规则 `RULES.md`，规范正文 `app-ui-spec/SPEC.md`。规则的内容只写在 `RULES.md` 里，本文件只告诉你按什么顺序用它，不重复规则。数值、尺寸、色值只能取自 SPEC.md 和对应的 `tokens.css`，里面没有的先问用户，不要自己定。

## 第 1 步：读规则

完整读 `RULES.md`。里面包含：先问样式基调（直播间还是首页）、手机端 375 × 812、原型输出约束、底部面板（浮层、底部弹窗）的选择和灰色区域约束、首页和猫猫直播间各自的取值范围、按钮优先级。

## 第 2 步：读规范

按 `RULES.md` 的要求完整读 `app-ui-spec/SPEC.md`。用到哪篇取哪篇的值，不要混用：

| 基调 | 读哪里 | 样式变量 | 动效和面板代码 |
|---|---|---|---|
| 首页（浅色） | 总则 + 第一篇 | `home-page/tokens.css` | `home-page/motion.js`、`panel.js`、`panel.css` |
| 猫猫直播间（深色） | 总则 + 第二篇 | `live-room/tokens.css` | `live-room/motion.js`、`panel.js`、`panel.css` |

## 没有把这个仓库装成本地 skill 时

只有这份 SKILL.md 的话，用下面的命令取文件，再用 read_file 读。`<路径>` 换成 `RULES.md`、`app-ui-spec/SPEC.md` 等，`<本地文件名>` 取路径最后一段（`tokens.css` 这类重名的加 `home-` 或 `live-` 前缀）。命令失败就停下来告诉用户，不要凭记忆做：

```
mkdir -p /tmp/jiemao && rm -f /tmp/jiemao/<本地文件名> && curl -fsSL -H "Accept: application/vnd.github.raw" \
  -o /tmp/jiemao/<本地文件名> \
  "https://api.github.com/repos/mingyuwei0304-ui/JIemao-Standardized-Beta/contents/<路径>?ref=main"
```

## 第 3 步：回复时

用一句话说明用的是哪个规范版本（SPEC.md 顶部的版本号）。版本号只写在回复里，不写进页面。

## 仓库里有什么、没有什么

- 有：规则、规范正文、两页的样式变量、动效和底部面板的实现代码（含两张面板顶部氛围图）。
- 没有：参考页面（首页、猫猫直播间、面板演示页）和设计稿导出的素材图。SPEC.md 里提到这些页面的地方，以 SPEC.md 的数值为准。
