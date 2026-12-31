# FARES BADRI AI MEGA SYSTEM

## Approved direction
- 3D virtual headquarters, MEGA scope, safe autonomy.
- Preserve current website, Supabase Auth, team roles, courses, community, payments and audit data.
- External actions, publishing, payments, account changes and production deployments require owner approval.

## Phase 1 (this branch)
An isolated `/ai-world/` experience protected by the existing `accept_team_invitation` and `current_team_role` checks. It includes an interactive Three.js office scene, department navigation and a digital staff roster. The task list is a local-only demonstration and does not call an LLM, mutate the database, publish content or execute external actions.

## Next phases
1. Additive Supabase tables for departments, agents, task queue, events and approval requests, with RLS tied to existing team roles. `view` remains read-only.
2. Server-side orchestration endpoint; provider credentials stored only as Edge Function secrets.
3. Bounded tools, read-only research and draft generation first; approval gates before writes or external actions.
4. Swarm dependencies, budgets, retries, timeouts, cancellation and audit trail.
5. Daily maintenance only after CI, monitoring, backups and rollback exist.

The current task runner is deliberately a simulation and must not be described as a real autonomous AI agent until model integration, server execution, policy checks, persistence and tests are implemented.
