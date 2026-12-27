import { GameState, HoleResult, PlayerId } from '../types';
import { BOGEY_KUN_ID } from './threePlayerMode';

type PushSettings = Pick<
    GameState['settings'],
    'maxPushCountPerHalf' | 'pushRecoveryOnBirdie' | 'pushRecoveryOnEagle'
>;
type PushHole = Pick<HoleResult, 'holeNumber' | 'scores'>;

export interface PushContext {
    history: PushHole[];
    /** プレー順のホール番号列 */
    sequence: number[];
    settings: PushSettings;
}

export interface PushOverage {
    playerId: PlayerId;
    holeNumber: number;
    /** 権利を超えて使った回数 */
    over: number;
}

const isFrontNine = (holeNumber: number) => holeNumber <= 9;

function recoveryOf(hole: PushHole, playerId: PlayerId, settings: PushSettings): number {
    const score = hole.scores[playerId];
    if (score?.isEagle) return settings.pushRecoveryOnEagle;
    if (score?.isBirdie) return settings.pushRecoveryOnBirdie;
    return 0;
}

const usedOn = (hole: PushHole, playerId: PlayerId) => hole.scores[playerId]?.pushCount ?? 0;

/** 指定ホールと同じハーフの記録済みホールを、プレー順で返す */
function recordedHolesInHalf({ history, sequence }: PushContext, holeNumber: number): PushHole[] {
    return sequence
        .filter(n => isFrontNine(n) === isFrontNine(holeNumber))
        .flatMap(n => history.filter(h => h.holeNumber === n));
}

/**
 * 指定ホールで使えるプッシュの上限（このホールで使う分を含む）。
 *
 * プッシュはプレー順に数える。バーディーなどで増えた分は次のホールから使える。
 * 過去のホールを修正する場合は、後のホールで既に使った分が足りなくならない範囲に抑える。
 */
export function availablePushAt(context: PushContext, playerId: PlayerId, holeNumber: number): number {
    if (playerId === BOGEY_KUN_ID) return 0;
    const { sequence, settings } = context;
    const position = sequence.indexOf(holeNumber);

    let balance = settings.maxPushCountPerHalf;
    let available: number | null = null;
    for (const hole of recordedHolesInHalf(context, holeNumber)) {
        const isBefore = sequence.indexOf(hole.holeNumber) < position;
        if (!isBefore && available === null) available = balance;
        if (hole.holeNumber !== holeNumber) balance -= usedOn(hole, playerId);
        // 後のホールで使った後の残りが、このホールに回せる上限になる
        if (available !== null) available = Math.min(available, balance);
        balance += recoveryOf(hole, playerId, settings);
    }
    return Math.max(0, available ?? balance);
}

/** 権利を超えてプッシュしているホールをプレー順に返す（過去のホールを修正したときに起こる） */
export function findPushOverages(context: PushContext, playerIds: PlayerId[]): PushOverage[] {
    const { history, sequence, settings } = context;
    const overages: PushOverage[] = [];

    for (const playerId of playerIds) {
        if (playerId === BOGEY_KUN_ID) continue;
        const balances = { front: settings.maxPushCountPerHalf, back: settings.maxPushCountPerHalf };
        for (const holeNumber of sequence) {
            const hole = history.find(h => h.holeNumber === holeNumber);
            if (!hole) continue;
            const half = isFrontNine(holeNumber) ? 'front' : 'back';
            const rest = balances[half] - usedOn(hole, playerId);
            if (rest < 0) overages.push({ playerId, holeNumber, over: -rest });
            balances[half] = Math.max(0, rest) + recoveryOf(hole, playerId, settings);
        }
    }
    return overages.sort((a, b) => sequence.indexOf(a.holeNumber) - sequence.indexOf(b.holeNumber));
}
