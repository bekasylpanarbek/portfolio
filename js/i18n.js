// Russian lives in index.html, English and Kazakh are here. Strings used only by scripts are listed for all three.
window.TEXT = {
en: {
skip: 'Skip to content', n1: 'About', n3: 'Apps', n4: 'Stack', n5: 'Contact',
role: 'Backend developer, Taraz', lead: 'I build REST APIs with Node.js, TypeScript and PostgreSQL. Looking for an internship.',
game: 'Right now you are a request, GET /bekasyl. Pass the six checks of my server and reach the database.',
enter: 'Send the request', hurry: 'Skip to contacts',
aboutH: 'Third-year student who writes backends',
aboutP: 'I study Information Technology at Jambyl Innovative Higher College. I care about what makes an API trustworthy: validation, authentication, rate limiting and clear errors.',
kz: 'Kazakh', kzL: 'native', ru: 'Russian', ruL: 'fluent', en: 'English',
apiH: 'register-login: nobody gets in unchecked', apiP: 'Registration, JWT login and a protected profile. Send a request and see which check stops it.',
simNote: 'The responses were recorded from the real code, with an in-memory stand-in for the database. This site sends nothing.',
d1: 'The token carries only a user id', d1p: 'It lives for one hour and holds no personal data and no password hash.',
d2: 'The server refuses to start with bad settings', d2p: 'A JWT secret shorter than 32 characters stops the launch with a clear message.',
d3: 'A login error does not reveal what was wrong', d3p: 'An unknown email and a wrong password get the same 401 response.',
code: 'Code on GitHub',
msgH: 'Telegram-style messenger', msgP: 'Sign-in by phone number and SMS code, contacts, and private chats that update at once. Only the members of a chat can read it: Firestore rules check that. Without Firebase the app starts in a local demo mode.',
bankH: 'Banking app demo', bankP: 'Cards, transfers by phone and card number, QR and utility payments. The balance and the history entry change in one Firestore transaction. A study project inspired by Halyk Bank, with no real banking operations.',
duelH: 'StudyDuel: a duel of knowledge', duelP: 'Up to ten flashcard questions against a demo opponent, who scores each time you miss. The score lives in Firestore and changes on screen at once. There are also decks, statistics and a leaderboard.',
stackH: 'My stack, packed in containers', s1: 'Languages', s2: 'Backend', s3: 'Data', s4: 'Security', s5: 'Mobile', s6: 'Tools',
endP: 'You passed every check. Now it is my turn: I am looking for a backend internship.', endP2: 'I want to work on a real product, in a team and with code review.', copy: 'Copy'
},
kk: {
skip: 'Мазмұнға өту', n1: 'Мен туралы', n3: 'Қосымшалар', n4: 'Стек', n5: 'Байланыс',
role: 'Бэкенд-әзірлеуші, Тараз', lead: 'Node.js, TypeScript және PostgreSQL-де REST API жазамын. Тағылымдама іздеймін.',
game: 'Қазір сіз GET /bekasyl сұрауысыз. Серверімнің алты тексерісінен өтіп, дерекқорға жетіңіз.',
enter: 'Сұрау жіберу', hurry: 'Бірден байланысқа',
aboutH: 'Үшінші курста оқимын және бэкенд жазамын',
aboutP: 'Жамбыл инновациялық жоғары колледжінде «Ақпараттық технологиялар» мамандығында оқимын. Мен үшін API-ді сенімді ететін нәрселер маңызды: деректерді тексеру, аутентификация, сұрауларды шектеу және түсінікті қателер.',
kz: 'Қазақша', kzL: 'ана тілім', ru: 'Орысша', ruL: 'еркін', en: 'Ағылшынша',
apiH: 'register-login: тексерусіз ешкім кірмейді', apiP: 'Тіркелу, JWT арқылы кіру және қорғалған профиль. Сұрау жіберіп, оны қай тексеріс тоқтататынын көріңіз.',
simNote: 'Жауаптар нақты кодтан жазып алынған, дерекқордың орнына жадтағы уақытша қойма қолданылды. Сайт ешқандай сұрау жібермейді.',
d1: 'Токенде тек пайдаланушының id-і бар', d1p: 'Ол бір сағат жарамды, ішінде жеке дерек те, құпиясөз хеші де жоқ.',
d2: 'Баптау қате болса, сервер іске қосылмайды', d2p: '32 таңбадан қысқа JWT кілті іске қосуды түсінікті хабарламамен тоқтатады.',
d3: 'Кіру қатесі ненің дұрыс емес екенін айтпайды', d3p: 'Белгісіз email де, қате құпиясөз де бірдей 401 жауабын алады.',
code: 'GitHub-тағы код',
msgH: 'Telegram стиліндегі мессенджер', msgP: 'Телефон нөмірі мен SMS коды арқылы кіру, контактілер және бірден жаңаратын жеке чаттар. Чатты тек оның қатысушылары оқи алады: мұны Firestore ережелері тексереді. Firebase болмаса, қосымша жергілікті демо-режимде іске қосылады.',
bankH: 'Банк қосымшасының демосы', bankP: 'Карталар, телефон және карта нөмірі бойынша аударымдар, QR және коммуналдық төлемдер. Баланс пен тарихтағы жазба Firestore-дың бір транзакциясында өзгереді. Halyk Bank үлгісімен жасалған оқу жобасы, нақты банк операциялары жоқ.',
duelH: 'StudyDuel: білім сайысы', duelP: 'Карточкалар бойынша онға дейін сұрақ. Қарсылас демо-ойыншы: әр қатеңіз үшін ол ұпай алады. Ұпай Firestore-да сақталып, экранда бірден өзгереді. Сондай-ақ колодалар, статистика және көшбасшылар кестесі бар.',
stackH: 'Менің стегім контейнерлерде', s1: 'Тілдер', s2: 'Бэкенд', s3: 'Деректер', s4: 'Қауіпсіздік', s5: 'Мобильді', s6: 'Құралдар',
endP: 'Сіз барлық тексерістен өттіңіз. Енді кезек менде: бэкенд-әзірлеуші ретінде тағылымдама іздеймін.', endP2: 'Нақты өнімде, командада және код-ревьюмен жұмыс істегім келеді.', copy: 'Көшіру'
}};

window.SAY = {
ru: { copied: 'Скопировано', state: { pass: 'пройдено', stop: 'остановлен здесь', skip2: 'не нужна', wait: 'не дошёл' }, start: 'запрос отправлен',
checks: ['безопасные заголовки', 'только разрешённые сайты', 'тело не больше 10 КБ', '100 запросов за 15 минут', 'поля проверены', 'подпись верна', 'данные получены'],
cases: [['Новый аккаунт', 'Аккаунт создан. Хеш пароля сохранён, но в ответ не попадает.'], ['Слабый пароль', 'Zod отклоняет запрос ещё до обращения к базе.'], ['Email занят', 'Данные верные, но такой email уже есть.'], ['Подбор пароля', 'На вход и регистрацию вместе даётся 10 запросов за 15 минут.'], ['Большой запрос', 'Express принимает не больше 10 КБ JSON.'], ['Без токена', 'Профиль открывается только с действительным токеном.'], ['С токеном', 'Пользователь найден по id из токена.']] },
en: { copied: 'Copied', state: { pass: 'passed', stop: 'stopped here', skip2: 'not needed', wait: 'not reached' }, start: 'request sent',
checks: ['secure headers', 'allowed sites only', 'body up to 10 KB', '100 requests per 15 minutes', 'fields are valid', 'signature is valid', 'data received'],
cases: [['New account', 'Account created. The password hash is stored but never returned.'], ['Weak password', 'Zod rejects the request before any database query.'], ['Email taken', 'The data is valid, but this email already has an account.'], ['Password guessing', 'Login and registration share 10 requests per 15 minutes.'], ['Oversized body', 'Express accepts at most 10 KB of JSON.'], ['No token', 'The profile opens only with a valid token.'], ['With a token', 'The user is found by the id inside the token.']] },
kk: { copied: 'Көшірілді', state: { pass: 'өтті', stop: 'осы жерде тоқтады', skip2: 'қажет емес', wait: 'жетпеді' }, start: 'сұрау жіберілді',
checks: ['қауіпсіз тақырыптар', 'тек рұқсат етілген сайттар', 'сұрау 10 КБ-тан аспайды', '15 минутта 100 сұрау', 'өрістер тексерілді', 'қолтаңба дұрыс', 'деректер алынды'],
cases: [['Жаңа аккаунт', 'Аккаунт құрылды. Құпиясөз хеші сақталды, бірақ жауапқа қосылмайды.'], ['Әлсіз құпиясөз', 'Zod сұрауды дерекқорға жетпей тұрып қайтарады.'], ['Email бос емес', 'Деректер дұрыс, бірақ бұл email тіркелген.'], ['Құпиясөзді болжау', 'Кіру мен тіркелуге бірге 15 минутта 10 сұрау беріледі.'], ['Үлкен сұрау', 'Express 10 КБ-тан артық JSON қабылдамайды.'], ['Токенсіз', 'Профиль тек жарамды токенмен ашылады.'], ['Токенмен', 'Пайдаланушы токендегі id бойынша табылды.']] }
};
