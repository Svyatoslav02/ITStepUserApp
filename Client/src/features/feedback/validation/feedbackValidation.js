export function validateFeedback({ topic, message, replyContact = '', rating, screen = '', place }) {
  const errors = {};
  if (!['bug', 'place', 'review', 'other'].includes(topic)) errors.topic = 'Оберіть тему звернення.';
  if (topic === 'place') {
    if (!place?.name?.trim()) errors.placeName = 'Вкажіть назву місця.';
    if (!place?.city?.trim()) errors.city = 'Вкажіть місто.';
    if (place && Object.values(place).some((value) => value.trim().length > 200)) errors.placeName = 'Дані місця мають містити до 200 символів у кожному полі.';
  }
  if (topic === 'review') {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = 'Оберіть оцінку від 1 до 5 зірок.';
  } else {
    const contact = replyContact.trim();
    const digits = contact.replace(/\D/g, '');
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const isPhone = /^\+?[\d\s()-]+$/.test(contact) && digits.length >= 7 && digits.length <= 15;
    if (!contact) errors.replyContact = 'Вкажіть email або номер телефону.';
    else if (contact.length > 254 || (!isEmail && !isPhone)) errors.replyContact = 'Перевірте email або номер телефону.';
  }
  if (screen.trim().length > 200) errors.screen = 'Назва екрана має містити до 200 символів.';
  if (!message.trim()) errors.message = 'Напишіть повідомлення.';
  else if (message.trim().length < 10) errors.message = 'Напишіть трохи детальніше — щонайменше 10 символів.';
  else if (message.trim().length > 1000) errors.message = 'Повідомлення має містити до 1000 символів.';
  return errors;
}
