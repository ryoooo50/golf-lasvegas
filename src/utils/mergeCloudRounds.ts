import { PendingCloudSave, RoundResult } from '../types';

interface MergeParams {
    local: RoundResult[];
    cloud: RoundResult[];
    pending: PendingCloudSave[];
    userId: string;
    /** 取得を始める前からクラウドにあると分かっていた ID。取得中に作られたラウンドを消さないために使う */
    knownCloudIds: ReadonlySet<string>;
    /** 進行中のラウンド。他の端末で削除されていても端末からは消さない */
    activeRoundId: string | null;
    /** 取得件数の上限に達しておらず、一覧に無いものは削除済みと判断できるか */
    isCloudListComplete: boolean;
}

/** クラウドの行にはハンデ列が無い。1ホールも終えていなければ端末側の値を使う */
function keepLocalHandicaps(cloud: RoundResult, local: RoundResult): RoundResult {
    if (cloud.history.length > 0) return cloud;
    return {
        ...cloud,
        players: cloud.players.map(player => {
            const handicap = player.handicap ?? local.players.find(p => p.id === player.id)?.handicap;
            return handicap ? { ...player, handicap } : player;
        }),
    };
}

/**
 * 端末の履歴にクラウドの内容を反映する。
 * - 未送信の変更がある、または端末側の方が新しいラウンドは端末を優先する
 * - それ以外はクラウドを正とし、クラウドから消えたラウンドは端末からも消す
 */
export function mergeCloudRounds({
    local, cloud, pending, userId, knownCloudIds, activeRoundId, isCloudListComplete,
}: MergeParams): RoundResult[] {
    const mine = pending.filter(p => p.userId === userId);
    const unsentIds = new Set(mine.filter(p => p.operation === 'upsert').flatMap(p => [p.localRoundId, p.cloudRoundId]));
    const deletingIds = new Set(mine.filter(p => p.operation === 'delete').map(p => p.cloudRoundId));
    const cloudById = new Map(cloud.filter(r => !deletingIds.has(r.id)).map(r => [r.id, r]));
    const cloudIdOf = (round: RoundResult) => round.cloudId ?? round.id;

    const merged = local.flatMap(round => {
        if (unsentIds.has(round.id)) return [round];
        const remote = cloudById.get(cloudIdOf(round));
        if (remote) {
            const isLocalNewer = Date.parse(round.updatedAt) > Date.parse(remote.updatedAt);
            return [isLocalNewer ? round : keepLocalHandicaps(remote, round)];
        }
        const isDeletedElsewhere = isCloudListComplete
            && round.ownerId === userId
            && round.cloudId != null
            && knownCloudIds.has(round.cloudId)
            && round.id !== activeRoundId;
        return isDeletedElsewhere ? [] : [round];
    });

    const localCloudIds = new Set(local.map(cloudIdOf));
    const added = [...cloudById.values()].filter(r => !localCloudIds.has(r.id));
    return [...added, ...merged];
}
