@AGENTS.md

## 上线
- 改完后 `npm test`、`npm run build`、`npx playwright test` 全部通过，就直接合并到 main 上线（Vercel 自动部署），不用再问用户；上线后确认部署成功，并告诉用户改了什么。测试没过不上线。（2026-11-28 用户："自动上线就行，不用每次要求"）
- 上线用 `node E:/claude/claude-remote/scripts/ship-vercel.mjs hcx233112-ops/didi-korean-podcast https://didi-korean-podcast.vercel.app/`：先并进 main 上的自动提交，推送，等 Vercel，看网站，没成就退回。在 hi 里说「上线」走的也是它。
- 代码在 worktree `E:\claude\podcast-dev` 的 `hp` 分支改（跟着 origin/main），不要动生产目录 `E:\claude\播客`：那里的计划任务每小时 git pull、每天推送字幕。
