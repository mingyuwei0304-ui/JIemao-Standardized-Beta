---
inclusion: always
---
# 街猫 App 界面规则（入口）
只在任务涉及街猫 App 的界面时适用：页面、流程、原型、组件、浮层、底部弹窗、底部面板、状态，或者提到首页、猫猫直播间、直播间、街猫规范。例如「我要构建一个……页面」「参考首页做……」「直播间里加一个……」。和界面无关的任务（后端、脚本、配置等）忽略本条。
这是动手前的第一步，先于提问、回复和写代码：取规则文件 RULES.md 并完整读完，再按里面的规则做。用 execute_bash 执行 `mkdir -p /tmp/jiemao && rm -f /tmp/jiemao/RULES.md && curl -fsSL -H "Accept: application/vnd.github.raw" -o /tmp/jiemao/RULES.md "https://api.github.com/repos/mingyuwei0304-ui/JIemao-Standardized-Beta/contents/RULES.md?ref=main"`，再用 read_file 读 `/tmp/jiemao/RULES.md`。命令失败（没网或被限流）就停下，告诉用户读不到规则，不要凭记忆或旧版本做。同一次任务里已经取过就不用重复取。
