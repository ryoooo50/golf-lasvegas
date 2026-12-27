import { ScoreInput } from '../types';
import { availablePushAt, findPushOverages } from './push';

const OUT = Array.from({ length: 18 }, (_, i) => i + 1);
const IN = [...OUT.slice(9), ...OUT.slice(0, 9)];
const settings = { maxPushCountPerHalf: 2, pushRecoveryOnBirdie: 1, pushRecoveryOnEagle: 2 };

function hole(holeNumber: number, pushCount: number, result: 'par' | 'birdie' | 'eagle' = 'par') {
    const score: ScoreInput = { score: 4, pushCount, isBirdie: result !== 'par', isEagle: result === 'eagle' };
    return { holeNumber, scores: { p1: score } };
}
const at = (history: ReturnType<typeof hole>[], holeNumber: number, sequence = OUT) =>
    availablePushAt({ history, sequence, settings }, 'p1', holeNumber);

describe('availablePushAt', () => {
    test('counts recovery from the next hole', () => {
        expect(at([hole(1, 0, 'birdie')], 1)).toBe(2);
        expect(at([hole(1, 0, 'birdie')], 2)).toBe(3);
        expect(at([hole(1, 0, 'eagle')], 2)).toBe(4);
    });

    test('does not let an earlier hole use a push recovered later', () => {
        expect(at([hole(1, 2), hole(2, 0), hole(3, 0, 'birdie')], 2)).toBe(0);
    });

    test('keeps pushes that later holes already used', () => {
        expect(at([hole(1, 0), hole(2, 2)], 1)).toBe(0);
        // 3番の復活分で4番のプッシュが賄えるので、1番でも1回使える
        expect(at([hole(1, 0), hole(2, 1), hole(3, 0, 'birdie'), hole(4, 1)], 1)).toBe(1);
    });

    test('resets at the turn for both OUT and IN starts', () => {
        expect(at([hole(1, 2), hole(9, 0, 'birdie')], 10)).toBe(2);
        expect(at([hole(10, 2), hole(18, 0, 'birdie')], 1, IN)).toBe(2);
    });
});

describe('findPushOverages', () => {
    test('reports the hole that is over after a birdie is corrected', () => {
        const find = (first: 'par' | 'birdie') => findPushOverages(
            { history: [hole(1, 0, first), hole(2, 3)], sequence: OUT, settings }, ['p1'],
        );
        expect(find('birdie')).toEqual([]);
        expect(find('par')).toEqual([{ playerId: 'p1', holeNumber: 2, over: 1 }]);
    });
});
