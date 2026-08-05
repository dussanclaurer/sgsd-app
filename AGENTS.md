## graphify

This project has a knowledge graph at `.graphify-corpus/graphify-out/` with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>" --graph .graphify-corpus/graphify-out/graph.json`. Use `graphify path "<A>" "<B>" --graph .graphify-corpus/graphify-out/graph.json` for relationships and `graphify explain "<concept>" --graph .graphify-corpus/graphify-out/graph.json` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty `.graphify-corpus/` files are expected after corpus preparation or graph updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If `.graphify-corpus/graphify-out/wiki/index.md` exists, use it for broad navigation instead of raw source browsing.
- Read `.graphify-corpus/graphify-out/GRAPH_REPORT.md` only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, regenerate the safe corpus and graph with `scripts/prepare_graphify.py`, `graphify extract .graphify-corpus --code-only`, and `graphify cluster-only .graphify-corpus --no-label`.
