import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { C } from '../../theme/colors';

/** 未入力ホールやプッシュ超過の案内。押すと該当ホールへ移動する */
export function RoundNotice({ text, onPress }: { text: string; onPress: () => void }) {
    return (
        <TouchableOpacity onPress={onPress} style={styles.notice} accessibilityRole="button">
            <Text style={styles.text}>{text}</Text>
            <Text style={styles.text}>›</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    notice: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        marginHorizontal: 16,
        marginTop: 12,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 6,
        backgroundColor: C.coralTint,
    },
    text: { flexShrink: 1, color: C.coralDeep, fontSize: 12, fontWeight: '700' },
});
