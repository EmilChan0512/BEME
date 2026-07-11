import toolsGuideMarkdown from '../../docs/个人AI提效工具清单.md?raw';

type ParsedCategory = {
  id: string;
  order: number;
  name: string;
  useCases: string;
  tools: Array<{
    name: string;
    description: string;
  }>;
};

export type ToolsGuideCategory = {
  id: string;
  order: number;
  name: string;
  useCases: string;
  toolCount: number;
};

export type ToolsGuideTool = {
  id: string;
  name: string;
  categories: string[];
  categoryIds: string[];
  useCases: string[];
  descriptions: string[];
  summary: string;
  searchText: string;
};

export type ToolsGuidePersonaStack = {
  id: string;
  persona: string;
  coreStack: string;
  focus: string;
};

export type ToolsGuideMinimumStack = {
  id: string;
  slot: string;
  recommendation: string;
};

export type ToolsGuideSelectionRule = {
  id: string;
  title: string;
  description: string;
};

export type ToolsGuideDataset = {
  updatedAt: string;
  sourceTitle: string;
  categories: ToolsGuideCategory[];
  tools: ToolsGuideTool[];
  personaStacks: ToolsGuidePersonaStack[];
  minimumStack: ToolsGuideMinimumStack[];
  selectionRules: ToolsGuideSelectionRule[];
};

function parseBulletValue(line: string) {
  const content = line.replace(/^- /, '').trim();
  const separatorIndex = content.indexOf('：');

  if (separatorIndex === -1) {
    return {
      key: content,
      value: '',
    };
  }

  return {
    key: content.slice(0, separatorIndex).trim(),
    value: content.slice(separatorIndex + 1).trim(),
  };
}

function parseToolsGuide(markdown: string): ToolsGuideDataset {
  const lines = markdown.split(/\r?\n/);
  const categories: ParsedCategory[] = [];
  const personaStacks: ToolsGuidePersonaStack[] = [];
  const minimumStack: ToolsGuideMinimumStack[] = [];
  const selectionRules: ToolsGuideSelectionRule[] = [];

  let updatedAt = '';
  let sourceTitle = '个人 AI 提效工具清单';
  let currentCategory: ParsedCategory | null = null;
  let currentSectionNumber = 0;
  let currentPersona: ToolsGuidePersonaStack | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      continue;
    }

    if (line.startsWith('# ')) {
      sourceTitle = line.replace(/^# /, '').trim();
      continue;
    }

    if (line.startsWith('> 更新时间：')) {
      updatedAt = line.replace('> 更新时间：', '').trim();
      continue;
    }

    const sectionMatch = line.match(/^##\s+(\d+)\.\s+(.+)$/);
    if (sectionMatch) {
      currentSectionNumber = Number(sectionMatch[1]);
      currentCategory = null;
      currentPersona = null;

      if (currentSectionNumber >= 1 && currentSectionNumber <= 24) {
        currentCategory = {
          id: `category_${sectionMatch[1].padStart(2, '0')}`,
          order: currentSectionNumber,
          name: sectionMatch[2].trim(),
          useCases: '',
          tools: [],
        };
        categories.push(currentCategory);
      }

      continue;
    }

    if (currentCategory) {
      if (line.startsWith('适合：')) {
        currentCategory.useCases = line.replace('适合：', '').trim();
        continue;
      }

      if (line.startsWith('- ')) {
        const { key, value } = parseBulletValue(line);

        if (key && value) {
          currentCategory.tools.push({
            name: key,
            description: value,
          });
        }
      }

      continue;
    }

    if (currentSectionNumber === 25) {
      const personaMatch = line.match(/^###\s+(.+)$/);
      if (personaMatch) {
        currentPersona = {
          id: `persona_${personaStacks.length + 1}`,
          persona: personaMatch[1].trim(),
          coreStack: '',
          focus: '',
        };
        personaStacks.push(currentPersona);
        continue;
      }

      if (currentPersona && line.startsWith('- ')) {
        const { key, value } = parseBulletValue(line);

        if (key === '核心组合') {
          currentPersona.coreStack = value;
        }

        if (key === '重点能力') {
          currentPersona.focus = value;
        }
      }

      continue;
    }

    if (currentSectionNumber === 26 && line.startsWith('- ')) {
      const { key, value } = parseBulletValue(line);
      minimumStack.push({
        id: `minimum_stack_${minimumStack.length + 1}`,
        slot: key,
        recommendation: value,
      });
      continue;
    }

    if (currentSectionNumber === 27 && line.startsWith('- ')) {
      const { key, value } = parseBulletValue(line);
      selectionRules.push({
        id: `selection_rule_${selectionRules.length + 1}`,
        title: value ? key : `规则 ${selectionRules.length + 1}`,
        description: value || key,
      });
    }
  }

  const toolMap = new Map<string, ToolsGuideTool>();

  categories.forEach((category) => {
    category.tools.forEach((tool) => {
      const existing = toolMap.get(tool.name);

      if (existing) {
        if (!existing.categoryIds.includes(category.id)) {
          existing.categoryIds.push(category.id);
          existing.categories.push(category.name);
        }

        if (!existing.useCases.includes(category.useCases)) {
          existing.useCases.push(category.useCases);
        }

        if (!existing.descriptions.includes(tool.description)) {
          existing.descriptions.push(tool.description);
        }

        existing.summary = existing.descriptions.join(' / ');
        existing.searchText = [
          existing.name,
          existing.summary,
          existing.categories.join(' '),
          existing.useCases.join(' '),
        ]
          .join(' ')
          .toLowerCase();

        return;
      }

      toolMap.set(tool.name, {
        id: `tool_${String(toolMap.size + 1).padStart(3, '0')}`,
        name: tool.name,
        categories: [category.name],
        categoryIds: [category.id],
        useCases: category.useCases ? [category.useCases] : [],
        descriptions: [tool.description],
        summary: tool.description,
        searchText: [tool.name, tool.description, category.name, category.useCases].join(' ').toLowerCase(),
      });
    });
  });

  return {
    updatedAt,
    sourceTitle,
    categories: categories.map((category) => ({
      id: category.id,
      order: category.order,
      name: category.name,
      useCases: category.useCases,
      toolCount: category.tools.length,
    })),
    tools: Array.from(toolMap.values()),
    personaStacks,
    minimumStack,
    selectionRules,
  };
}

export const toolsGuideDataset = parseToolsGuide(toolsGuideMarkdown);
