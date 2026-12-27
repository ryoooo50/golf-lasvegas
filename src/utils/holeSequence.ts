import { HoleResult, RoundLength } from '../types';

/** プレー順のホール番号列。IN スタートは 10〜18 → 1〜9 の順 */
export function getRoundHoleSequence(startHole: 1 | 10, roundLength: RoundLength): number[] {
    const fullSequence = startHole === 1
        ? Array.from({ length: 18 }, (_, index) => index + 1)
        : [
            ...Array.from({ length: 9 }, (_, index) => index + 10),
            ...Array.from({ length: 9 }, (_, index) => index + 1),
        ];
    return fullSequence.slice(0, roundLength);
}

type RecordedHole = Pick<HoleResult, 'holeNumber'>;

const isRecorded = (history: RecordedHole[], holeNumber: number) => history.some(h => h.holeNumber === holeNumber);

/** 指定ホールの次から探して、最初の未入力ホールを返す。最後まで無ければ先頭に戻って探す。全部入力済みなら null */
export function nextUnrecordedHole(sequence: number[], history: RecordedHole[], fromHole: number): number | null {
    const start = sequence.indexOf(fromHole) + 1;
    const ordered = [...sequence.slice(start), ...sequence.slice(0, start)];
    return ordered.find(n => !isRecorded(history, n)) ?? null;
}

/** 後のホールが入力済みなのに飛ばされているホールを、プレー順で返す */
export function skippedHoles(sequence: number[], history: RecordedHole[]): number[] {
    const lastRecordedIndex = sequence.reduce((last, n, index) => (isRecorded(history, n) ? index : last), -1);
    return sequence.slice(0, lastRecordedIndex + 1).filter(n => !isRecorded(history, n));
}
