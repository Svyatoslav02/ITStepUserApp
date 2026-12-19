import React, { Children, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

// Measure the actual column, since tablets and web may have a narrower content area.
export default function ChoiceGrid({ children, inset = true, minCellWidth = 140, ...props }) {
  const { width, fontScale } = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  const items = Children.toArray(children);
  const available = measured || width - 40;
  const capacity = Math.floor((available + 8) / (minCellWidth * Math.max(1, fontScale || 1)));
  const columns = Math.min(Math.max(1, capacity), items.length === 4 ? 2 : 3);
  const rows = [];
  for (let i = 0; i < items.length;) {
    const rowSize = columns === 3 && items.length - i === 4 ? 2 : columns;
    rows.push(
      <View key={i} style={styles.row}>
        {items.slice(i, i + rowSize).map((item) => <View key={item.key} style={styles.cell}>{item}</View>)}
      </View>
    );
    i += rowSize;
  }

  return (
    <View {...props} onLayout={(event) => setMeasured(event.nativeEvent.layout.width)}
      style={[styles.grid, inset && styles.inset]}>
      {rows}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 11, paddingRight: 4, paddingBottom: 5 },
  inset: { marginHorizontal: 20 },
  row: { flexDirection: 'row', gap: 11 },
  cell: { flex: 1, minWidth: 0 },
});
