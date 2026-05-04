# AGENTS.md
## OpenSpec + Superpowers 工作流
对于非平凡 feature，默认使用三段式组合流程：
1. Superpowers 探索性规划
2. OpenSpec 锁定规范
3. Superpowers 执行编码、测试、验证
4. OpenSpec 归档
## 强制规则
- 设计未确认前，不进入 OpenSpec。
- OpenSpec artifacts 未完成前，不进入编码。
- 行为变更默认使用 TDD。
- 完成前必须运行真实验证命令。
- 代码、测试、规范未对齐前，不归档。