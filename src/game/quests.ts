import type { QuestObjective, ZoneId } from '../types';

export interface QuestEvalContext {
  zoneId: ZoneId;
  credits: number;
  energy: number;
  gigsCompleted: number;
  interactedIds: Set<string>;
}

export function createInitialQuests(completedIds: string[] = []): QuestObjective[] {
  const completed = new Set(completedIds);
  const defs: Array<{ id: string; title: string; rewardCredits: number }> = [
    { id: 'visit_street', title: 'Step out to Neon Street District', rewardCredits: 40 },
    { id: 'explore_home', title: 'Visit Sky Lounge or Cyber Lab', rewardCredits: 50 },
    { id: 'first_gig', title: 'Complete a Cyberdeck gig', rewardCredits: 75 },
    { id: 'stack_credits', title: 'Reach €$350 Eurodollars', rewardCredits: 100 }
  ];

  return defs.map((d) => ({
    ...d,
    completed: completed.has(d.id)
  }));
}

export function evaluateQuests(
  quests: QuestObjective[],
  ctx: QuestEvalContext
): { quests: QuestObjective[]; newlyCompleted: QuestObjective[] } {
  const newlyCompleted: QuestObjective[] = [];
  const next = quests.map((q) => {
    if (q.completed) return q;

    let done = false;
    if (q.id === 'visit_street' && ctx.zoneId === 'street') done = true;
    if (q.id === 'explore_home' && (ctx.zoneId === 'lounge' || ctx.zoneId === 'lab')) done = true;
    if (q.id === 'first_gig' && ctx.gigsCompleted >= 1) done = true;
    if (q.id === 'stack_credits' && ctx.credits >= 350) done = true;

    if (done) {
      const finished = { ...q, completed: true };
      newlyCompleted.push(finished);
      return finished;
    }
    return q;
  });

  return { quests: next, newlyCompleted };
}
