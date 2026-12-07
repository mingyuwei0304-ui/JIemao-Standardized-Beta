# JIemao Standardized Beta：街猫 App UI 规范

街猫 App（手机端 375 × 812）的 UI 视觉规范，写成 Kiro 的 agent 能直接执行的形式：短规则、变量、组件数值、实现注意，加上动效和底部面板的参考代码。当前版本 v2.10（以 `app-ui-spec/SPEC.md` 顶部为准）。

## 规范包含什么

- **总则**：怎么用这份规范、底部 tab 点击入口、页面跳转、底部面板（浮层、底部弹窗）的框架和高度规则。
- **第一篇 首页**（浅色基调，未成为守护人、成为守护人两种状态）：色板、字体、组件、底部 tab、实现注意、动效和交互（金刚位横向拖动、领养卡片、状态栏毛玻璃等）。
- **第二篇 猫猫直播间**（深色基调）：同样的结构，加上深色底部面板和「猫屋管理」。
- 构建新页面时先问以哪个页面的样式为准；底部面板黑白两套怎么选；灰色区域只表示素材图的位置。这些约束在 `steering/` 和 SPEC.md 总则里。

## 目录

```
SKILL.md                      skill 入口（给 Kiro 读）
app-ui-spec/SPEC.md           规范正文，只有这一份
home-page/                    第一篇用的变量和代码
  tokens.css  motion.js  panel.js  panel.css  assets/panel-glow-light.png
live-room/                    第二篇用的变量和代码
  tokens.css  motion.js  panel.js  panel.css  assets/panel-glow-{light,dark}.png
steering/                     常驻规则，装进 ~/.kiro/steering/
```

两个页面目录里的 `motion.js`、`panel.js`、`panel.css` 内容相同，是有意保留的副本，改的时候两边一起改。

## 怎么装

### 方式一（推荐）：常驻规则，每次任务自动生效

skill 只在描述匹配时才会被触发，容易被忘掉。常驻规则不依赖这个：它们每次任务都会加载，里面写明「动手前先从本仓库取最新规范」，所以你改了仓库，同事的 Kiro 下一次读到的就是新版，不用更新。

在终端执行：

```bash
mkdir -p ~/.kiro/steering
for f in cat-app-build-spec cat-bottom-panel-spec cat-home-ui-spec cat-live-room-ui-spec mobile-baseline-375x812 prototype-display-rules; do
  curl -fsSL -H "Accept: application/vnd.github.raw" \
    "https://api.github.com/repos/mingyuwei0304-ui/JIemao-Standardized-Beta/contents/steering/$f.md?ref=main" \
    -o ~/.kiro/steering/$f.md
done
```

规则文件本身很少改；规范改了不用重装。

### 方式二：作为 skill

```bash
git clone https://github.com/mingyuwei0304-ui/JIemao-Standardized-Beta.git ~/.kiro/skills/jiemao-ui-standard
```

更新用 `git pull`。建议和方式一搭配，不要只用方式二。

## 网络说明

读规范用的是 `api.github.com`（加 `Accept: application/vnd.github.raw`）。在作者的网络里，`raw.githubusercontent.com` 时好时坏（早先连续超时，最近一次测试可以访问），`api.github.com` 两次测试都可用。未登录时每个 IP 每小时 60 次请求，一次任务通常读 1 到 3 个文件。网络变化后需要重新验证。读不到时，规则会让 agent 停下来告诉用户，不会凭记忆做。

## 没放进来的内容

参考页面（首页、猫猫直播间、面板演示页）和设计稿导出的素材图没有放进这个公开仓库，因为里面是产品设计稿的图片。SPEC.md 里提到这些页面的地方，以 SPEC.md 的数值为准。

## 维护

- 改规范只改 `app-ui-spec/SPEC.md`，版本号写在文件顶部。
- 改了 `steering/` 里的规则，同步检查 `SKILL.md` 里的摘要，两边别矛盾。
- SPEC.md 里不写设计稿的文件名和节点编号。
