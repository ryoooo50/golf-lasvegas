import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { RadioButton, Text } from 'react-native-paper';
import { C } from '../../theme/colors';
import { RankingBasis } from '../../types';

interface RankingBasisSelectorProps {
    value: RankingBasis;
    onChange: (basis: RankingBasis) => void;
}

/** 次のホールの順番決めに使うスコアの選択（ハンデ後 / 実際の打数） */
export function RankingBasisSelector({ value, onChange }: RankingBasisSelectorProps) {
    const { t } = useTranslation();

    return (
        <View>
            <Text style={styles.fieldLabel}>{t('setup.rankingBasisLabel')}</Text>
            <RadioButton.Group onValueChange={v => onChange(v as RankingBasis)} value={value}>
                <View style={styles.radioRow}>
                    {(['net', 'gross'] as const).map(basis => (
                        <RadioButton.Item
                            key={basis}
                            label={t(basis === 'net' ? 'setup.rankingBasisNet' : 'setup.rankingBasisGross')}
                            value={basis}
                            style={styles.radioItem}
                            labelStyle={styles.radioLabel}
                        />
                    ))}
                </View>
            </RadioButton.Group>
        </View>
    );
}

const styles = StyleSheet.create({
    fieldLabel: { color: C.ink3, fontSize: 13, fontWeight: '600', marginTop: 10, marginBottom: 4 },
    radioRow: { flexDirection: 'row' },
    radioItem: { flex: 1, paddingHorizontal: 4 },
    radioLabel: { color: C.ink2, fontSize: 14 },
});
