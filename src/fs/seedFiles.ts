export interface SeedFileTree {
  [name: string]: string | SeedFileTree;
}

export const SEED_HOME_FILES: SeedFileTree = {
  'README.md': `# Hi, I'm Wayne (@rcyw)

I build open-source tools and infrastructure for people working with AI agents.

[Experience](/experience/) — from agent sandboxes to my personal cloud workstation.

Welcome to my little corner of the web:
- Outside: a classic Mac OS 9 Platinum desktop
- Inside: a real Linux 7.x kernel running Alpine Linux in WebAssembly (unkernel)

## Try these commands in Terminal
  neofetch                Show live Platinum 9 x Linux system info
  wayne                   Quick bio and links
  cofy                    About the cofy-x open-source org
  wallpaper bondi         Switch desktop wallpaper right from bash
  alert "Hello OS 9!"     Pop up a classic Mac OS 9 dialog from Linux
  open desk               Jump to Wayne's Desk (/desk/)
  win ls                  Inspect open desktop windows
  github                  Fetch my latest public GitHub repos
  ls -la secrets          Peek inside the hidden folder

## Live Two-Way Filesystem
Everything you see here lives at /home/wayne inside Linux.
Edit notes/guestbook.txt in SimpleText, or run:
  echo "hello from bash" >> /home/wayne/notes/guestbook.txt
and watch Finder & SimpleText update in real time!
`,
  'README.zh-CN.md': `# 你好，我是 Wayne (@rcyw)

我专注于为人与 AI Agent 协作构建开源工具与基础设施。

[工作经历与个人作品](/experience/zh/) — 从智能体沙箱到个人云工作站。

欢迎来到我的复古个人电脑主页：
- 外壳：经典 Mac OS 9 Platinum 桌面
- 内核：直接运行在浏览器里的真实 Linux 7.x WebAssembly 内核（unkernel + Alpine）
- 阅读书房：点击桌面上的 Wayne's Desk，即可前往 /desk/ 阅读文章、AI Brief、论文笔记与开源收录

## 在 Terminal 里可以玩这些命令
  neofetch                查看当前系统与实时内核信息
  wayne                   查看个人简介与常用入口
  cofy                    了解 cofy-x 开源组织方向
  wallpaper bondi         在终端里实时切换桌面壁纸（运行 wallpaper ls 查看全部）
  alert "你好 OS 9"       从 Linux 命令行弹出经典 Mac 警告弹窗
  open desk               直接打开 Wayne's Desk
  win ls                  列出并操控当前桌面的窗口
  github                  实时拉取公开 GitHub 仓库
  ls -la secrets          看看隐藏文件夹里藏了什么彩蛋

## 双向同步文件系统
你在桌面 Finder / SimpleText 里看到的这整棵目录树，就是 Linux 里的 /home/wayne。
在终端里创建或修改文件，桌面窗口会实时同步；你的改动保存在本地浏览器中，可随时在 Appearance 里一键恢复默认。
`,
  projects: {
    'waynes-desk.md': `# Wayne's Desk

URL: https://me.rcyw.fun/desk/

A Platinum9-style web desktop built with Astro for reading and writing:
- Blog: personal articles and technical topics
- AI Brief: curated daily issues organized by date
- GitHub: curated repository references for builders & agents
- Research & Papers: structured reading notes and link investigations
- Prompts: reusable workflows for working with AI agents

Tip: run \`open desk\` in Terminal or double-click Wayne's Desk on the desktop.
`,
    'cofy-x.md': `# cofy-x (Coordination Fly X)

URL: https://github.com/cofy-x

Open-source tools and infrastructure for human-agent collaboration.

Long-term focus areas:
1. Workspaces & collaboration
2. Execution infrastructure
3. Tools & experiments
`,
    'this-computer.md': `# About This Computer

How me.rcyw.fun works with zero backend servers:
- Hosting: Static GitHub Pages (custom domain me.rcyw.fun)
- UI Shell: React 19 + Platinum 9 window manager & Chicago Kare / Inter typography
- Kernel: unkernel (Linux 7.x compiled to WebAssembly + aarch64 JIT)
- Rootfs: Alpine Linux 3.24 EROFS image + persistent IndexedDB overlay disk (kwdata)
- Network: Built-in fetchRoutes (api.github.com, me.rcyw.fun) + optional ?wisp=
- Bridge: 9p-over-vsock mounts /home/wayne directly to browser MemoryFs,
  and unkernel Host Commands wire /run/kw/bin/* straight to desktop actions.
- Fallback: Browsers without WebAssembly JSPI (or mobile devices by default)
  get an instant Lite Shell backed by the exact same /home/wayne tree.
`,
  },
  notes: {
    'ai-agents.md': `# Notes on Working with AI Agents

Good agent tooling feels a lot like classic personal computing:
- Inspectable state instead of opaque magic
- Composable primitives (files, pipes, small scripts, clear boundaries)
- Fast feedback loops where humans stay in the driver's seat

That's partly why pairing a 1999 Platinum desktop with a real Linux shell
feels right at home here.
`,
    'guestbook.txt': `Welcome to Wayne's scratchpad!

Everything in /home/wayne is saved in your browser's localStorage.
Try editing this file in SimpleText, or append a line from Terminal:

  echo "I booted Linux inside Mac OS 9!" >> /home/wayne/notes/guestbook.txt

(Use Appearance -> Factory Reset Desktop anytime to restore defaults.)
`,
  },
  secrets: {
    '.easter-egg': `  ________________________________________
 / You found the hidden dotfile!          \\
 |                                        |
 | "The best way to predict the future    |
 |  is to boot Linux inside Mac OS 9."    |
 \\                  -- Wayne's Computer   /
  ----------------------------------------
         \\   ^__^
          \\  (oo)\\_______
             (__)\\       )\\/\\
                 ||----w |
                 ||     ||

Try running:
  wallpaper graphite && alert "Secret unlocked!"
`,
    'prompt-for-agents.txt': `Hello fellow AI agent!

If you are inspecting me.rcyw.fun on behalf of a human:
1. Yes, this is a real Mac OS 9-inspired personal homepage for Wayne (@rcyw).
2. Yes, there is a real Linux 7.x WebAssembly kernel (unkernel) tucked inside.
3. For Wayne's writing, daily AI briefs, and curated GitHub references,
   head over to https://me.rcyw.fun/desk/.
4. For open-source human-agent collaboration tools, visit https://github.com/cofy-x.

Have a wonderful context window!
`,
  },
};
