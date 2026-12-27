import { GameState, HoleDraft, HoleResult, PlayerId } from '../types';
import { grossScoreOf } from './handicap';
import { getRoundHoleSequence } from './holeSequence';
import { availablePushAt } from './push';
import { computeRankingForHole } from './teamRanking';
import { computeTeamPairs } from './threePlayerMode';

export type HoleDrafts = Record<number, HoleDraft>;
export type HoleInputPatch = Partial<Pick<HoleDraft, 'par' | 'scores' | 'pushCounts' | 'teamAssignments' | 'nearPinWinnerId'>>;

type RoundState = Pick<GameState, 'players' | 'history' | 'settings' | 'startHole' | 'drafts'>;
type TeamAssignments = HoleDraft['teamAssignments'];

function toAssignments(teamA: PlayerId[], teamB: PlayerId[]): TeamAssignments {
    return Object.fromEntries([
        ...teamA.map(id => [id, 'A'] as const),
        ...teamB.map(id => [id, 'B'] as const),
    ]);
}

/** 直前ホールの順位から決まる P1〜P4 */
export function recommendedRanking(state: RoundState, holeNumber: number): PlayerId[] {
    const sequence = getRoundHoleSequence(state.startHole, state.settings.roundLength);
    return computeRankingForHole(
        state.players.map(p => p.id), sequence, state.history, holeNumber, state.settings.rankingBasis,
    );
}

function recommendedTeams(state: RoundState, holeNumber: number): TeamAssignments {
    const ranking = recommendedRanking(state, holeNumber);
    const { teamA, teamB } = computeTeamPairs(holeNumber, ranking);
    return toAssignments(teamA, teamB);
}

/** ハーフの最終ホール（9番・18番）は、残っているプッシュを全員分使う */
function defaultPushCounts(state: RoundState, holeNumber: number): Record<PlayerId, number> {
    if (holeNumber !== 9 && holeNumber !== 18) return {};
    const context = {
        history: state.history,
        sequence: getRoundHoleSequence(state.startHole, state.settings.roundLength),
        settings: state.settings,
    };
    return Object.fromEntries(state.players
        .map(p => [p.id, availablePushAt(context, p.id, holeNumber)] as const)
        .filter(([, count]) => count > 0));
}

function fromRecorded(hole: HoleResult): HoleDraft {
    const entries = Object.entries(hole.scores);
    return {
        holeNumber: hole.holeNumber,
        par: hole.par,
        scores: Object.fromEntries(entries.map(([id, score]) => [id, grossScoreOf(score)])),
        birdieFlags: {},
        pushCounts: Object.fromEntries(entries.map(([id, score]) => [id, score.pushCount || 0])),
        teamAssignments: toAssignments(hole.teamA_Ids, hole.teamB_Ids),
        nearPinWinnerId: hole.nearPinWinnerId,
        isTeamManual: true,
        isPushManual: true,
    };
}

/**
 * 画面に出すホールの入力内容を返す。優先順は 入力途中 → 記録済み → 初期値。
 *
 * チームとプッシュは、手で変えていない限り履歴から毎回求める。
 * 入力途中のまま前のホールを修正しても、新しい順位と残数が反映される。
 */
export function resolveHoleInput(state: RoundState, holeNumber: number): HoleDraft {
    const draft = state.drafts[holeNumber];
    const recorded = state.history.find(h => h.holeNumber === holeNumber);
    if (!draft && recorded) return fromRecorded(recorded);

    const base: HoleDraft = draft ?? {
        holeNumber, par: null, scores: {}, birdieFlags: {}, pushCounts: {}, teamAssignments: {},
        isTeamManual: false, isPushManual: false,
    };
    // フラグの無い下書きは旧バージョンのもの。手で変えた可能性があるので、保存された値を使う
    return {
        ...base,
        teamAssignments: base.isTeamManual === false ? recommendedTeams(state, holeNumber) : base.teamAssignments,
        pushCounts: base.isPushManual === false ? defaultPushCounts(state, holeNumber) : base.pushCounts,
    };
}

export function patchHoleInput(state: RoundState, holeNumber: number, patch: HoleInputPatch): HoleDraft {
    const current = resolveHoleInput(state, holeNumber);
    return {
        ...current,
        ...patch,
        isTeamManual: patch.teamAssignments ? true : current.isTeamManual,
        isPushManual: patch.pushCounts ? true : current.isPushManual,
    };
}

/** 保存用に1つの下書きへまとめる（クラウドの draft_hole 列は1ホール分のため、他のホールは中に入れる） */
export function packDrafts(drafts: HoleDrafts, currentHole: number): HoleDraft | null {
    const all = Object.values(drafts);
    const main = drafts[currentHole] ?? all[0];
    if (!main) return null;
    const others = all.filter(d => d.holeNumber !== main.holeNumber);
    return others.length > 0 ? { ...main, otherDrafts: others } : main;
}

export function unpackDrafts(packed: HoleDraft | null | undefined): HoleDrafts {
    if (!packed) return {};
    const { otherDrafts = [], ...main } = packed;
    return Object.fromEntries([main, ...otherDrafts].map(d => [d.holeNumber, d]));
}
