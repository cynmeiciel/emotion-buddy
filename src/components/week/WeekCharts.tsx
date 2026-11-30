// WeekCharts (04 §6, report Bảng 59): static bar charts by day and by time slot, with value labels.
// No animation (calm parent UI too), integer axis, and a text alternative for screen readers.
import { useWindowDimensions, View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { barsSummary, type Bar } from '@/lib/week';
import { T } from '@/components/ui';
import { colors, space, type } from '@/theme/tokens';

export function WeekBarChart({ title, bars }: { title: string; bars: Bar[] }) {
  const { width } = useWindowDimensions();
  const chartWidth = width - space.lg * 2 - 40; // screen padding + y-axis labels
  const max = Math.max(1, ...bars.map((b) => b.value));
  const sections = Math.min(max, 4);
  const step = Math.ceil(max / sections);
  const slot = chartWidth / bars.length;
  const barWidth = Math.min(36, slot * 0.55);

  return (
    <View
      accessible
      accessibilityLabel={barsSummary(title, bars)}
      style={{ gap: space.sm, paddingTop: space.md }}
    >
      <T v="h2">{title}</T>
      <BarChart
        data={bars.map((b) => ({ value: b.value, label: b.label }))}
        width={chartWidth}
        height={140}
        barWidth={barWidth}
        spacing={slot - barWidth}
        initialSpacing={(slot - barWidth) / 2}
        endSpacing={0}
        maxValue={step * sections}
        noOfSections={sections}
        stepValue={step}
        frontColor={colors.primary}
        barBorderRadius={4}
        showValuesAsTopLabel
        topLabelTextStyle={{ ...type.label, color: colors.ink }}
        xAxisLabelTextStyle={{ ...type.label, color: colors.muted }}
        yAxisTextStyle={{ ...type.label, color: colors.muted }}
        xAxisColor={colors.line}
        yAxisColor={colors.line}
        rulesColor={colors.line}
        isAnimated={false}
        disableScroll
        disablePress
      />
    </View>
  );
}
