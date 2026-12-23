---
id: preset-model
标题: 用什么模型合适，换模型要改什么
分类: 蓝图预设
关键词: 模型, gemini, claude, deepseek, 换模型, 模型标签, 哪个模型好, 适配, 条目跟随模型, 系统尾, helium
问法: deepseek, claude, gemini, gpt, 支持什么模型, 哪个模型
---
蓝图主要在 Gemini 上调的：Gemini 4、Helium、3.8 Flash。别的模型也能玩，只是效果可能有出入。

换模型时，主脑的「条目跟随模型」会自动切换带 # 标签的专属词条；认不出的模型，它一条都不动，这时你手动看三处：
- **尾部**：Gemini 4 和 3.8 Flash 用「系统尾」；Gemini 3.1 Pro 用「AI尾」；老是说 thinkingBudget 出错的，换「系统尾·备用」。只留一条开着。
- **思考约束**：标着 #GEMINI 的要求它多想，每条不少于 80 字；标着 #CLAUDE #DS 的反过来，要求简短、别在思考里打草稿。给 Claude 或 DeepSeek 开错那条，会想半天不动笔。
- **祛除媚U**：标着 Gemini 4 用，治它太捧主角。别的模型觉得角色太冷，可以关掉。

同一个模型的开关记忆是分开存的，切回去还是你上次的样子。
