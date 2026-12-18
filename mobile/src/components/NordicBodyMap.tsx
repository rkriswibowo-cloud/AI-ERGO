import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { BODY_PARTS, SCORE_LABELS, getDominantBodyAreas } from '../services/nbm';

export const SCORE_COLORS: Record<number, string> = {
  0: '#10b981', // Tidak Sakit - Hijau
  1: '#f59e0b', // Agak Sakit - Kuning
  2: '#f97316', // Sakit - Oranye
  3: '#ef4444', // Sangat Sakit - Merah
};

export function NordicBodyMap({
  scores,
  selectedPart,
  onSelectPart,
  onChangeScore,
}: {
  scores: Record<string, number>;
  selectedPart: string | null;
  onSelectPart: (code: string) => void;
  onChangeScore: (code: string, score: number) => void;
}) {
  const fillOf = (code: string) => SCORE_COLORS[scores[code] ?? 0] ?? '#10b981';
  const strokeOf = (code: string) => (selectedPart === code ? '#0f172a' : '#ffffff');
  const strokeW = (code: string) => (selectedPart === code ? 2.5 : 1);

  const activeInfo = BODY_PARTS.find((p) => p.code === selectedPart) ?? null;
  const activeScore = selectedPart ? (scores[selectedPart] ?? 0) : 0;
  const dominant = getDominantBodyAreas(scores);

  return (
    <View style={s.wrapper}>
      <Text style={s.hint}>Ketuk langsung bagian tubuh pada gambar untuk memilih &amp; memberi skor</Text>

      <View style={s.svgBox}>
        <Svg viewBox="0 0 200 390" width="100%" height={330}>
          {/* Siluet halus tubuh di belakang agar terlihat menyatu */}
          <G opacity={0.18}>
            <Path
              d="M78,64 L122,64 L158,96 L172,226 L146,226 L140,144 L124,144 L126,356 L102,356 L100,235 L98,356 L74,356 L76,144 L60,144 L54,226 L28,226 L42,96 Z"
              fill="#64748b"
            />
          </G>

          {/* Kepala */}
          <Circle cx={100} cy={36} r={22} fill="#cbd5e1" stroke="#94a3b8" strokeWidth={1.5} />
          <Circle cx={93} cy={33} r={2} fill="#475569" />
          <Circle cx={107} cy={33} r={2} fill="#475569" />
          <Path d="M94,43 Q100,48 106,43" stroke="#475569" strokeWidth={1.5} fill="none" strokeLinecap="round" />

          {/* Leher */}
          <Rect x={90} y={61} width={20} height={12} rx={4} fill={fillOf('neck_upper')} stroke={strokeOf('neck_upper')} strokeWidth={strokeW('neck_upper')} onPress={() => onSelectPart('neck_upper')} />
          <Rect x={87} y={75} width={26} height={12} rx={4} fill={fillOf('neck_lower')} stroke={strokeOf('neck_lower')} strokeWidth={strokeW('neck_lower')} onPress={() => onSelectPart('neck_lower')} />

          {/* Bahu & Punggung Atas */}
          <Rect x={46} y={90} width={37} height={20} rx={7} fill={fillOf('shoulder_left')} stroke={strokeOf('shoulder_left')} strokeWidth={strokeW('shoulder_left')} onPress={() => onSelectPart('shoulder_left')} />
          <Rect x={117} y={90} width={37} height={20} rx={7} fill={fillOf('shoulder_right')} stroke={strokeOf('shoulder_right')} strokeWidth={strokeW('shoulder_right')} onPress={() => onSelectPart('shoulder_right')} />
          <Rect x={85} y={91} width={30} height={46} rx={7} fill={fillOf('back_upper')} stroke={strokeOf('back_upper')} strokeWidth={strokeW('back_upper')} onPress={() => onSelectPart('back_upper')} />

          {/* Lengan Kiri */}
          <Rect x={30} y={113} width={18} height={35} rx={6} fill={fillOf('arm_upper_left')} stroke={strokeOf('arm_upper_left')} strokeWidth={strokeW('arm_upper_left')} onPress={() => onSelectPart('arm_upper_left')} />
          <Circle cx={39} cy={156} r={8.5} fill={fillOf('elbow_left')} stroke={strokeOf('elbow_left')} strokeWidth={strokeW('elbow_left')} onPress={() => onSelectPart('elbow_left')} />
          <Rect x={31} y={167} width={16} height={34} rx={5} fill={fillOf('forearm_left')} stroke={strokeOf('forearm_left')} strokeWidth={strokeW('forearm_left')} onPress={() => onSelectPart('forearm_left')} />
          <Circle cx={39} cy={208} r={7.5} fill={fillOf('wrist_left')} stroke={strokeOf('wrist_left')} strokeWidth={strokeW('wrist_left')} onPress={() => onSelectPart('wrist_left')} />
          <Rect x={31} y={217} width={16} height={22} rx={6} fill={fillOf('hand_left')} stroke={strokeOf('hand_left')} strokeWidth={strokeW('hand_left')} onPress={() => onSelectPart('hand_left')} />

          {/* Lengan Kanan */}
          <Rect x={152} y={113} width={18} height={35} rx={6} fill={fillOf('arm_upper_right')} stroke={strokeOf('arm_upper_right')} strokeWidth={strokeW('arm_upper_right')} onPress={() => onSelectPart('arm_upper_right')} />
          <Circle cx={161} cy={156} r={8.5} fill={fillOf('elbow_right')} stroke={strokeOf('elbow_right')} strokeWidth={strokeW('elbow_right')} onPress={() => onSelectPart('elbow_right')} />
          <Rect x={153} y={167} width={16} height={34} rx={5} fill={fillOf('forearm_right')} stroke={strokeOf('forearm_right')} strokeWidth={strokeW('forearm_right')} onPress={() => onSelectPart('forearm_right')} />
          <Circle cx={161} cy={208} r={7.5} fill={fillOf('wrist_right')} stroke={strokeOf('wrist_right')} strokeWidth={strokeW('wrist_right')} onPress={() => onSelectPart('wrist_right')} />
          <Rect x={153} y={217} width={16} height={22} rx={6} fill={fillOf('hand_right')} stroke={strokeOf('hand_right')} strokeWidth={strokeW('hand_right')} onPress={() => onSelectPart('hand_right')} />

          {/* Pinggang, Pinggul, Pantat */}
          <Rect x={81} y={140} width={38} height={25} rx={6} fill={fillOf('waist')} stroke={strokeOf('waist')} strokeWidth={strokeW('waist')} onPress={() => onSelectPart('waist')} />
          <Rect x={77} y={168} width={46} height={21} rx={6} fill={fillOf('hips')} stroke={strokeOf('hips')} strokeWidth={strokeW('hips')} onPress={() => onSelectPart('hips')} />
          <Rect x={77} y={192} width={46} height={24} rx={6} fill={fillOf('bottom')} stroke={strokeOf('bottom')} strokeWidth={strokeW('bottom')} onPress={() => onSelectPart('bottom')} />

          {/* Kaki Kiri */}
          <Rect x={77} y={220} width={20} height={54} rx={7} fill={fillOf('thigh_left')} stroke={strokeOf('thigh_left')} strokeWidth={strokeW('thigh_left')} onPress={() => onSelectPart('thigh_left')} />
          <Circle cx={87} cy={282} r={9.5} fill={fillOf('knee_left')} stroke={strokeOf('knee_left')} strokeWidth={strokeW('knee_left')} onPress={() => onSelectPart('knee_left')} />
          <Rect x={79} y={294} width={16} height={49} rx={6} fill={fillOf('calf_left')} stroke={strokeOf('calf_left')} strokeWidth={strokeW('calf_left')} onPress={() => onSelectPart('calf_left')} />
          <Circle cx={87} cy={350} r={7.5} fill={fillOf('ankle_left')} stroke={strokeOf('ankle_left')} strokeWidth={strokeW('ankle_left')} onPress={() => onSelectPart('ankle_left')} />
          <Rect x={70} y={359} width={24} height={15} rx={6} fill={fillOf('foot_left')} stroke={strokeOf('foot_left')} strokeWidth={strokeW('foot_left')} onPress={() => onSelectPart('foot_left')} />

          {/* Kaki Kanan */}
          <Rect x={103} y={220} width={20} height={54} rx={7} fill={fillOf('thigh_right')} stroke={strokeOf('thigh_right')} strokeWidth={strokeW('thigh_right')} onPress={() => onSelectPart('thigh_right')} />
          <Circle cx={113} cy={282} r={9.5} fill={fillOf('knee_right')} stroke={strokeOf('knee_right')} strokeWidth={strokeW('knee_right')} onPress={() => onSelectPart('knee_right')} />
          <Rect x={105} y={294} width={16} height={49} rx={6} fill={fillOf('calf_right')} stroke={strokeOf('calf_right')} strokeWidth={strokeW('calf_right')} onPress={() => onSelectPart('calf_right')} />
          <Circle cx={113} cy={350} r={7.5} fill={fillOf('ankle_right')} stroke={strokeOf('ankle_right')} strokeWidth={strokeW('ankle_right')} onPress={() => onSelectPart('ankle_right')} />
          <Rect x={106} y={359} width={24} height={15} rx={6} fill={fillOf('foot_right')} stroke={strokeOf('foot_right')} strokeWidth={strokeW('foot_right')} onPress={() => onSelectPart('foot_right')} />
        </Svg>
      </View>

      {/* Quick editor saat bagian tubuh diketuk */}
      {activeInfo && (
        <View style={s.quickPicker}>
          <Text style={s.quickTitle}>{activeInfo.name}</Text>
          <View style={s.quickRow}>
            {SCORE_LABELS.map((opt) => {
              const selected = activeScore === opt.value;
              const col = SCORE_COLORS[opt.value];
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => onChangeScore(activeInfo.code, opt.value)}
                  style={({ pressed }) => [
                    s.quickBtn,
                    selected && { backgroundColor: col, borderColor: col },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text style={[s.quickBtnNum, selected && { color: '#fff' }]}>{opt.value}</Text>
                  <Text style={[s.quickBtnLabel, selected && { color: '#fff' }]} numberOfLines={1}>
                    {opt.label.split(' · ')[1]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Legenda */}
      <View style={s.legendRow}>
        {[
          [0, 'Tidak Sakit'],
          [1, 'Agak Sakit'],
          [2, 'Sakit'],
          [3, 'Sangat Sakit'],
        ].map(([val, text]) => (
          <View key={String(val)} style={[s.legendPill, { backgroundColor: SCORE_COLORS[Number(val)] + '1a', borderColor: SCORE_COLORS[Number(val)] }]}>
            <View style={[s.legendDot, { backgroundColor: SCORE_COLORS[Number(val)] }]} />
            <Text style={s.legendText}>{val}: {text}</Text>
          </View>
        ))}
      </View>

      <View style={s.dominantBox}>
        <Text style={s.dominantLabel}>Area Keluhan Dominan:</Text>
        <Text style={s.dominantValue}>{dominant}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: { gap: 10 },
  hint: { fontSize: 12, color: '#475569', textAlign: 'center' },
  svgBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingVertical: 8,
    alignItems: 'center',
  },
  quickPicker: {
    backgroundColor: '#eff6ff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    padding: 12,
    gap: 8,
  },
  quickTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a', textAlign: 'center' },
  quickRow: { flexDirection: 'row', gap: 6 },
  quickBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  quickBtnNum: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  quickBtnLabel: { fontSize: 10, color: '#475569', marginTop: 1 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  legendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '600', color: '#0f172a' },
  dominantBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  dominantLabel: { fontSize: 12, fontWeight: '700', color: '#0f172a' },
  dominantValue: { fontSize: 12, color: '#475569', marginTop: 2 },
});
