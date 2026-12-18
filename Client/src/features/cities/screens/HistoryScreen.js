import React, { memo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { openExternalLink } from '../../../shared/utils/placeActions';
import PageIntro from '../../../shared/components/PageIntro';

const HistoryCard = memo(({ item, index, theme, city }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const paragraphs = typeof item.text === 'string' ? item.text.split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean) : [];
  return (
    <View>
    {city === 'Івано-Франківськ' ? <View style={[styles.illustrationSpace, { alignItems: index % 2 === 0 ? 'flex-start' : 'flex-end' }]}>
      <Image source={require('../../../../assets/ivano-frankivsk-silhouette.png')} style={styles.illustration} resizeMode="contain" aria-hidden />
    </View> : null}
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
          <Pressable onPress={() => openExternalLink(item.imageSource)} accessibilityRole="link" accessibilityLabel={item.imageCredit}>
            <Text style={[styles.credit, { color: theme.text2, fontFamily: theme.fonts.body }]}>{item.imageCredit}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
    </View>
  );
});

const HistoryScreen = memo(({ items, theme, city }) => (
  <ScrollView style={[styles.scroll, { backgroundColor: theme.bg }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <View>
      <PageIntro title="ІСТОРІЯ МІСТА" description="Дізнайтеся, як виникало та змінювалося місто." theme={theme} />
    </View>
    {items?.length ? items.map((item, index) => <HistoryCard key={item.id || `${item.title}-${index}`} item={item} index={index} theme={theme} city={city} />) :
      <Text style={[styles.paragraph, { color: theme.text2, fontFamily: theme.fonts.body }]}>Історія цього міста поки недоступна.</Text>}
  </ScrollView>
));

const styles = StyleSheet.create({
  scroll: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: 20, paddingRight: 24, paddingBottom: 40, gap: 12 },
  illustrationSpace: { height: 86, justifyContent: 'flex-end', paddingBottom: 4 },
  illustration: { pointerEvents: 'none', width: 160, height: 78, opacity: 0.38 },
  card: { borderWidth: 2 },
  imageArea: { marginHorizontal: 8, marginTop: 8 },
  image: { width: '100%', aspectRatio: 1.8 },
  cardContent: { padding: 12, gap: 12 },
  credit: { fontSize: 11, lineHeight: 16 },
  title: { fontSize: 32, lineHeight: 36 },
  paragraph: { fontSize: 15, lineHeight: 23, textAlign: 'justify' },
});

export default HistoryScreen;
