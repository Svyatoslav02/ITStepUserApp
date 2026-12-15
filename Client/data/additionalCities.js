const additionalCities = {
  'Київ': {
    weather: { uk: null },
    history: {
      uk: [
        {
          title: 'Місто на берегах Дніпра',
          text: 'Київ — одне з найдавніших міст Східної Європи та столиця України. За літописною легендою, місто заснували брати Кий, Щек і Хорив разом із сестрою Либіддю, а назву пов’язують з іменем Кия. У добу Русі Київ став важливим політичним, торговельним і культурним центром. Софійський собор і Золоті ворота нагадують про середньовічну історію міста.'
        }
      ]
    },
    places: {
      uk: [
        {
          id: 201,
          name: 'Софійський собор',
          category: 'culture',
          reviewCount: 0,
          coordinates: { latitude: 50.4529, longitude: 30.5143 },
          contacts: null,
          workingHours: null,
          description: 'Історичний собор і музейний комплекс у центрі Києва, частина об’єкта Світової спадщини ЮНЕСКО.',
          rating: null,
          photos: [],
          address: 'Вул. Володимирська, 24, Київ, 01001'
        },
        {
          id: 202,
          name: 'Золоті ворота',
          category: 'culture',
          reviewCount: 0,
          coordinates: { latitude: 50.4489, longitude: 30.5133 },
          contacts: null,
          workingHours: null,
          description: 'Середньовічна пам’ятка та музей, пов’язані з укріпленнями давнього Києва.',
          rating: null,
          photos: [],
          address: 'Вул. Володимирська, 40А, Київ, 01034'
        }
      ]
    },
    hotels: {
      uk: [
        {
          id: 501,
          name: 'Готель «Україна»',
          category: 'hotel',
          reviewCount: 0,
          coordinates: { latitude: 50.4485, longitude: 30.5272 },
          contacts: null,
          workingHours: null,
          description: 'Готель у центральній частині міста, поруч із Майданом Незалежності.',
          rating: null,
          photos: [],
          address: 'Алея Героїв Небесної Сотні, 4, Київ, 01001'
        },
        {
          id: 502,
          name: 'Готель «Київ»',
          category: 'hotel',
          reviewCount: 0,
          coordinates: { latitude: 50.4458, longitude: 30.5381 },
          contacts: null,
          workingHours: null,
          description: 'Готель у політичному та історичному центрі столиці.',
          rating: null,
          photos: [],
          address: 'Вул. Михайла Грушевського, 26/1, Київ, 01021'
        }
      ]
    }
  },
  'Львів': {
    weather: { uk: null },
    history: {
      uk: [
        {
          title: 'Історичний центр Галичини',
          text: 'Львів — історичне місто на заході України. Найдавша письмова згадка про нього датується 1256 роком. У різні періоди Львів був важливим торговельним і культурним центром Галичини. Історичний ансамбль площі Ринок та навколишні квартали зберігають сліди багатьох епох і входять до об’єкта Світової спадщини ЮНЕСКО.'
        }
      ]
    },
    places: {
      uk: [
        {
          id: 301,
          name: 'Площа Ринок',
          category: 'culture',
          reviewCount: 0,
          coordinates: { latitude: 49.8419, longitude: 24.0315 },
          contacts: null,
          workingHours: null,
          description: 'Історичний центр Львова з ратушею та кам’яницями різних архітектурних періодів.',
          rating: null,
          photos: [],
          address: 'Пл. Ринок, 1, Львів, 79008'
        },
        {
          id: 302,
          name: 'Львівська національна опера',
          category: 'culture',
          reviewCount: 0,
          coordinates: { latitude: 49.8442, longitude: 24.0266 },
          contacts: null,
          workingHours: null,
          description: 'Театр опери та балету і одна з архітектурних пам’яток проспекту Свободи.',
          rating: null,
          photos: [],
          address: 'Просп. Свободи, 28, Львів, 79000'
        }
      ]
    },
    hotels: {
      uk: [
        {
          id: 601,
          name: 'Готель «Жорж»',
          category: 'hotel',
          reviewCount: 0,
          coordinates: { latitude: 49.8388, longitude: 24.0306 },
          contacts: null,
          workingHours: null,
          description: 'Історичний готель у центрі Львова, біля площі Міцкевича.',
          rating: null,
          photos: [],
          address: 'Пл. Міцкевича, 1, Львів, 79005'
        },
        {
          id: 602,
          name: 'Готель Atlas Deluxe',
          category: 'hotel',
          reviewCount: 0,
          coordinates: { latitude: 49.8378, longitude: 24.0319 },
          contacts: null,
          workingHours: null,
          description: 'Готель у центральній частині Львова, неподалік площі Ринок.',
          rating: null,
          photos: [],
          address: 'Просп. Тараса Шевченка, 27, Львів, 79005'
        }
      ]
    }
  }
};

export default additionalCities;
