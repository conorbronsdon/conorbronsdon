<a href="https://chainofthought.show/?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme"><img alt="Chain of Thought" src="assets/readme/header.png" width="100%" /></a>

# Conor Bronsdon

I host [Chain of Thought](https://chainofthought.show/?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme), a podcast where the people building AI infrastructure, agents and evals walk through what they're actually shipping. I also build open-source tools for people who work with AI agents. Most of them started as tooling for the show.

<a href="https://github.com/conorbronsdon?tab=followers"><img alt="GitHub followers" src="https://img.shields.io/github/followers/conorbronsdon?style=flat&label=followers&labelColor=1b1712&color=2233ff" /></a>  Follow for new tools and what I learn maintaining them.

## Start here

| | |
| --- | --- |
| 🎙️ **Listen** | [Chain of Thought](https://chainofthought.show/podcast/?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme): new episodes weekly on [YouTube](https://www.youtube.com/@ChainOfThoughtAI), [Apple](https://podcasts.apple.com/us/podcast/chain-of-thought-ai-agents-infrastructure-engineering/id1776879655) and [Spotify](https://open.spotify.com/show/4axe6uydH3PT0Fy1jemjFT) |
| 🔌 **Ask the show** | [chain-of-thought-podcast-mcp](https://github.com/conorbronsdon/chain-of-thought-podcast-mcp): search and cite every episode transcript from your agent. No login. |
| ✍️ **Write like a human** | [avoid-ai-writing](https://github.com/conorbronsdon/avoid-ai-writing) [![stars](https://img.shields.io/github/stars/conorbronsdon/avoid-ai-writing?style=flat&label=%E2%98%85&labelColor=1b1712&color=2233ff)](https://github.com/conorbronsdon/avoid-ai-writing): audit and rewrite AI writing patterns, or [check a draft in your browser](https://chainofthought.show/ai-writing/?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme) |
| 🧠 **Give agents memory** | [agent-context-os](https://github.com/conorbronsdon/agent-context-os): identity, decisions and handoffs in reviewable Markdown, shared across coding agents |

## Chain of Thought

[![Episodes](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fdashboard.chainofthought.show%2Fdata.json&query=%24.episodes_published&label=episodes&labelColor=1b1712&color=2233ff)](https://chainofthought.show/podcast/?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme)
[![YouTube subscribers](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fdashboard.chainofthought.show%2Fdata.json&query=%24.youtube_subscribers&label=YouTube%20subscribers&labelColor=1b1712&color=2233ff)](https://www.youtube.com/@ChainOfThoughtAI)
[![Newsletter subscribers](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fdashboard.chainofthought.show%2Fdata.json&query=%24.newsletter_subscribers&label=newsletter%20subscribers&labelColor=1b1712&color=2233ff)](https://newsletter.chainofthought.show/)

**Featured episode**

<a href="https://chainofthought.show/podcast/86-cutting-a-1-27m-ci-bill-by-95-and-unlocking-multiplayer-ai-with-openclaw-chief-architect-v/?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme"><img alt="Featured episode 86: OpenClaw cut its CI bill 95%, with Vincent Koc" src="assets/readme/latest-episode.png" width="560" /></a>

[See the newest episodes](https://chainofthought.show/podcast/?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme)

**Guests from**

<a href="https://chainofthought.show/guests/?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme"><img alt="Chain of Thought guests from OpenClaw, NVIDIA, Google DeepMind, Cisco, AMD, Databricks, MongoDB, Oracle, Thomson Reuters, Slack, Vercel, Block, Intercom and 18 more" src="assets/readme/guests.png" width="100%" /></a>

The show's tooling is public too:

- [chain-of-thought-podcast-mcp](https://github.com/conorbronsdon/chain-of-thought-podcast-mcp): search and cite indexed episode transcripts. Point any MCP client at `https://mcp.chainofthought.show/mcp`.
- [podcast-benchmark](https://github.com/conorbronsdon/podcast-benchmark): compare any podcast with its peers on cadence, transcripts and feed hygiene, using only public data.
- Podcast analytics over MCP: [op3-mcp](https://github.com/conorbronsdon/op3-mcp), [apple-podcasts-mcp](https://github.com/conorbronsdon/apple-podcasts-mcp), [yt-analytics-mcp](https://github.com/conorbronsdon/yt-analytics-mcp), [gsc-mcp](https://github.com/conorbronsdon/gsc-mcp) and [podcastindex-mcp](https://github.com/conorbronsdon/podcastindex-mcp).
- [postlint-mcp](https://github.com/conorbronsdon/postlint-mcp): check a social post against each platform's real character limits.

## What I'm building

| | Project | What it does |
| --- | --- | --- |
| Context & memory | [agent-context-os](https://github.com/conorbronsdon/agent-context-os) | Keep identity, projects, decisions and session handoffs in reviewable Markdown, shared across Claude Code, Codex and other coding agents. Backed by Git. |
| | [agent-memory-kit](https://github.com/conorbronsdon/agent-memory-kit) | A read-only curator that finds rot and contradictions in agent memory and proposes evidence-cited diffs you review. |
| Check & prove | [context-drift](https://github.com/conorbronsdon/context-drift) | Keep files your agents read true - copied-fact drift, stale vendored skills, and AGENTS.md / CLAUDE.md / MEMORY.md content past a runtime's load limit.  |
| | [repo-audit](https://github.com/conorbronsdon/repo-audit) | For every claim that something is blocked or guaranteed, find the mechanism and grade it Enforced, Advisory or Guidance. |
| Write & publish | [avoid-ai-writing](https://github.com/conorbronsdon/avoid-ai-writing) | Audit and rewrite AI writing patterns. Also a [Chrome extension](https://chromewebstore.google.com/detail/avoid-ai-writing/blgifnkgdfbihjjclpddmjlnidbdihhl) and an [MCP server](https://github.com/conorbronsdon/avoid-ai-writing-mcp). |
| | [substack-mcp](https://github.com/conorbronsdon/substack-mcp) | Work on Substack drafts, Notes and analytics from an agent. |

More at [conorbronsdon.com/builds](https://conorbronsdon.com/builds?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme): MCP servers ([gws-mcp-server](https://github.com/conorbronsdon/gws-mcp-server) and the podcast servers), agent skills, writing and creator tools, archived Mojo libraries, and a few things built for fun.

## About me

Previously built developer ecosystems at [Modular](https://www.modular.com/) ([acquired by Qualcomm](https://www.modular.com/blog/qualcomm-completes-acquisition-of-modular)), [Galileo](https://galileo.ai/) ([acquired by Cisco](https://blogs.cisco.com/news/cisco-announces-the-intent-to-acquire-galileo)) and LinearB, and before that was an enterprise consultant at Microsoft, managed a congressional campaign, started (and sold) a small business, and other odds and ends. I write pre-seed and seed angel checks into AI infrastructure, developer tools and robotics ([more](https://conorbronsdon.com/angel-investing?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme)) and keep [ai-angels](https://github.com/conorbronsdon/ai-angels), a community list of active AI angels.

Away from that: Twilight Imperium, Age of Empires II, dancing, and a former chess nerd. I live in Tumwater, WA with my wife and our three cats.

[Podcast](https://chainofthought.show/?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme) | [Newsletter](https://newsletter.chainofthought.show/) | [Writing](https://conorbronsdon.com/?utm_source=github&utm_medium=referral&utm_campaign=repo-readme&utm_content=profile-readme) | [LinkedIn](https://www.linkedin.com/in/conorbronsdon/) | [X](https://x.com/conorbronsdon)
