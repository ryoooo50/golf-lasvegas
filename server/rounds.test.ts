import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sanitizeRoundInput, ValidationError } from './rounds';

test('ranking_basis は net / gross だけを受け付ける', () => {
    for (const value of ['net', 'gross']) {
        assert.equal(sanitizeRoundInput({ ranking_basis: value }, { partial: true }).get('ranking_basis'), value);
    }
    assert.throws(() => sanitizeRoundInput({ ranking_basis: 'other' }, { partial: true }), ValidationError);
    // 旧バージョンのアプリは送ってこない
    assert.equal(sanitizeRoundInput({ rate: 10 }, { partial: true }).has('ranking_basis'), false);
});
