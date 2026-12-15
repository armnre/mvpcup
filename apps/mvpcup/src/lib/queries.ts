import { queryOptions } from '@tanstack/react-query';
import { getCriteriaWeights, getGallery, getHome, getMe, getProgram, getPublicResults, getStage } from './public.functions';
import { getMyTeam } from './team.functions';
import { getJudgeHome, getJudgeTeam } from './judge.functions';
import { getAdminData } from './admin.functions';

export const meQuery = queryOptions({ queryKey: ['me'], queryFn: () => getMe() });
export const homeQuery = queryOptions({ queryKey: ['teams', 'home'], queryFn: () => getHome() });
export const galleryQuery = queryOptions({ queryKey: ['teams', 'gallery'], queryFn: () => getGallery() });
export const programQuery = queryOptions({ queryKey: ['scheduleSlots', 'program'], queryFn: () => getProgram(), refetchInterval: 15000 });
export const resultsQuery = queryOptions({ queryKey: ['scores', 'results'], queryFn: () => getPublicResults() });
export const stageQuery = queryOptions({ queryKey: ['settings', 'stage'], queryFn: () => getStage(), refetchInterval: 5000 });
export const myTeamQuery = queryOptions({ queryKey: ['teams', 'mine'], queryFn: () => getMyTeam() });
export const judgeHomeQuery = queryOptions({ queryKey: ['scores', 'judge'], queryFn: () => getJudgeHome() });
export const judgeTeamQuery = (teamId: string) => queryOptions({ queryKey: ['scores', 'judge', teamId], queryFn: () => getJudgeTeam({ data: { teamId } }) });
export const weightsQuery = queryOptions({ queryKey: ['settings', 'weights'], queryFn: () => getCriteriaWeights() });
export const adminQuery = queryOptions({ queryKey: ['admin'], queryFn: () => getAdminData() });
