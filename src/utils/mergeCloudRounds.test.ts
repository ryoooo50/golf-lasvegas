import { PendingCloudSave, RoundResult } from '../types';
import { mergeCloudRounds } from './mergeCloudRounds';

const round = (id: string, name: string, updatedAt: string, extra: Partial<RoundResult> = {}) => ({
    id, cloudId: id, name, updatedAt, ownerId: 'u1', players: [], history: [], ...extra,
}) as unknown as RoundResult;
const pending = (operation: 'upsert' | 'delete', id: string) => ({
    id: `p-${id}`, operation, userId: 'u1', localRoundId: id, cloudRoundId: id, createdAt: '',
}) as PendingCloudSave;

const OLD = '2026-10-01T00:00:00Z';
const NEW = '2026-10-02T00:00:00Z';
const merge = (local: RoundResult[], cloud: RoundResult[], extra: Partial<Parameters<typeof mergeCloudRounds>[0]> = {}) =>
    mergeCloudRounds({
        local, cloud, pending: [], userId: 'u1', activeRoundId: null, isCloudListComplete: true,
        knownCloudIds: new Set(local.flatMap(r => (r.cloudId ? [r.cloudId] : []))), ...extra,
    }).map(r => r.name);

describe('mergeCloudRounds', () => {
    test('takes the cloud copy edited on another device', () => {
        expect(merge([round('a', 'local', OLD)], [round('a', 'cloud', NEW)])).toEqual(['cloud']);
    });

    test('keeps the local copy when it is newer or not uploaded yet', () => {
        expect(merge([round('a', 'local', NEW)], [round('a', 'cloud', OLD)])).toEqual(['local']);
        expect(merge([round('a', 'local', OLD)], [round('a', 'cloud', NEW)], { pending: [pending('upsert', 'a')] })).toEqual(['local']);
    });

    test('adds new cloud rounds, except ones waiting to be deleted', () => {
        expect(merge([], [round('a', 'cloud', NEW)])).toEqual(['cloud']);
        expect(merge([], [round('a', 'cloud', NEW)], { pending: [pending('delete', 'a')] })).toEqual([]);
    });

    test('removes rounds deleted on another device', () => {
        expect(merge([round('a', 'local', OLD)], [])).toEqual([]);
    });

    test('does not remove rounds that may simply be missing from the response', () => {
        const local = [round('a', 'local', OLD)];
        expect(merge(local, [], { isCloudListComplete: false })).toEqual(['local']);
        expect(merge(local, [], { activeRoundId: 'a' })).toEqual(['local']);
        expect(merge(local, [], { knownCloudIds: new Set() })).toEqual(['local']);
        expect(merge([round('a', 'other user', OLD, { ownerId: 'guest' })], [])).toEqual(['other user']);
        expect(merge([round('a', 'local only', OLD, { cloudId: null })], [])).toEqual(['local only']);
    });
});
