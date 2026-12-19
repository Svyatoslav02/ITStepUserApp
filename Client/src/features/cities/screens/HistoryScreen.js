import { useLanguage } from '../../../core/i18n/LanguageProvider';
import React, { memo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { openExternalLink } from '../../../shared/utils/placeActions';
import CityIntro from '../components/CityIntro';

const HistoryCard = memo(({ item, theme }) => {
  const { tr } = useLanguage();
  const [imageFailed, setImageFailed] = useState(false);
  const paragraphs = typeof item.text === 'string' ? item.text.split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean) : [];
  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, boxShadow: `4px 4px 0px ${theme.border}` }]}>
      {item.image && !imageFailed ? (
        <View style={styles.imageArea}>
          <Image source={{ uri: item.image }} style={styles.image} onError={() => setImageFailed(true)} />
        </View>
      ) : null}
      <View style={styles.cardContent}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text, fontFamily: theme.fonts.heading }]}>{item.title}</Text>
        {paragraphs.map((paragraph, paragraphIndex) => (
          <Text key={paragraphIndex} style={[styles.paragraph, { color: theme.text2, fontFamily: theme.fonts.body }]}>{paragraph}</Text>
        ))}
        {item.image && !imageFailed && item.imageCredit && item.imageSource ? (
          <Pressable onPress={() => openExternalLink(item.imageSource, tr)} accessibilityRole="link" accessibilityLabel={item.imageCredit}>
            <Text style={[styles.credit, { color: theme.text2, fontFamily: theme.fonts.body }]}>{item.imageCredit}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
});

const HistoryScreen = memo(({ items, theme, city }) => {
  const { tr } = useLanguage();
  return (
    <ScrollView style={[styles.scroll, { backgroundColor: theme.bg }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <CityIntro city={city} title={tr('ІСТОРІЯ МІСТА')} description={tr('Дізнайтеся, як виникало та змінювалося місто.')} theme={theme} />
      {items?.length ? items.map((item, index) => <HistoryCard key={item.id || `${item.title}-${index}`} item={item} theme={theme} />) :
        <Text style={[styles.paragraph, { color: theme.text2, fontFamily: theme.fonts.body }]}>{tr('Історія цього міста поки недоступна.')}</Text>}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  scroll: { flex: 1, minHeight: 0 },
  content: { paddingLeft: 20, paddingRight: 24, paddingBottom: 40, gap: 18 },
  card: { borderWidth: 2 },
  imageArea: { marginHorizontal: 8, marginTop: 8 },
  image: { width: '100%', aspectRatio: 1.8 },
  cardContent: { padding: 14, gap: 12 },
  credit: { fontSize: 11, lineHeight: 16 },
  title: { fontSize: 26, lineHeight: 30 },
  paragraph: { fontSize: 16, lineHeight: 24 },
});

export default HistoryScreen;
