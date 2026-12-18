# Джерела каталогу

Для нової локальної бази виконайте `python manage.py migrate`, а потім `python manage.py seed_city_data` у каталозі `server`. Перед повторним імпортом збережіть резервну копію, якщо додавали або редагували записи вручну. Команда оновлює записи та видаляє місця, готелі й історичні довідки, яких більше немає у файлі для відповідного міста. Перевірка `python manage.py test catalog.test_catalog_data` порівнює списки з картками після двох імпортів у тестову базу.

Обране й плани дня використовують ідентифікатори місць. Зверніть увагу на два виправлення в каталозі Івано-Франківська. Кінотеатр «Час кіно» (27) розташований у Калуші. Замість непідтвердженого мотелю «Карпатський» у записі 105 вказано готель «Карпати» на вул. Василя Стуса. У старих локальних планах можуть залишитися попередні назви та адреси.

Адреси й години роботи можуть змінюватися. Перед візитом уточнюйте їх у закладі. Для локацій без підтверджених координат застосунок відкриває пошук за адресою. Записи 104 і 109 з попереднього каталогу потребують підтвердження від місцевих власників. Кінотеатр у Калуші та ресторан у Драгомирчанах позначені як заміські напрямки.

Фото завантажуються за зовнішніми посиланнями в полі `photos`. Для Wikimedia Commons наведено сторінки оригіналів та ліцензії. Для решти діють умови власників зображень. Інформацію про локації також звірено з [OpenStreetMap](https://www.openstreetmap.org/copyright) через Mapcarta.

| ID | Місце або джерело даних | Джерело оновленого фото |
| --- | --- | --- |
| 1 | [Ресторан «Десятка»](https://bistrot10.choiceqr.com/) | — |
| 2 | [Vitaliano Pizza](https://vitaliano-pizza.com.ua/) | — |
| 3 | [Ambasada](https://horeca-ukraine.com/catalog/ambasada/) | — |
| 4 | [Cruce de Gustos](https://cruce-de-gustos.com.ua/) | — |
| 5 | [Івано-Франківська ратуша](https://recreation.if.ua/visibleground/) | [Taras Zolotavin](https://commons.wikimedia.org/wiki/File:Фасад_Франківської_ратуші.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 6 | [Архікатедральний собор Воскресіння Христового](https://ugccif.org.ua/arkhikatedralnyj-i-mytropolychyj-cobor-voskresinnia-khrystovoho/) | [Vart ua](https://commons.wikimedia.org/wiki/File:Cathedral_in_Ivano-Frankivsk.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| 7 | [Музей мистецтв Прикарпаття](https://artmuseum.org.ua/) | [Vian](https://commons.wikimedia.org/wiki/File:Колегіальний_костел_Присвятої_Діви_Марії.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 8 | [Обласна філармонія імені Іри Маланюк](https://filarmonia.if.ua/contact_us/) | [Investigatio](https://commons.wikimedia.org/wiki/File:Ivano-Frankivsk_Lesya_Kurbasa_3.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| 9 | [Музей Небесної Сотні](https://mapcarta.com/N4455204505) | — |
| 10 | [Івано-Франківський драмтеатр](https://www.dramteatr.if.ua/contacts/) | [IgorT](https://commons.wikimedia.org/wiki/File:Івано-Франківський_облмуздрамтеатр.jpg) · Attribution |
| 11 | [Меморіальний сквер](https://memory.tourism.gov.ua/places/ivano-frankivska/ivano-frankivskiy/ivano-frankivsk/memorialnij-skver) | [Гринишин Оксана Романівна](https://commons.wikimedia.org/wiki/File:Івано-Франківський_меморіальний_сквер_%28Вулиця_Степана_Бандери%29.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 14 | [Ботанічний сад університету імені Василя Стефаника](https://nauka.cnu.edu.ua/ботанічний-сад/) | [Денис Квасов, Суспільне](https://suspilne.media/ivano-frankivsk/51763-u-frankivsku-stvorat-park-kulturi-krain-shodu/) |
| 15 | [ТЦ «Панорама Плаза»](https://mapcarta.com/W264436337) | — |
| 16 | [Veles Mall](https://veles.in.ua/contact/) | — |
| 17 | [ТЦ «Пасаж»](https://mapia.ua/ivano-frankivsk/mahazyny/tts-univermahy-ta-stoky/pasazh/) | — |
| 18 | [ТЦ «МЕНС Простір»](https://mens.com.ua/) | — |
| 19 | [ТЦ City Plaza](https://blanche.eu/en/show-rooms/alba-ivano-frankivsk/) | [blanche.eu](https://blanche.eu/wp-content/uploads/2019/11/b_921845d06b1f45b28660d9b9661e69a4.jpg) |
| 20 | [Fly Kids](https://veles.in.ua/shop/fly-kids-2/) | — |
| 21 | [Парк веселих розваг](https://list.in.ua/162711/Парк-веселих-розваг-Івано-Франківськ) | — |
| 22 | [Ігровий простір Unit](https://veles.in.ua/shop/unit/) | — |
| 23 | [Чубі Бум](https://chubi-boom.com/kontakty/) | [chubi-boom.com](https://chubi-boom.com/wp-content/uploads/2026/04/hero-main-poster.jpg.webp) |
| 24 | [Парк атракціонів «Лис Микита»](https://lysmykyta.if.ua/) | — |
| 25 | [Kids Club](https://franyk.com/ua/info-dytiacha-ihrova-kimnata-kids-club) | [franyk.com](https://franyk.com/places/17/57c32972ca67c22af62239f1e670bd05e9267e.jpg) |
| 26 | [Кінотеатр «Люм’єр»](https://www.kinolumiere.com/) | [Vart ua](https://commons.wikimedia.org/wiki/File:Lumiere_cinema_in_Ivano-Frankivsk.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| 27 | [Кінотеатр «Час кіно» у Калуші](https://mapcarta.com/uk/N4972648384) | [Вікна](https://vikna.if.ua/news/123296/view) |
| 28 | [Фортечна галерея «Бастіон»](https://carpathianculturalroute.com/object/fortress-gallery-bastion/) | [carpathianculturalroute.com](https://carpathianculturalroute.com/wp-content/uploads/2023/09/1-8.jpg) |
| 29 | [Палац Потоцьких](https://picpalace.com.ua/ua/contacts) | [Tomasz Leśniowski](https://commons.wikimedia.org/wiki/File:StanislawowPalacBrama2009.JPG) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| 101 | [GANZ Hotel & Spa](https://if.ganz.com.ua/) | [if.ganz.com.ua](https://if.ganz.com.ua/wp-content/uploads/2023/11/gallery-fasade-27.jpg) |
| 102 | [Готель «Атріум»](https://atriumhotel.com.ua/) | [atriumhotel.com.ua](https://atriumhotel.com.ua/wp-content/uploads/2018/08/Slide_1.jpg) |
| 103 | [Готель Nadiya Palace](https://nadiyapalace.com/kontakty/) | — |
| 105 | [Готель «Карпати»](https://cheaphotels.if.ua/Karpaty/) | [cheaphotels.if.ua](https://cheaphotels.if.ua/Karpati-1065186f.jpg) |
| 106 | [Готель «Прикарпаття»](https://hotel-prykarpattya.com.ua/kontakty/) | [hotel-prykarpattya.com.ua](https://hotel-prykarpattya.com.ua/wp-content/uploads/title.webp) |
| 107 | [Lama Hostel](https://lama.bronui.com/) | [api.bronui.com](https://api.bronui.com/storage/hotels/a5/de/a5ded52e-9f17-4501-9cba-2bb7c2459a1c/photos/999f9bfd-06d2-4325-9daa-a4c645938212/999f9bfd-06d2-4325-9daa-a4c645938212_original.jpg) |
| 108 | [Хостел «Центральний»](https://misto.biz.ua/frankivsk/company/hostel-czentralnyj/) | [misto.biz.ua](https://misto.biz.ua/frankivsk/wp-content/uploads/sites/35/crb-foto/hostel-czentralnyj.webp) |
| 201 | [Софійський собор](https://sofiia-kyivska.ua/museum/1/) | [Rbrechko](https://commons.wikimedia.org/wiki/File:80-391-0151_Kyiv_St.Sophia's_Cathedral_RB_18_2_%28cropped%29.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 202 | [Золоті ворота](https://sofiia-kyivska.ua/museum/2/) | [George Chernilevsky](https://commons.wikimedia.org/wiki/File:Golden_Gate_Kiev_2018_G1.jpg) · Public domain |
| 203 | [Маріїнський парк](https://guide.kyivcity.gov.ua/places/mariyinskyy-park) | [Maksym Kozlenko (Максим Козленко)](https://commons.wikimedia.org/wiki/File:Маріїнський_парк.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| 204 | [Андріївська церква](https://tickets.sofiia-kyivska.ua/) | [Konstantin Brizhnichenko](https://commons.wikimedia.org/wiki/File:Андріївська_церква_DJI_0176.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 205 | [Київський фунікулер](https://guide.kyivcity.gov.ua/places/funikuler) | [Олег Тоцкий (tov_tob)](https://commons.wikimedia.org/wiki/File:2948279_Киевский_фуникулер.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| 301 | [Площа Ринок](https://lviv.travel/ua/places/attractions/ploshcha-rinok) | [Romankravchuk](https://commons.wikimedia.org/wiki/File:Town_hall_in_Lviv2018.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 302 | [Львівська національна опера](https://opera.lviv.ua/contacts/osnovni-kontakty/) | [Konstantin Brizhnichenko](https://commons.wikimedia.org/wiki/File:Львівський_національний_академічний_театр_опери_та_балету_імені_Соломії_Крушельницької_13.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 303 | [Стрийський парк](https://lviv.travel/ua/recommendations/place-parks) | [Sofiya Hunchyk](https://commons.wikimedia.org/wiki/File:Стрийський_парк%2C_осінь.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| 304 | [Домініканський собор](https://lviv.travel/ua/places/attractions/dominikanskii-sobor) | [Сергій Криниця (Haidamac)](https://commons.wikimedia.org/wiki/File:Lwow_Dom.JPG) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| 305 | [Вірменський собор](https://lviv.travel/ua/places/attractions/virmenskii-katedralnii-sobor) | [Wereskowa](https://commons.wikimedia.org/wiki/File:Львів_Вірменський_собор.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 501 | [Готель «Україна»](https://ukraine-hotel.kiev.ua/contacts/) | [ukraine-hotel.s3.amazonaws.com](https://ukraine-hotel.s3.amazonaws.com/cache/62/77/6277cdd4848301edd570dcfeed6a46d5.jpg) |
| 502 | [Готель «Київ»](https://hotel-kyiv.kyiv.ua/contacts/) | [hotel-kyiv.kyiv.ua](https://hotel-kyiv.kyiv.ua/wp-content/uploads/2020/07/kyiv-hotel-homepage-facade.jpg) |
| 601 | [Готель «Жорж»](https://georgehotel.com.ua/ua/contact.html) | [Star61](https://commons.wikimedia.org/wiki/File:Львів%2C_готель_Жорж.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 602 | [Готель Atlas Deluxe](https://atlasdeluxe.com/) | [atlasdeluxe.com](https://atlasdeluxe.com/upload/banner/100/43/87b3985.jpg) |
