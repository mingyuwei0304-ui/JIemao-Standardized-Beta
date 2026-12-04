---
inclusion: always
---
# 猫猫直播间 UI 视觉规范（入口）
只在输出「猫猫直播间」相关的页面、原型、组件、弹层或状态时适用。其他任务忽略本条。
判断是否相关：只要描述里提到「直播间」就算相关，例如「参考直播间」「猫猫直播间」「街猫直播间」「直播间里加一个……」「和直播间一样的风格」。用户不需要说出「规范」两个字。这种情况直接按本规范做，不要再问用哪套样式。
取仓库里的文件（路径写在下面各条里）：用 execute_bash 执行 `mkdir -p /tmp/jiemao && curl -fsSL -H "Accept: application/vnd.github.raw" -o /tmp/jiemao/<文件名> "https://api.github.com/repos/mingyuwei0304-ui/JIemao-Standardized-Beta/contents/<路径>?ref=main"`，再用 read_file 读 `/tmp/jiemao/<文件名>`。命令失败（没网或被限流）就停下，告诉用户读不到规范，不要凭记忆或旧版本做。
1. 动手前先取 `app-ui-spec/SPEC.md`（街猫 App 总规范，文件名 SPEC.md）并完整读完，按里面的「总则」和「第二篇 猫猫直播间」的数值做，不要取第一篇（首页）的值。
2. 色值、字号、行高、字重、文字颜色、文字到容器的边距只能取自第二篇。新模块先复用第二篇第 3、4 节里最接近的组件；第二篇里没有的值，先问用户，不要自己定。
3. 写样式时取 `live-room/tokens.css`（文件名 live-tokens.css）里的变量。
4. 描边、底部 tab 胶囊、字距按第二篇第 5 节的写法实现。上下翻直播间、tab 展开收起按第二篇第 6 节，点击 tab 入口和页面跳转按总则 G.2、G.3，动效实现参考 `live-room/motion.js`。底部面板（用户说的浮层、底部弹窗也算）：浅色按总则 G.4，深色按第二篇 3.10，直播间里黑白两套都可以用，除非用户特地指出；选择和灰色区域的约束见 cat-bottom-panel-spec；实现参考 `live-room/panel.js` 和 `live-room/panel.css`。
5. 仓库里没有参考页面和设计稿素材图，视觉和尺寸以 SPEC.md 的数值为准。
6. 在回复里用一句话说明用的是哪个规范版本（SPEC.md 顶部的版本号），不要写进页面。
