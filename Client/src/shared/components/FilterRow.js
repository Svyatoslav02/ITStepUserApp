import React, { useEffect, useRef } from 'react';
import { Platform, ScrollView, StyleSheet } from 'react-native';

export default function FilterRow({ children, ...accessibilityProps }) {
  const row = useRef(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = row.current?.getScrollableNode();
    if (!node) return;

    // Scroll horizontally with a mouse wheel until the row reaches its edge.
    const scrollRow = (event) => {
      if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return;
      const before = node.scrollLeft;
      node.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      if (before !== node.scrollLeft) event.preventDefault();
    };

    node.addEventListener('wheel', scrollRow, { passive: false });
    return () => node.removeEventListener('wheel', scrollRow);
  }, []);

  return (
    <ScrollView
      {...accessibilityProps}
      ref={row}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, flexShrink: 0 },
  content: { paddingHorizontal: 20, paddingBottom: 4, gap: 12 },
});
