import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { C } from '../../theme/colors';
import { HoleResult, Player, PlayerId, RankingBasis } from '../../types';
import { grossScoreOf } from '../../utils/handicap';

interface PairingReasonProps {
    holeNumber: number;
    players: Player[];
    /** このホールの P1〜P4 */
    ranking: PlayerId[];
    /** プレー順で直前のホールの結果。最初のホールや未入力なら undefined */
    previous: HoleResult | undefined;
    basis: RankingBasis;
    /** 記録済み、または手で変えたチームを表示しているか */
    isRecorded: boolean;
    isManual: boolean;
}

const PATTERN_KEYS = ['common.pairingPattern0', 'common.pairingPattern1', 'common.pairingPattern2'] as const;

/** チームがどう決まったかの説明 */
export function PairingReason({ holeNumber, players, ranking, previous, basis, isRecorded, isManual }: PairingReasonProps) {
    const { t } = useTranslation();
    if (isRecorded) return <Reason lines={[t('common.pairingRecorded')]} />;
    if (isManual) return <Reason lines={[t('common.pairingManual')]} />;

    const order = ranking.map((id, index) => {
        const name = players.find(p => p.id === id)?.name ?? id;
        const input = previous?.scores[id];
        const score = basis === 'gross' ? grossScoreOf(input) : input?.score;
        return `${index + 1}. ${name}${score === undefined ? '' : ` (${score})`}`;
    }).join('  ');
    const source = previous
        ? t('common.pairingFromPrevious', { hole: previous.holeNumber })
        : t('common.pairingFromOrder');

    return <Reason lines={[`${source} ${order}`, t(PATTERN_KEYS[(holeNumber - 1) % 3])]} />;
}

function Reason({ lines }: { lines: string[] }) {
    return (
        <View style={styles.container}>
            {lines.map(line => <Text key={line} style={styles.text}>{line}</Text>)}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { paddingHorizontal: 16, paddingTop: 10, gap: 2 },
    text: { fontSize: 11, lineHeight: 16, color: C.ink3 },
});
