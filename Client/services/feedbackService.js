export async function submitFeedback({ replyContact, message, topic = 'other', screen, place, rating }) {
  await new Promise((resolve) => setTimeout(resolve, 900));

  const contact = topic === 'review' ? '' : (replyContact || '').trim();
  if (contact.toLowerCase() === 'error@example.com') {
    throw new Error('Не вдалося надіслати повідомлення.');
  }

  const feedback = {
    id: Date.now().toString(),
    message: message.trim(),
    topic,
  };
  if (topic === 'review') feedback.rating = rating;
  else feedback.replyContact = contact;
  if (topic === 'bug' && screen?.trim()) feedback.screen = screen.trim();
  if (topic === 'place' && place) {
    feedback.place = { name: place.name.trim(), city: place.city.trim(), address: place.address.trim() };
  }
  return feedback;
}
