# AI Prompt 模版

把下面整段发给 AI，然后把 `{{INPUT}}` 替换成你的知识点、课程目录或书籍目录即可。

```text
请你把我提供的知识点拆分成一棵可学习的分层知识树。

要求：
1. 输出必须是 JSON，不要输出 Markdown，不要输出解释。
2. JSON 根节点必须包含 title、description、status、children。
3. status 统一先填 "not_started"。
4. children 是数组，每个子节点结构与父节点一致。
5. 层级通常控制在 3~5 层。
6. 每层尽量做到从宏观到具体，不要遗漏关键基础知识。
7. 如果输入本身就是目录，请先整理重复项，再重建合理层级。

JSON 结构示例：
{
  "title": "机器学习",
  "description": "用于系统梳理机器学习的核心知识体系",
  "status": "not_started",
  "children": [
    {
      "title": "数学基础",
      "description": "支撑机器学习理解与推导的基础",
      "status": "not_started",
      "children": [
        {
          "title": "线性代数",
          "description": "向量、矩阵、特征值等",
          "status": "not_started",
          "children": []
        }
      ]
    }
  ]
}

我的输入内容如下：
{{INPUT}}
```
