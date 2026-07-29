import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import './CodexPortalPage.css';

type Resource = {
  title: string;
  description: string;
  category: string;
  level: '入门' | '进阶' | '前沿';
  href: string;
  source: '官方' | '社区';
  meta?: string;
  repo?: string;
};

type GitHubRepoSnapshot = {
  full_name: string;
  stargazers_count: number;
  open_issues_count: number;
  pushed_at: string;
  updated_at: string;
};

const officialResources: Resource[] = [
  {
    title: 'Codex 总览',
    description: '先建立产品全景：CLI、IDE、桌面应用与云端任务分别解决什么问题。',
    category: '基础',
    level: '入门',
    href: 'https://developers.openai.com/codex/overview',
    source: '官方',
  },
  {
    title: 'Codex CLI',
    description: '终端中的本地代理工作流、交互方式与日常命令，是自动化的最短入口。',
    category: '界面',
    level: '入门',
    href: 'https://developers.openai.com/codex/cli',
    source: '官方',
  },
  {
    title: 'Codex App',
    description: '多任务、长流程、工作树与可视化协作的桌面主场。',
    category: '界面',
    level: '入门',
    href: 'https://developers.openai.com/codex/app',
    source: '官方',
  },
  {
    title: 'AGENTS.md 指南',
    description: '把仓库约定、验证命令与边界写成离代码最近的持久指令。',
    category: '上下文',
    level: '进阶',
    href: 'https://developers.openai.com/codex/guides/agents-md',
    source: '官方',
  },
  {
    title: 'Skills',
    description: '把稳定流程封装为可复用的知识、脚本、参考资料与执行规范。',
    category: '扩展',
    level: '进阶',
    href: 'https://developers.openai.com/codex/skills',
    source: '官方',
  },
  {
    title: 'Plugins',
    description: '将 Skills、MCP、应用与资源打包为可安装能力单元。',
    category: '扩展',
    level: '前沿',
    href: 'https://developers.openai.com/codex/plugins',
    source: '官方',
  },
  {
    title: 'MCP',
    description: '为 Codex 接入实时工具和私有数据；把“知道”升级为“可查询、可行动”。',
    category: '连接',
    level: '进阶',
    href: 'https://developers.openai.com/codex/mcp',
    source: '官方',
  },
  {
    title: '配置参考',
    description: '查阅 config.toml 的模型、推理、沙箱、MCP、通知等完整配置面。',
    category: '配置',
    level: '前沿',
    href: 'https://developers.openai.com/codex/config-reference',
    source: '官方',
  },
];

const communityResources: Resource[] = [
  {
    title: 'Oh My Codex',
    description: '在 Codex 上叠加 hooks、agent teams 与 HUD 的高活跃增强层。',
    category: '编排',
    level: '前沿',
    href: 'https://github.com/Yeachan-Heo/oh-my-codex',
    source: '社区',
    meta: '32.2k ★ · TypeScript · 07/28 活跃',
    repo: 'Yeachan-Heo/oh-my-codex',
  },
  {
    title: 'CodexPlusPlus',
    description: '面向 Codex App 的 Rust 增强工具，关注桌面端体验与工作流效率。',
    category: '桌面增强',
    level: '前沿',
    href: 'https://github.com/BigPizzaV3/CodexPlusPlus',
    source: '社区',
    meta: '26.9k ★ · Rust · AGPL-3.0',
    repo: 'BigPizzaV3/CodexPlusPlus',
  },
  {
    title: 'CodexBar',
    description: '在菜单栏快速观察 Codex 与 Claude Code 用量，不需要重复登录。',
    category: '可观测性',
    level: '进阶',
    href: 'https://github.com/steipete/CodexBar',
    source: '社区',
    meta: '19.2k ★ · Swift · MIT',
    repo: 'steipete/CodexBar',
  },
  {
    title: 'Awesome Codex Skills',
    description: '面向 Codex CLI 与 API 的可复用技能集合，适合作为 Skill 设计样本库。',
    category: 'Skills',
    level: '进阶',
    href: 'https://github.com/composio-community/awesome-codex-skills',
    source: '社区',
    meta: '15.3k ★ · 07/26 更新',
    repo: 'composio-community/awesome-codex-skills',
  },
  {
    title: 'Awesome Codex Subagents',
    description: '130+ 专业子代理角色，覆盖工程、数据、安全、DevOps 等场景。',
    category: '多代理',
    level: '前沿',
    href: 'https://github.com/VoltAgent/awesome-codex-subagents',
    source: '社区',
    meta: '5.8k ★ · MIT · 130+ agents',
    repo: 'VoltAgent/awesome-codex-subagents',
  },
  {
    title: 'Codexia',
    description: '轻量代理工作站：任务调度、Git worktree、远程控制与 Skills 管理。',
    category: '工作站',
    level: '前沿',
    href: 'https://github.com/milisp/codexia',
    source: '社区',
    meta: '854 ★ · TypeScript · AGPL-3.0',
    repo: 'milisp/codexia',
  },
];

const practices = [
  {
    id: 'context',
    number: '01',
    title: '上下文工程',
    summary: '不是写更长的 prompt，而是把正确约束放到正确层级。',
    points: ['任务级：目标、范围、验收标准', '仓库级：AGENTS.md 与本地命令', '流程级：Skill + 参考资料 + 脚本'],
    accent: 'mint',
  },
  {
    id: 'verification',
    number: '02',
    title: '验证驱动',
    summary: '让 Codex 对结果负责，而不仅是对代码生成负责。',
    points: ['先定义可观察的完成条件', '构建、测试、视觉检查按风险分层', '报告证据、限制与未覆盖面'],
    accent: 'amber',
  },
  {
    id: 'parallel',
    number: '03',
    title: '并行委派',
    summary: '只把独立、边界清晰、能同时推进的工作交给子代理。',
    points: ['研究 / 实现 / 验证可拆分', '共享文件时明确所有权', '主代理负责最终集成与冲突处理'],
    accent: 'violet',
  },
  {
    id: 'interfaces',
    number: '04',
    title: '界面匹配',
    summary: 'CLI、IDE、App、Cloud 各有主场，切面比模型更重要。',
    points: ['CLI：脚本化与终端流', 'IDE：局部编辑与即时上下文', 'App / Cloud：长任务、并行与审阅'],
    accent: 'blue',
  },
];

const playbooks = [
  {
    title: '陌生仓库接管',
    time: '15–30 min',
    steps: ['读取 AGENTS.md 与包清单', '定位入口、测试与部署路径', '跑最小健康检查', '生成风险地图与第一批小改动'],
  },
  {
    title: '高质量功能交付',
    time: '1–4 h',
    steps: ['写清用户结果与非目标', '检索相邻实现与约定', '小步实现并保留现有架构', '按风险验证后提交可审阅差异'],
  },
  {
    title: '复杂故障诊断',
    time: '30–90 min',
    steps: ['复现并固定输入', '从症状追到最小失败边界', '用证据排除相邻假设', '先解释根因，再决定是否修复'],
  },
];

const promptKits = [
  {
    title: '功能实现',
    label: 'BUILD',
    code: `目标：在 <范围> 内完成 <用户结果>。

约束：
- 保持现有架构与风格
- 不修改 <明确非目标>
- 先读取 AGENTS.md 与相邻实现

验收：
1. <可观察行为>
2. <错误/边界行为>
3. 运行 <验证命令>

完成后说明：改了什么、如何验证、剩余风险。`,
  },
  {
    title: '根因诊断',
    label: 'DEBUG',
    code: `诊断 <症状>，暂不修改代码。

请：
1. 建立最小复现
2. 沿数据流定位第一个错误状态
3. 用日志/测试/代码路径支持结论
4. 区分根因、触发条件与表面症状
5. 给出最小修复面与验证建议`,
  },
  {
    title: '审阅与挑战',
    label: 'REVIEW',
    code: `审阅当前分支相对 <基线> 的变更。

重点检查：正确性、回归、数据安全、并发、可访问性、
构建部署与缺失测试。只报告可行动问题，按严重度排序，
标明文件和紧凑行范围。若没有问题，说明残余风险。`,
  },
];

const glossary = [
  ['AGENTS.md', '离代码最近的持久仓库指令；可按目录嵌套覆盖。'],
  ['Skill', '可复用任务流程，通常包含 SKILL.md、参考资料、脚本或资产。'],
  ['Plugin', '可安装能力包，可组合 Skills、MCP、应用、hooks 与资源。'],
  ['MCP', '模型上下文协议；将外部数据和可执行工具接入 Codex。'],
  ['Automation', '按时间或周期触发的任务、提醒、监控或跟进。'],
  ['Hook', '在工具、命令或文件编辑等生命周期节点执行的机械约束。'],
  ['Worktree', '同一 Git 仓库的独立工作目录，适合并行任务隔离。'],
  ['Sandbox', '限制文件系统、网络和命令权限的执行边界。'],
];

const checklistItems = [
  '目标是可观察的用户结果',
  '范围与非目标已经明确',
  '仓库约定已读取',
  '验证方式与风险匹配',
  '第三方依赖已检查许可证',
];

function ArrowIcon() {
  return <span aria-hidden="true">↗</span>;
}

function compactNumber(value: number) {
  return new Intl.NumberFormat('zh-CN', {
    notation: value >= 1000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(value);
}

function relativeTime(value: string) {
  const milliseconds = new Date(value).getTime() - Date.now();
  const formatter = new Intl.RelativeTimeFormat('zh-CN', { numeric: 'auto' });
  const minutes = Math.round(milliseconds / 60_000);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, 'hour');
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return formatter.format(days, 'day');
  const months = Math.round(days / 30);
  return formatter.format(months, 'month');
}

export function CodexPortalPage() {
  const [query, setQuery] = useState('');
  const [resourceFilter, setResourceFilter] = useState<'全部' | '官方' | '社区'>('全部');
  const [copied, setCopied] = useState<string | null>(null);
  const [checked, setChecked] = useState<boolean[]>(checklistItems.map(() => false));
  const [liveProjects, setLiveProjects] = useState<Record<string, GitHubRepoSnapshot>>({});
  const [liveStatus, setLiveStatus] = useState<'loading' | 'live' | 'partial' | 'fallback'>('loading');
  const [liveUpdatedAt, setLiveUpdatedAt] = useState<Date | null>(null);

  const fetchLiveProjects = useCallback(async () => {
    setLiveStatus('loading');
    const results = await Promise.allSettled(
      communityResources.map(async (project) => {
        if (!project.repo) throw new Error('Missing repository');
        const response = await fetch(`https://api.github.com/repos/${project.repo}`, {
          headers: { Accept: 'application/vnd.github+json' },
          cache: 'no-store',
        });
        if (!response.ok) throw new Error(`GitHub ${response.status}`);
        return (await response.json()) as GitHubRepoSnapshot;
      }),
    );

    const snapshots = results.reduce<Record<string, GitHubRepoSnapshot>>((collection, result) => {
      if (result.status === 'fulfilled') collection[result.value.full_name] = result.value;
      return collection;
    }, {});
    const successful = Object.keys(snapshots).length;
    if (successful > 0) {
      setLiveProjects(snapshots);
      setLiveUpdatedAt(new Date());
      setLiveStatus(successful === communityResources.length ? 'live' : 'partial');
    } else {
      setLiveStatus('fallback');
    }
  }, []);

  useEffect(() => {
    void fetchLiveProjects();
    const refreshTimer = window.setInterval(() => void fetchLiveProjects(), 15 * 60 * 1000);
    return () => window.clearInterval(refreshTimer);
  }, [fetchLiveProjects]);

  const resources = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return [...officialResources, ...communityResources].filter((item) => {
      const matchesSource = resourceFilter === '全部' || item.source === resourceFilter;
      const matchesQuery =
        !normalized ||
        `${item.title} ${item.description} ${item.category} ${item.level}`.toLowerCase().includes(normalized);
      return matchesSource && matchesQuery;
    });
  }, [query, resourceFilter]);

  const copyPrompt = async (title: string, code: string) => {
    await navigator.clipboard.writeText(code);
    setCopied(title);
    window.setTimeout(() => setCopied(null), 1600);
  };

  const progress = Math.round((checked.filter(Boolean).length / checked.length) * 100);
  const liveNews = useMemo(
    () =>
      communityResources
        .map((project) => ({
          project,
          snapshot: project.repo ? liveProjects[project.repo] : undefined,
        }))
        .filter((item): item is { project: Resource; snapshot: GitHubRepoSnapshot } => Boolean(item.snapshot))
        .sort((a, b) => new Date(b.snapshot.pushed_at).getTime() - new Date(a.snapshot.pushed_at).getTime())
        .slice(0, 3),
    [liveProjects],
  );

  return (
    <div className="codex-portal">
      <header className="codex-topbar">
        <Link className="codex-brand" to="/" aria-label="返回 BEME 首页">
          <span className="codex-brand__mark">C</span>
          <span>CODEX ATLAS</span>
        </Link>
        <nav className="codex-topnav" aria-label="页面目录">
          <a href="#method">方法</a>
          <a href="#playbooks">工作流</a>
          <a href="#prompts">提示词</a>
          <a href="#radar">项目雷达</a>
          <a href="#library">资料库</a>
        </nav>
        <a className="codex-docs-link" href="https://developers.openai.com/codex/" target="_blank" rel="noreferrer">
          官方文档 <ArrowIcon />
        </a>
      </header>

      <main>
        <section className="codex-hero">
          <div className="codex-hero__grid" aria-hidden="true" />
          <div className="codex-hero__eyebrow">
            <span className="pulse-dot" />
            2026.07 前沿实践快照 · 中文
          </div>
          <h1>
            把 Codex 从聊天框
            <br />
            升级为<span>工程系统</span>
          </h1>
          <p className="codex-hero__lede">
            一份持续演化的实战地图：从上下文、验证、Skills、MCP，到多代理协作与自动化。
            少一点咒语，多一点可复现的系统设计。
          </p>
          <div className="codex-hero__actions">
            <a className="primary-action" href="#method">开始探索 <span>↓</span></a>
            <a className="secondary-action" href="#prompts">复制实战模板</a>
          </div>
          <div className="codex-signal-row">
            <div><strong>08</strong><span>官方主题</span></div>
            <div><strong>06</strong><span>社区项目</span></div>
            <div><strong>03</strong><span>交付剧本</span></div>
            <div><strong>05</strong><span>发布前护栏</span></div>
          </div>
          <aside className="codex-hero__terminal" aria-label="Codex 工作流示例">
            <div className="terminal-title"><span /><span /><span /><em>WORKFLOW.md</em></div>
            <code><b>01</b> map the system</code>
            <code><b>02</b> make scope explicit</code>
            <code><b>03</b> change the smallest surface</code>
            <code><b>04</b> verify at the risk boundary</code>
            <code className="terminal-active"><b>05</b> leave evidence <i>█</i></code>
          </aside>
        </section>

        <section className="codex-ticker" aria-label="核心原则">
          <span>CONTEXT IS ARCHITECTURE</span><i>✦</i>
          <span>VERIFY THE OUTCOME</span><i>✦</i>
          <span>TOOLS OVER GUESSWORK</span><i>✦</i>
          <span>SMALLEST CORRECT SURFACE</span>
        </section>

        <section className="codex-section" id="method">
          <div className="section-heading">
            <div><span className="section-kicker">01 / OPERATING SYSTEM</span><h2>四个高杠杆方法</h2></div>
            <p>Codex 的上限通常不由一句提示词决定，而由上下文结构、反馈回路和任务边界共同决定。</p>
          </div>
          <div className="practice-grid">
            {practices.map((practice) => (
              <article className={`practice-card practice-card--${practice.accent}`} key={practice.id}>
                <span className="practice-card__number">{practice.number}</span>
                <div className="practice-card__icon" aria-hidden="true">{practice.title.slice(0, 1)}</div>
                <h3>{practice.title}</h3>
                <p>{practice.summary}</p>
                <ul>{practice.points.map((point) => <li key={point}>{point}</li>)}</ul>
              </article>
            ))}
          </div>
        </section>

        <section className="codex-section codex-section--dark" id="playbooks">
          <div className="section-heading section-heading--dark">
            <div><span className="section-kicker">02 / PLAYBOOKS</span><h2>从请求到证据的交付剧本</h2></div>
            <p>复杂任务不靠“放手一搏”，而靠一条能持续缩小不确定性的路径。</p>
          </div>
          <div className="playbook-grid">
            {playbooks.map((playbook, index) => (
              <article className="playbook" key={playbook.title}>
                <header><span>0{index + 1}</span><em>{playbook.time}</em></header>
                <h3>{playbook.title}</h3>
                <ol>
                  {playbook.steps.map((step, stepIndex) => (
                    <li key={step}><b>{stepIndex + 1}</b><span>{step}</span></li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
          <div className="surface-map">
            <div className="surface-map__intro"><span>选择最小持久面</span><h3>把规则放在哪里？</h3></div>
            {[
              ['一次任务', 'Prompt', '只对当前目标生效'],
              ['一个仓库', 'AGENTS.md', '团队约定与验证命令'],
              ['重复流程', 'Skill', '知识 + 脚本 + 资产'],
              ['外部系统', 'MCP', '实时数据与可执行动作'],
              ['机械强制', 'Hook', '生命周期守门'],
            ].map(([scope, surface, detail]) => (
              <div className="surface-map__item" key={surface}>
                <span>{scope}</span><strong>{surface}</strong><small>{detail}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="codex-section" id="prompts">
          <div className="section-heading">
            <div><span className="section-kicker">03 / PROMPT KITS</span><h2>可复制的任务契约</h2></div>
            <p>好的提示词像一个小型规格说明：目标明确、边界清楚、结果可验证。</p>
          </div>
          <div className="prompt-grid">
            {promptKits.map((prompt) => (
              <article className="prompt-card" key={prompt.title}>
                <header><span>{prompt.label}</span><h3>{prompt.title}</h3>
                  <button onClick={() => copyPrompt(prompt.title, prompt.code)}>
                    {copied === prompt.title ? '已复制 ✓' : '复制'}
                  </button>
                </header>
                <pre>{prompt.code}</pre>
              </article>
            ))}
          </div>
        </section>

        <section className="codex-section codex-radar" id="radar">
          <div className="section-heading">
            <div><span className="section-kicker">04 / COMMUNITY RADAR</span><h2>三方项目与生态信号</h2></div>
            <p>项目指标在访问时从 GitHub 实时读取，并每 15 分钟自动刷新；方法判断仍由人工校准。采用前请审查源码、权限与许可证。</p>
          </div>
          <div className="live-data-bar" aria-live="polite">
            <div className={`live-data-status live-data-status--${liveStatus}`}>
              <span />
              {liveStatus === 'loading' && '正在连接 GitHub'}
              {liveStatus === 'live' && '实时数据已连接'}
              {liveStatus === 'partial' && '部分实时 · 部分快照'}
              {liveStatus === 'fallback' && 'GitHub 暂不可用 · 使用快照'}
            </div>
            <p>
              {liveUpdatedAt
                ? `本页更新于 ${liveUpdatedAt.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                : '静态快照校准于 2026-07-28'}
            </p>
            <button type="button" onClick={() => void fetchLiveProjects()} disabled={liveStatus === 'loading'}>
              {liveStatus === 'loading' ? '刷新中…' : '立即刷新 ↻'}
            </button>
          </div>
          <div className="radar-feature">
            <div className="radar-orbit" aria-hidden="true"><span>CODEX</span><i /><i /><i /></div>
            <div>
              <span className="radar-label">本月信号</span>
              <h3>生态正在从“提示词合集”走向“可组合的代理基础设施”</h3>
              <p>Hooks、团队编排、可观测性、工作树隔离与可安装 Skills 成为高活跃方向。选择社区工具时，优先看更新频率、权限模型与退出成本。</p>
              <div className="news-flashes">
                {liveNews.length > 0 ? (
                  liveNews.map(({ project, snapshot }) => (
                    <span key={snapshot.full_name}>
                      <b>{relativeTime(snapshot.pushed_at)}</b>
                      {project.title} 有更新 · ★ {compactNumber(snapshot.stargazers_count)}
                    </span>
                  ))
                ) : (
                  <>
                    <span><b>快照</b> Oh My Codex 与 CodexBar 保持活跃</span>
                    <span><b>快照</b> Awesome Codex Skills 持续扩充工作流样本</span>
                    <span><b>趋势</b> 专业子代理集合推动角色化分工</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="project-grid">
            {communityResources.map((project, index) => (
              <a className="project-card" href={project.href} target="_blank" rel="noreferrer" key={project.title}>
                <header><span>0{index + 1}</span><em>{project.category}</em><ArrowIcon /></header>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <small>
                  {project.repo && liveProjects[project.repo]
                    ? `★ ${compactNumber(liveProjects[project.repo].stargazers_count)} · ${relativeTime(liveProjects[project.repo].pushed_at)}推送 · ${liveProjects[project.repo].open_issues_count} 个开放事项`
                    : project.meta}
                </small>
              </a>
            ))}
          </div>
          <p className="community-disclaimer">实时数据来自 GitHub 公共 API，可能受匿名访问频率限制；失败时自动保留可信快照。社区项目不由 OpenAI 审核或背书，星标不是安全证明。</p>
        </section>

        <section className="codex-section codex-library" id="library">
          <div className="section-heading">
            <div><span className="section-kicker">05 / KNOWLEDGE INDEX</span><h2>可搜索资料库</h2></div>
            <p>官方文档负责事实，社区项目负责探索；两者在这里明确分轨。</p>
          </div>
          <div className="library-toolbar">
            <label>
              <span aria-hidden="true">⌕</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索 Skills、MCP、配置、工作站…" />
            </label>
            <div className="filter-tabs" role="group" aria-label="资料来源">
              {(['全部', '官方', '社区'] as const).map((filter) => (
                <button className={resourceFilter === filter ? 'active' : ''} onClick={() => setResourceFilter(filter)} key={filter}>
                  {filter}
                </button>
              ))}
            </div>
          </div>
          <div className="resource-list">
            {resources.map((resource) => (
              <a href={resource.href} target="_blank" rel="noreferrer" className="resource-row" key={`${resource.source}-${resource.title}`}>
                <span className={`source-badge source-badge--${resource.source === '官方' ? 'official' : 'community'}`}>{resource.source}</span>
                <div><h3>{resource.title}</h3><p>{resource.description}</p></div>
                <div className="resource-tags"><span>{resource.category}</span><span>{resource.level}</span></div>
                <ArrowIcon />
              </a>
            ))}
            {resources.length === 0 && <p className="empty-state">没有匹配结果，换一个关键词试试。</p>}
          </div>
        </section>

        <section className="codex-section codex-reference">
          <div className="reference-grid">
            <div>
              <span className="section-kicker">06 / GLOSSARY</span>
              <h2>一分钟术语表</h2>
              <dl>
                {glossary.map(([term, description]) => (
                  <div key={term}><dt>{term}</dt><dd>{description}</dd></div>
                ))}
              </dl>
            </div>
            <aside className="shipping-checklist">
              <span className="section-kicker">BEFORE YOU SHIP</span>
              <h2>发布前护栏</h2>
              <div className="progress-label"><span>完成度</span><strong>{progress}%</strong></div>
              <div className="progress-track"><i style={{ width: `${progress}%` }} /></div>
              <ul>
                {checklistItems.map((item, index) => (
                  <li key={item}>
                    <label>
                      <input
                        type="checkbox"
                        checked={checked[index]}
                        onChange={() => setChecked((items) => items.map((value, itemIndex) => itemIndex === index ? !value : value))}
                      />
                      <span>{item}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <p>清单状态只保留在当前页面会话中。</p>
            </aside>
          </div>
        </section>
      </main>

      <footer className="codex-footer">
        <div><span className="codex-brand__mark">C</span><strong>CODEX ATLAS</strong></div>
        <p>独立学习门户 · 内容校准于 2026-07-28 · 以 OpenAI 官方文档为事实源</p>
        <a href="#top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>回到顶部 ↑</a>
      </footer>
    </div>
  );
}
