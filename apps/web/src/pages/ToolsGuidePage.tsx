import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppHeader } from '../components/layout/AppHeader';
import { toolsGuideDataset } from '../config/toolsguide';
import './ToolsGuidePage.css';

const ALL_CATEGORY_ID = 'all';
const QUICK_QUERIES = ['代码', 'PDF', '会议', '自动化', '翻译', '知识库', '图片', '本地模型'];

export function ToolsGuidePage() {
  const [keyword, setKeyword] = useState('');
  const [categoryId, setCategoryId] = useState(ALL_CATEGORY_ID);
  const [selectedToolId, setSelectedToolId] = useState<string | null>(null);

  const normalizedKeyword = keyword.trim().toLowerCase();

  const filteredTools = useMemo(() => {
    return toolsGuideDataset.tools.filter((tool) => {
      const matchesKeyword = normalizedKeyword ? tool.searchText.includes(normalizedKeyword) : true;
      const matchesCategory = categoryId === ALL_CATEGORY_ID ? true : tool.categoryIds.includes(categoryId);
      return matchesKeyword && matchesCategory;
    });
  }, [categoryId, normalizedKeyword]);

  useEffect(() => {
    if (filteredTools.length === 0) {
      setSelectedToolId(null);
      return;
    }

    if (!filteredTools.some((tool) => tool.id === selectedToolId)) {
      setSelectedToolId(filteredTools[0].id);
    }
  }, [filteredTools, selectedToolId]);

  const selectedTool = useMemo(() => {
    return filteredTools.find((tool) => tool.id === selectedToolId) ?? null;
  }, [filteredTools, selectedToolId]);

  const recommendedPersonaStacks = useMemo(() => {
    if (!selectedTool) {
      return toolsGuideDataset.personaStacks.slice(0, 3);
    }

    const toolName = selectedTool.name.toLowerCase();

    const matches = toolsGuideDataset.personaStacks.filter((persona) =>
      `${persona.coreStack} ${persona.focus}`.toLowerCase().includes(toolName),
    );

    return (matches.length > 0 ? matches : toolsGuideDataset.personaStacks).slice(0, 3);
  }, [selectedTool]);

  const suggestedMinimumStack = useMemo(() => {
    if (!selectedTool) {
      return toolsGuideDataset.minimumStack.slice(0, 4);
    }

    const toolName = selectedTool.name.toLowerCase();
    const matches = toolsGuideDataset.minimumStack.filter((item) =>
      `${item.slot} ${item.recommendation}`.toLowerCase().includes(toolName),
    );

    return (matches.length > 0 ? matches : toolsGuideDataset.minimumStack).slice(0, 4);
  }, [selectedTool]);

  const activeCategory = toolsGuideDataset.categories.find((category) => category.id === categoryId) ?? null;

  const handleQuickQuery = (query: string) => {
    setKeyword(query);
  };

  const handleReset = () => {
    setKeyword('');
    setCategoryId(ALL_CATEGORY_ID);
  };

  return (
    <section className="tools-guide-page">
      <div className="tools-guide-page__shell">
        <div className="tools-guide-page__topbar">
          <AppHeader />
        </div>

        <header className="tools-guide-page__hero">
          <div className="tools-guide-page__eyebrow">toolsguide</div>
          <h1 className="tools-guide-page__title">工具指南</h1>
          <div className="tools-guide-page__meta">
            <span>更新时间：{toolsGuideDataset.updatedAt || '未标注'}</span>
            <span>{toolsGuideDataset.categories.length} 个分类</span>
            <span>{toolsGuideDataset.tools.length} 个工具</span>
            <span>{filteredTools.length} 条结果</span>
          </div>
        </header>

        <section className="tools-guide-page__search-card" aria-label="搜索工具">
          <div className="tools-guide-page__search-main">
            <label className="tools-guide-page__search-field">
              <span>搜索</span>
              <input
                type="search"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="代码、PDF、会议、自动化、翻译、知识库"
              />
            </label>

            <div className="tools-guide-page__actions">
              <button type="button" onClick={handleReset}>
                重置筛选
              </button>
            </div>
          </div>

          <div className="tools-guide-page__quick-row">
            <span>快捷</span>
            <div className="tools-guide-page__chip-list">
              {QUICK_QUERIES.map((query) => (
                <button key={query} type="button" className="tools-guide-page__chip" onClick={() => handleQuickQuery(query)}>
                  {query}
                </button>
              ))}
            </div>
          </div>

          <div className="tools-guide-page__quick-row">
            <span>分类</span>
            <div className="tools-guide-page__chip-list">
              <button
                type="button"
                className={categoryId === ALL_CATEGORY_ID ? 'tools-guide-page__chip active' : 'tools-guide-page__chip'}
                onClick={() => setCategoryId(ALL_CATEGORY_ID)}
              >
                全部分类
              </button>
              {toolsGuideDataset.categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={categoryId === category.id ? 'tools-guide-page__chip active' : 'tools-guide-page__chip'}
                  onClick={() => setCategoryId(category.id)}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="tools-guide-page__stats-grid" aria-label="数据概览">
          <article className="tools-guide-page__stat-card">
            <span className="tools-guide-page__stat-label">当前</span>
            <strong>{activeCategory ? activeCategory.name : '全部'}</strong>
            <p>{activeCategory ? activeCategory.useCases : '全部分类'}</p>
          </article>
          <article className="tools-guide-page__stat-card">
            <span className="tools-guide-page__stat-label">结果</span>
            <strong>{filteredTools.length}</strong>
            <p>当前命中</p>
          </article>
          <article className="tools-guide-page__stat-card">
            <span className="tools-guide-page__stat-label">推荐</span>
            <strong>{recommendedPersonaStacks[0]?.persona ?? '通用用户'}</strong>
            <p>优先组合</p>
          </article>
        </section>

        <section className="tools-guide-page__results-layout">
          <div className="tools-guide-page__results-column">
            <div className="tools-guide-page__section-card">
              <div className="tools-guide-page__section-header">
                <div>
                  <h2>查询结果</h2>
                </div>
                <p>{filteredTools.length > 0 ? `${filteredTools.length} 条` : '无结果'}</p>
              </div>

              {filteredTools.length > 0 ? (
                <div className="tools-guide-page__result-list">
                  {filteredTools.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      className={
                        selectedTool?.id === tool.id
                          ? 'tools-guide-page__result-card active'
                          : 'tools-guide-page__result-card'
                      }
                      onClick={() => setSelectedToolId(tool.id)}
                    >
                      <div className="tools-guide-page__result-header">
                        <h3>{tool.name}</h3>
                        <span>{tool.categories.length} 个场景</span>
                      </div>
                      <p className="tools-guide-page__result-summary">{tool.summary}</p>
                      <div className="tools-guide-page__result-tags">
                        {tool.categories.slice(0, 3).map((category) => (
                          <span key={`${tool.id}-${category}`}>{category}</span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="tools-guide-page__empty">
                  <h3>没有找到匹配工具</h3>
                  <p>试试更短的关键词，或切回全部分类。</p>
                  <button type="button" onClick={handleReset}>
                    重置
                  </button>
                </div>
              )}
            </div>
          </div>

          <aside className="tools-guide-page__detail-column">
            <div className="tools-guide-page__section-card tools-guide-page__detail-card">
              <div className="tools-guide-page__section-header">
                <div>
                  <h2>{selectedTool ? selectedTool.name : '工具详情'}</h2>
                </div>
                <p>{selectedTool ? `${selectedTool.categories.length} 个分类` : '未选择'}</p>
              </div>

              {selectedTool ? (
                <div className="tools-guide-page__detail-content">
                  <div className="tools-guide-page__detail-block">
                    <h3>简介</h3>
                    <p>{selectedTool.summary}</p>
                  </div>

                  <div className="tools-guide-page__detail-block">
                    <h3>分类</h3>
                    <div className="tools-guide-page__tag-list">
                      {selectedTool.categories.map((category) => (
                        <span key={`${selectedTool.id}-${category}`}>{category}</span>
                      ))}
                    </div>
                  </div>

                  <div className="tools-guide-page__detail-block">
                    <h3>场景</h3>
                    <ul className="tools-guide-page__bullet-list">
                      {selectedTool.useCases.map((useCase) => (
                        <li key={`${selectedTool.id}-${useCase}`}>{useCase}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="tools-guide-page__detail-block">
                    <h3>说明</h3>
                    <ul className="tools-guide-page__bullet-list">
                      {selectedTool.descriptions.map((description) => (
                        <li key={`${selectedTool.id}-${description}`}>{description}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="tools-guide-page__empty tools-guide-page__empty--compact">
                  <p>从左侧选择一个工具。</p>
                </div>
              )}
            </div>
          </aside>
        </section>

        <section className="tools-guide-page__insight-grid">
          <div className="tools-guide-page__section-card">
            <div className="tools-guide-page__section-header">
              <div>
                <h2>推荐组合</h2>
              </div>
              <p>{recommendedPersonaStacks.length} 条</p>
            </div>

            <div className="tools-guide-page__persona-list">
              {recommendedPersonaStacks.map((persona) => (
                <article key={persona.id} className="tools-guide-page__persona-card">
                  <h3>{persona.persona}</h3>
                  <p className="tools-guide-page__persona-title">核心组合</p>
                  <p>{persona.coreStack}</p>
                  <p className="tools-guide-page__persona-title">重点能力</p>
                  <p>{persona.focus}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="tools-guide-page__section-card">
            <div className="tools-guide-page__section-header">
              <div>
                <h2>起步组合</h2>
              </div>
              <p>{suggestedMinimumStack.length} 条</p>
            </div>

            <div className="tools-guide-page__stack-list">
              {suggestedMinimumStack.map((item) => (
                <article key={item.id} className="tools-guide-page__stack-card">
                  <h3>{item.slot}</h3>
                  <p>{item.recommendation}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="tools-guide-page__section-card">
          <div className="tools-guide-page__section-header">
            <div>
              <h2>判断标准</h2>
            </div>
            <p>{toolsGuideDataset.selectionRules.length} 条</p>
          </div>

          <div className="tools-guide-page__rule-list">
            {toolsGuideDataset.selectionRules.map((rule) => (
              <article key={rule.id} className="tools-guide-page__rule-card">
                <p className="tools-guide-page__rule-id">{rule.id}</p>
                <h3>{rule.title}</h3>
                <p>{rule.description}</p>
              </article>
            ))}
          </div>
        </section>

        <footer className="tools-guide-page__footer">
          <Link to="/">回到首页</Link>
        </footer>
      </div>
    </section>
  );
}
