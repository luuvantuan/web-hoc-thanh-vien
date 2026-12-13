// Mảng Ngoại ngữ theo luật đa ngôn ngữ (06/12/2026): tiếng Việt chính + English, 简体, 繁體 (đổi từ 简体), Español.
// Ví dụ trong ngôn ngữ đang học (pinyin, chữ Hán, câu tiếng Anh, tiếng Tây Ban Nha) giữ nguyên; phần giải thích được dịch.
import type { Tx } from "@/lib/ml";

const tx = (vi: string, en: string, zh: string, es: string): Tx => ({ vi, en, zh, es });

const BEGINNER = tx("Mới bắt đầu", "Beginner", "初学者", "Principiante");
const ELEMENTARY = tx("Sơ cấp", "Elementary", "初级", "Básico");
const A2B1 = tx("A2–B1", "A2–B1", "A2–B1", "A2–B1");

export const NN_AREA = {
  name: tx("Ngoại ngữ", "Languages", "外语", "Idiomas"),
  desc: tx(
    "Học nói tiếng Anh, tiếng Trung và tiếng Tây Ban Nha từ con số 0 tới tự tin giao tiếp và đi du lịch.",
    "Learn to speak English, Chinese and Spanish from zero to confident conversation and travel.",
    "从零开始学说英语、中文和西班牙语，直到能自信交流和出门旅行。",
    "Aprende a hablar inglés, chino y español desde cero hasta conversar y viajar con confianza.",
  ),
  who: tx(
    "Người mất gốc hoặc mới bắt đầu, muốn nói được chứ không chỉ học ngữ pháp.",
    "Complete beginners or people who have forgotten everything and want to actually speak, not just study grammar.",
    "零基础或基础薄弱、想真正开口说而不只是学语法的人。",
    "Principiantes o personas que lo han olvidado todo y quieren hablar de verdad, no solo estudiar gramática.",
  ),
  points: [
    tx("Phát âm đúng ngay từ đầu: ký hiệu IPA, pinyin và 4 thanh, cách đọc tiếng Tây Ban Nha", "Pronounce correctly from the start: IPA symbols, pinyin and the four tones, how to read Spanish", "一开始就发音正确：国际音标、拼音和四声、西班牙语的读法", "Pronunciar bien desde el principio: símbolos AFI, pinyin y los cuatro tonos, cómo se lee el español"),
    tx("Mẫu câu dùng được ngay: chào hỏi, gọi món, mua sắm, hỏi đường", "Phrases you can use straight away: greetings, ordering food, shopping, asking the way", "马上能用的句型：打招呼、点菜、购物、问路", "Frases que puedes usar enseguida: saludar, pedir comida, comprar, preguntar el camino"),
    tx("Ngữ pháp tối thiểu để tự đặt câu và kể chuyện", "The minimum grammar you need to build your own sentences and tell stories", "自己造句、讲故事所需的最少语法", "La gramática mínima para formar tus propias frases y contar historias"),
    tx("Tự đi du lịch: sân bay, khách sạn, tàu xe và xử lý sự cố", "Travel on your own: airports, hotels, transport and handling problems", "独自旅行：机场、酒店、交通和处理意外", "Viajar por tu cuenta: aeropuertos, hoteles, transporte y resolver imprevistos"),
  ],
};

export const LANG_ML: Record<string, { name: Tx; desc: Tx; flag: string }> = {
  "tieng-anh": {
    flag: "EN",
    name: tx("Tiếng Anh", "English", "英语", "Inglés"),
    desc: tx(
      "Nói tiếng Anh từ câu đầu tiên tới tự tin đi du lịch, có ký hiệu phát âm chuẩn từ điển Mỹ.",
      "Speak English from your very first sentence to confident travel, with American dictionary pronunciation symbols.",
      "从第一句话开始说英语，直到自信地出国旅行，附美式词典标准音标。",
      "Habla inglés desde la primera frase hasta viajar con confianza, con los símbolos de pronunciación del diccionario estadounidense.",
    ),
  },
  "tieng-trung": {
    flag: "中",
    name: tx("Tiếng Trung", "Chinese", "中文", "Chino"),
    desc: tx(
      "Pinyin, thanh điệu, mẫu câu hằng ngày và chữ Hán, tận dụng lợi thế từ Hán Việt.",
      "Pinyin, tones, everyday phrases and Chinese characters, making the most of Sino-Vietnamese words.",
      "拼音、声调、日常句型和汉字，充分利用汉越词的优势。",
      "Pinyin, tonos, frases cotidianas y caracteres chinos, aprovechando las palabras chino-vietnamitas.",
    ),
  },
  "tieng-tay-ban-nha": {
    flag: "ES",
    name: tx("Tiếng Tây Ban Nha", "Spanish", "西班牙语", "Español"),
    desc: tx(
      "Phát âm viết sao đọc vậy, mẫu câu du lịch, ngữ pháp tối thiểu để nói được — rồi đọc địa lí, lịch sử, văn học bằng tiếng Tây Ban Nha (A2–B1).",
      "Read it as it's written, travel phrases and the minimum grammar to speak — then read geography, history and literature in Spanish (A2–B1).",
      "怎么写就怎么读，旅行句型和开口所需的最少语法——然后用西班牙语读地理、历史和文学（A2–B1）。",
      "Se lee como se escribe, frases de viaje y la gramática mínima para hablar; después, geografía, historia y literatura en español (A2–B1).",
    ),
  },
};

type C = { name: Tx; subtitle: Tx; level: Tx; learn: Tx[] };

export const NN_COURSES: Record<string, C> = {
  // ───────── Tiếng Anh ─────────
  "dam-mo-mieng": {
    name: tx("Dám mở miệng", "Dare to Speak", "敢于开口", "Atrévete a hablar"),
    subtitle: tx(
      "7 ngày đầu học nói tiếng Anh cho người mất gốc — từ câu chào đầu tiên tới đoạn tự giới thiệu 30 giây.",
      "Your first 7 days of speaking English from zero — from your first greeting to a 30-second self-introduction.",
      "零基础学说英语的头 7 天——从第一句问候到 30 秒自我介绍。",
      "Tus primeros 7 días hablando inglés desde cero: del primer saludo a una presentación de 30 segundos.",
    ),
    level: BEGINNER,
    learn: [
      tx("Hiểu vì sao học lâu mà vẫn không nói được, và cách học ngược lại", "Understand why years of study still leave you unable to speak, and how to learn the other way round", "明白为什么学了很久还是说不出口，以及反过来学的方法", "Entender por qué después de años sigues sin hablar, y cómo aprender al revés"),
      tx("Tự đọc đúng mọi từ mới bằng ký hiệu phát âm của từ điển Mỹ", "Read any new word correctly using American dictionary pronunciation symbols", "借助美式词典音标自己读对每个生词", "Leer bien cualquier palabra nueva con los símbolos de pronunciación del diccionario estadounidense"),
      tx("10 câu giới thiệu bản thân dùng được ngay", "10 self-introduction sentences you can use right away", "10 句马上能用的自我介绍", "10 frases para presentarte que puedes usar enseguida"),
      tx("Sửa 5 lỗi phát âm người Việt hay mắc", "Fix the 5 pronunciation mistakes Vietnamese speakers make most", "纠正越南人最常犯的 5 个发音错误", "Corregir los 5 errores de pronunciación más comunes de los vietnamitas"),
      tx("Tự luyện nói mỗi ngày với AI và bằng cách nói đuổi", "Practise speaking every day with AI and by shadowing", "每天用 AI 和跟读法自己练口语", "Practicar a diario con IA y con la técnica de shadowing (repetir tras el audio)"),
      tx("Nói trọn một đoạn tự giới thiệu 30 giây", "Give a complete 30-second self-introduction", "完整说出一段 30 秒的自我介绍", "Hacer una presentación completa de 30 segundos"),
    ],
  },
  "tinh-huong-hang-ngay": {
    name: tx("Tình huống hằng ngày", "Everyday Situations", "日常情景", "Situaciones cotidianas"),
    subtitle: tx(
      "Ra ngoài là dùng được: gọi đồ, mua sắm, hỏi đường, gọi điện thoại và nói chuyện phiếm.",
      "Use it as soon as you step outside: ordering, shopping, asking the way, phone calls and small talk.",
      "一出门就用得上：点餐、购物、问路、打电话和闲聊。",
      "Para usar en cuanto sales de casa: pedir, comprar, preguntar el camino, llamar por teléfono y charlar.",
    ),
    level: BEGINNER,
    learn: [
      tx("Nói giá, giờ, số điện thoại — không nhầm 13 với 30", "Say prices, times and phone numbers — without mixing up 13 and 30", "说价格、时间、电话号码——不再把 13 和 30 弄混", "Decir precios, horas y números de teléfono sin confundir 13 y 30"),
      tx("Gọi đồ ở quán cà phê, nhà hàng và xin hoá đơn", "Order at cafés and restaurants and ask for the bill", "在咖啡馆、餐厅点餐和要账单", "Pedir en cafeterías y restaurantes y pedir la cuenta"),
      tx("Hỏi size, thử đồ, đổi trả khi mua sắm", "Ask for sizes, try things on and return items when shopping", "购物时问尺码、试穿、退换货", "Preguntar tallas, probarte ropa y hacer devoluciones al comprar"),
      tx("Hỏi đường và nghe hiểu người ta chỉ đường", "Ask the way and understand the directions you get", "问路并听懂别人的指路", "Preguntar el camino y entender las indicaciones"),
      tx("Gọi điện, đánh vần tên, xin nói lại khi sóng yếu", "Make phone calls, spell your name, ask people to repeat on a bad line", "打电话、拼写名字、信号不好时请对方再说一遍", "Llamar por teléfono, deletrear tu nombre y pedir que repitan cuando hay mala cobertura"),
      tx("Chuyện phiếm về thời tiết, cuối tuần", "Small talk about the weather and the weekend", "聊天气和周末", "Charlar sobre el tiempo y el fin de semana"),
    ],
  },
  "ke-ve-cuoc-song-cua-minh": {
    name: tx("Kể về cuộc sống của mình", "Talking About Your Life", "讲讲自己的生活", "Hablar de tu vida"),
    subtitle: tx(
      "Kể về một ngày của bạn, sở thích, gia đình, chuyện hôm qua và kế hoạch sắp tới — đủ 3 thì.",
      "Talk about your day, hobbies, family, what happened yesterday and your plans — in all three tenses.",
      "讲你的一天、爱好、家人、昨天的事和接下来的计划——三种时态都用上。",
      "Habla de tu día, tus aficiones, tu familia, lo que pasó ayer y tus planes, usando los tres tiempos.",
    ),
    level: BEGINNER,
    learn: [
      tx("Kể một ngày bình thường, đọc đúng đuôi -s", "Describe an ordinary day and pronounce the -s ending correctly", "讲述普通的一天，读对词尾 -s", "Contar un día normal y pronunciar bien la terminación -s"),
      tx("Nói sở thích có chi tiết với like / love / enjoy + V-ing", "Talk about hobbies in detail with like / love / enjoy + V-ing", "用 like / love / enjoy + V-ing 具体地说爱好", "Hablar de aficiones con detalle con like / love / enjoy + V-ing"),
      tx("Giới thiệu gia đình, hết nhầm he và she", "Introduce your family and stop mixing up he and she", "介绍家人，不再混淆 he 和 she", "Presentar a tu familia sin confundir he y she"),
      tx("Kể chuyện đã qua, đọc đúng đuôi -ed", "Tell stories about the past and pronounce the -ed ending correctly", "讲过去的事，读对词尾 -ed", "Contar cosas del pasado y pronunciar bien la terminación -ed"),
      tx("Nói kế hoạch với going to và will", "Talk about plans with going to and will", "用 going to 和 will 说计划", "Hablar de planes con going to y will"),
      tx("Nêu ý kiến có lý do: I think… because…", "Give opinions with reasons: I think… because…", "有理由地表达观点：I think… because…", "Dar tu opinión con razones: I think… because…"),
    ],
  },
  "noi-tu-nhien-hon": {
    name: tx("Nói tự nhiên hơn", "Sounding More Natural", "说得更自然", "Hablar con más naturalidad"),
    subtitle: tx(
      "Nối âm, âm yếu, âm t kiểu Mỹ, ngữ điệu — để nghe hiểu người bản xứ và nói bớt giống robot.",
      "Linking, weak forms, the American t and intonation — so you understand native speakers and sound less like a robot.",
      "连读、弱读、美式 t 音、语调——听懂母语者，说话不再像机器人。",
      "Enlace de sonidos, formas débiles, la t estadounidense y entonación, para entender a los nativos y sonar menos robótico.",
    ),
    level: ELEMENTARY,
    learn: [
      tx("Hiểu nhịp nhấn – lướt của tiếng Anh", "Understand the stressed–unstressed rhythm of English", "理解英语重读与弱读的节奏", "Entender el ritmo de sílabas fuertes y débiles del inglés"),
      tx("Nối âm giữa các từ như người bản xứ", "Link words together like native speakers", "像母语者一样把单词连起来读", "Enlazar las palabras como los nativos"),
      tx("Nghe ra âm yếu của to, for, and, can, of", "Hear the weak forms of to, for, and, can, of", "听出 to、for、and、can、of 的弱读", "Reconocer las formas débiles de to, for, and, can, of"),
      tx("Nhận ra 4 cách đọc chữ t kiểu Mỹ", "Recognise the 4 ways Americans pronounce the letter t", "认出美式英语里字母 t 的 4 种读法", "Reconocer las 4 maneras en que los estadounidenses pronuncian la t"),
      tx("Lên giọng, xuống giọng đúng chỗ", "Raise and lower your voice in the right places", "在正确的地方升调、降调", "Subir y bajar la entonación en el lugar adecuado"),
      tx("Nhấn đúng từ để đổi nghĩa câu", "Stress the right word to change a sentence's meaning", "重读不同的词来改变句子的意思", "Acentuar la palabra correcta para cambiar el sentido de la frase"),
    ],
  },
  "giu-cuoc-tro-chuyen": {
    name: tx("Giữ cuộc trò chuyện", "Keeping the Conversation Going", "让对话继续下去", "Mantener la conversación"),
    subtitle: tx(
      "Không còn trả lời cụt rồi im lặng: hỏi lại, phản ứng, câu giờ, đồng ý, không đồng ý và tạm biệt.",
      "No more one-word answers followed by silence: asking back, reacting, buying time, agreeing, disagreeing and saying goodbye.",
      "不再一句话答完就冷场：反问、回应、争取时间、同意、不同意和道别。",
      "Se acabaron las respuestas de una palabra y el silencio: devolver la pregunta, reaccionar, ganar tiempo, estar de acuerdo o no y despedirse.",
    ),
    level: ELEMENTARY,
    learn: [
      tx("Công thức trả lời + 1 cho mọi câu hỏi", "The \"answer + 1\" formula for any question", "适用于任何问题的“回答 + 1”公式", "La fórmula «respuesta + 1» para cualquier pregunta"),
      tx("Đặt câu hỏi mở và câu hỏi nối tiếp", "Ask open questions and follow-up questions", "提开放式问题和追问", "Hacer preguntas abiertas y preguntas de seguimiento"),
      tx("Phản ứng khi nghe: Really?, That's great!", "React while listening: Really?, That's great!", "听的时候给出回应：Really?、That's great!", "Reaccionar mientras escuchas: Really?, That's great!"),
      tx("Câu đệm và cách nói vòng khi quên từ", "Fillers and how to talk around a word you've forgotten", "填充语，以及忘词时如何绕着说", "Muletillas y cómo explicar una palabra que has olvidado"),
      tx("Không đồng ý mà không mất lòng", "Disagree without offending", "表达不同意见而不伤和气", "Discrepar sin ofender"),
      tx("Kết thúc cuộc trò chuyện tự nhiên", "End a conversation naturally", "自然地结束对话", "Terminar una conversación con naturalidad"),
    ],
  },
  "tieng-anh-di-du-lich": {
    name: tx("Tiếng Anh đi du lịch", "English for Travel", "旅行英语", "Inglés para viajar"),
    subtitle: tx(
      "Tự đi một chuyến từ A đến Z: sân bay, nhập cảnh, khách sạn, đi lại, nhà hàng và xử lý sự cố.",
      "Handle a whole trip from A to Z on your own: airport, immigration, hotel, getting around, restaurants and problems.",
      "独自完成一趟旅行：机场、入境、酒店、出行、餐厅和处理意外。",
      "Haz un viaje de principio a fin por tu cuenta: aeropuerto, inmigración, hotel, transporte, restaurantes e imprevistos.",
    ),
    level: ELEMENTARY,
    learn: [
      tx("Làm thủ tục ở sân bay, nghe thông báo trễ chuyến", "Check in at the airport and understand delay announcements", "在机场办手续，听懂航班延误广播", "Facturar en el aeropuerto y entender los avisos de retraso"),
      tx("Trả lời nhân viên nhập cảnh ngắn gọn, rõ ràng", "Answer immigration officers briefly and clearly", "简短清楚地回答入境官员的问题", "Responder al agente de inmigración de forma breve y clara"),
      tx("Nhận phòng và báo sự cố ở khách sạn", "Check in and report problems at the hotel", "办理入住，向酒店反映问题", "Registrarte y avisar de problemas en el hotel"),
      tx("Mua vé tàu, xe buýt, đi taxi", "Buy train and bus tickets, take taxis", "买火车票、公交票，打出租车", "Comprar billetes de tren y autobús, tomar un taxi"),
      tx("Nói dị ứng, chia hoá đơn, hiểu chuyện tiền tip", "Mention allergies, split the bill and understand tipping", "说明过敏、分摊账单、了解小费习惯", "Hablar de alergias, dividir la cuenta y entender las propinas"),
      tx("Xin giúp đỡ khi lạc, mất đồ, bị ốm", "Ask for help when lost, when you lose something or fall ill", "迷路、丢东西、生病时求助", "Pedir ayuda si te pierdes, pierdes algo o te pones enfermo"),
    ],
  },
  // ───────── Tiếng Trung ─────────
  "tieng-trung-tu-con-so-0": {
    name: tx("Tiếng Trung từ con số 0", "Chinese from Zero", "零基础中文", "Chino desde cero"),
    subtitle: tx(
      "Nhập môn tiếng Trung cho người Việt: pinyin, 4 thanh, chào hỏi, số đếm, gọi món, hỏi đường và cách làm quen chữ Hán.",
      "An introduction to Chinese for Vietnamese speakers: pinyin, the 4 tones, greetings, numbers, ordering food, asking the way and getting to know Chinese characters.",
      "写给越南人的中文入门：拼音、四声、打招呼、数字、点菜、问路，以及如何认识汉字。",
      "Introducción al chino para vietnamitas: pinyin, los 4 tonos, saludos, números, pedir comida, preguntar el camino y primeros pasos con los caracteres.",
    ),
    level: BEGINNER,
    learn: [
      tx("Đọc đúng pinyin và 4 thanh điệu, hai quy tắc biến thanh", "Read pinyin and the 4 tones correctly, plus the two tone-change rules", "读准拼音和四声，掌握两条变调规则", "Leer bien el pinyin y los 4 tonos, con las dos reglas de cambio de tono"),
      tx("Chào hỏi, giới thiệu bản thân, cảm ơn, xin lỗi", "Greet people, introduce yourself, say thank you and sorry", "打招呼、自我介绍、道谢、道歉", "Saludar, presentarte, dar las gracias y pedir perdón"),
      tx("Đếm số, hỏi giá và mặc cả nhẹ nhàng", "Count, ask prices and bargain politely", "数数、问价和礼貌地讲价", "Contar, preguntar precios y regatear con educación"),
      tx("Bốn mẫu câu cơ bản: khẳng định, hỏi với 吗, phủ định 不/没", "Four basic sentence patterns: statements, questions with 吗, negation with 不/没", "四种基本句型：肯定句、用“吗”的疑问句、用“不/没”的否定句", "Cuatro estructuras básicas: afirmación, pregunta con 吗, negación con 不/没"),
      tx("Gọi món với 我要 và lượng từ", "Order food with 我要 and measure words", "用“我要”和量词点菜", "Pedir comida con 我要 y los clasificadores"),
      tx("Làm quen chữ Hán, tận dụng từ Hán Việt", "Get to know Chinese characters, using Sino-Vietnamese words", "认识汉字，利用汉越词", "Familiarizarte con los caracteres chinos aprovechando las palabras chino-vietnamitas"),
    ],
  },
  "tieng-trung-giao-tiep-hang-ngay": {
    name: tx("Tiếng Trung giao tiếp hằng ngày", "Everyday Chinese Conversation", "日常中文会话", "Chino para la conversación diaria"),
    subtitle: tx(
      "Nói về gia đình, sở thích, thói quen, thời tiết, mua sắm, hẹn gặp và cư xử lịch sự khi đến nhà người Trung Quốc.",
      "Talk about family, hobbies, routines, the weather, shopping and making plans, and be polite when visiting a Chinese home.",
      "谈家人、爱好、习惯、天气、购物、约见面，以及去中国人家里做客的礼貌。",
      "Habla de familia, aficiones, rutinas, el tiempo, compras y citas, y compórtate con cortesía al visitar una casa china.",
    ),
    level: ELEMENTARY,
    learn: [
      tx("Giới thiệu gia đình, tuổi, nghề nghiệp", "Introduce your family, age and job", "介绍家人、年龄、职业", "Presentar a tu familia, tu edad y tu trabajo"),
      tx("Nói về sở thích và tần suất", "Talk about hobbies and how often you do things", "谈爱好和频率", "Hablar de aficiones y de con qué frecuencia haces las cosas"),
      tx("Kể thời gian biểu một ngày", "Describe your daily schedule", "讲一天的作息", "Contar tu horario de un día"),
      tx("Mua quần áo: màu, cỡ, thử đồ, giảm giá", "Buy clothes: colours, sizes, trying on, discounts", "买衣服：颜色、尺码、试穿、打折", "Comprar ropa: colores, tallas, probarse, descuentos"),
      tx("Gọi điện, hẹn gặp, từ chối khéo", "Make calls, arrange to meet and decline tactfully", "打电话、约见面、委婉拒绝", "Llamar, quedar y rechazar con tacto"),
      tx("Nói chuyện thời tiết và các mùa", "Talk about the weather and the seasons", "聊天气和季节", "Hablar del tiempo y de las estaciones"),
      tx("Đến chơi nhà, chúc mừng, phép lịch sự", "Visiting someone's home, congratulations and good manners", "去别人家做客、祝贺、礼貌", "Visitar una casa, felicitar y las normas de cortesía"),
    ],
  },
  "ngu-phap-tieng-trung-co-ban": {
    name: tx("Ngữ pháp tiếng Trung cơ bản", "Basic Chinese Grammar", "基础中文语法", "Gramática básica del chino"),
    subtitle: tx(
      "Bảy điểm ngữ pháp nền tảng để tự đặt câu: 的, 了, 过, 在, 会 – 能 – 可以, câu so sánh 比, bổ ngữ 得 và giới từ.",
      "Seven core grammar points for building your own sentences: 的, 了, 过, 在, 会 – 能 – 可以, comparisons with 比, the 得 complement and prepositions.",
      "自己造句所需的七个基础语法点：的、了、过、在、会—能—可以、“比”字句、“得”补语和介词。",
      "Siete puntos gramaticales básicos para formar tus propias frases: 的, 了, 过, 在, 会 – 能 – 可以, comparaciones con 比, el complemento 得 y las preposiciones.",
    ),
    level: ELEMENTARY,
    learn: [
      tx("Dùng 的 cho sở hữu và bổ nghĩa", "Use 的 for possession and description", "用“的”表示所属和修饰", "Usar 的 para la posesión y para describir"),
      tx("Nói việc đã xong với 了, phủ định với 没", "Say something is done with 了 and negate it with 没", "用“了”说完成的事，用“没”否定", "Decir que algo ya está hecho con 了 y negarlo con 没"),
      tx("Kể trải nghiệm với 过, việc đang làm với 在", "Talk about experiences with 过 and actions in progress with 在", "用“过”讲经历，用“在”讲正在做的事", "Hablar de experiencias con 过 y de acciones en curso con 在"),
      tx("Phân biệt 会, 能, 可以, 想, 要", "Tell 会, 能, 可以, 想 and 要 apart", "分清“会、能、可以、想、要”", "Distinguir 会, 能, 可以, 想 y 要"),
      tx("So sánh với 比, 没有, 一样", "Compare with 比, 没有 and 一样", "用“比、没有、一样”比较", "Comparar con 比, 没有 y 一样"),
      tx("Nhận xét mức độ với bổ ngữ 得", "Describe how well something is done with the 得 complement", "用“得”补语评价程度", "Valorar cómo se hace algo con el complemento 得"),
      tx("Dùng giới từ 在, 从…到, 给, 跟, 离", "Use the prepositions 在, 从…到, 给, 跟 and 离", "使用介词“在、从…到、给、跟、离”", "Usar las preposiciones 在, 从…到, 给, 跟 y 离"),
    ],
  },
  "tieng-trung-di-du-lich": {
    name: tx("Tiếng Trung đi du lịch", "Chinese for Travel", "旅行中文", "Chino para viajar"),
    subtitle: tx(
      "Tự đi Trung Quốc: sân bay, khách sạn, taxi – tàu cao tốc, nhà hàng, thanh toán quét mã và xử lý sự cố.",
      "Travel in China on your own: airports, hotels, taxis and high-speed trains, restaurants, QR-code payments and handling problems.",
      "独自去中国：机场、酒店、出租车和高铁、餐厅、扫码支付和处理意外。",
      "Viaja solo por China: aeropuertos, hoteles, taxis y trenes de alta velocidad, restaurantes, pago con código QR e imprevistos.",
    ),
    level: ELEMENTARY,
    learn: [
      tx("Làm thủ tục sân bay, trả lời nhập cảnh", "Check in at the airport and answer immigration questions", "办理登机手续，回答入境问题", "Facturar en el aeropuerto y responder en inmigración"),
      tx("Nhận phòng, báo sự cố ở khách sạn", "Check in and report problems at the hotel", "办理入住，向酒店反映问题", "Registrarte y avisar de problemas en el hotel"),
      tx("Đi taxi, tàu điện ngầm, tàu cao tốc", "Take taxis, the metro and high-speed trains", "坐出租车、地铁、高铁", "Tomar taxis, el metro y trenes de alta velocidad"),
      tx("Gọi món, dặn độ cay, gói mang về", "Order food, say how spicy you want it, get takeaway", "点菜、说辣度、打包带走", "Pedir comida, decir cuánto picante quieres y pedir para llevar"),
      tx("Thanh toán bằng ví điện tử, xin hoá đơn", "Pay with e-wallets and ask for a receipt", "用电子钱包付款，要发票", "Pagar con monedero electrónico y pedir factura"),
      tx("Xin giúp đỡ khi lạc, mất đồ, ốm", "Ask for help when lost, when you lose something or fall ill", "迷路、丢东西、生病时求助", "Pedir ayuda si te pierdes, pierdes algo o te pones enfermo"),
    ],
  },
  // ───────── Tiếng Tây Ban Nha ─────────
  "tieng-tay-ban-nha-tu-con-so-0": {
    name: tx("Tiếng Tây Ban Nha từ con số 0", "Spanish from Zero", "零基础西班牙语", "Español desde cero"),
    subtitle: tx(
      "Nhập môn tiếng Tây Ban Nha: phát âm viết sao đọc vậy, chào hỏi, số đếm, ngữ pháp tối thiểu, nhà hàng và hỏi đường.",
      "An introduction to Spanish: read it as it's written, greetings, numbers, minimum grammar, restaurants and asking the way.",
      "西班牙语入门：怎么写就怎么读、打招呼、数字、最少的语法、餐厅和问路。",
      "Introducción al español: se lee como se escribe, saludos, números, gramática mínima, restaurantes y preguntar el camino.",
    ),
    level: BEGINNER,
    learn: [
      tx("Đọc đúng 5 nguyên âm, phụ âm đặc biệt và trọng âm", "Pronounce the 5 vowels, special consonants and stress correctly", "读准 5 个元音、特殊辅音和重音", "Pronunciar bien las 5 vocales, las consonantes especiales y el acento"),
      tx("Chào hỏi, giới thiệu bản thân, dùng tú và usted", "Greet people, introduce yourself, use tú and usted", "打招呼、自我介绍，使用 tú 和 usted", "Saludar, presentarte y usar tú y usted"),
      tx("Đếm số, hỏi giá khi mua sắm", "Count and ask prices when shopping", "数数，购物时问价", "Contar y preguntar precios al comprar"),
      tx("Giống đực – cái, ser và estar, chia động từ -ar", "Masculine and feminine, ser and estar, conjugating -ar verbs", "阳性和阴性、ser 和 estar、-ar 动词变位", "Masculino y femenino, ser y estar, conjugar verbos en -ar"),
      tx("Gọi món ở nhà hàng, nói thích – không thích", "Order at a restaurant and say what you like and don't like", "在餐厅点菜，说喜欢和不喜欢", "Pedir en un restaurante y decir lo que te gusta y lo que no"),
      tx("Mẹo học nhanh từ vựng giống tiếng Anh", "Tricks for quickly learning words that look like English", "快速记住和英语相似的词汇的窍门", "Trucos para aprender rápido las palabras parecidas al inglés"),
    ],
  },
  "tieng-tay-ban-nha-giao-tiep-hang-ngay": {
    name: tx("Tiếng Tây Ban Nha giao tiếp hằng ngày", "Everyday Spanish Conversation", "日常西班牙语会话", "Español para la conversación diaria"),
    subtitle: tx(
      "Nói về gia đình, sở thích, thói quen, thời tiết, mua sắm, hẹn gặp và văn hoá ứng xử của người nói tiếng Tây Ban Nha.",
      "Talk about family, hobbies, routines, the weather, shopping and making plans, plus the social customs of Spanish speakers.",
      "谈家人、爱好、习惯、天气、购物、约见面，以及说西班牙语的人的待人接物文化。",
      "Habla de familia, aficiones, rutinas, el tiempo, compras y citas, y conoce las costumbres sociales de los hispanohablantes.",
    ),
    level: ELEMENTARY,
    learn: [
      tx("Giới thiệu gia đình, tuổi, nghề nghiệp", "Introduce your family, age and job", "介绍家人、年龄、职业", "Presentar a tu familia, tu edad y tu trabajo"),
      tx("Nói sở thích với gustar, encantar", "Talk about likes with gustar and encantar", "用 gustar、encantar 说爱好", "Hablar de gustos con gustar y encantar"),
      tx("Kể thói quen với động từ phản thân", "Describe routines with reflexive verbs", "用自反动词讲日常习惯", "Contar tu rutina con verbos reflexivos"),
      tx("Mua quần áo: cỡ, màu, thử đồ", "Buy clothes: sizes, colours, trying on", "买衣服：尺码、颜色、试穿", "Comprar ropa: tallas, colores, probarse"),
      tx("Hẹn gặp, gọi điện, từ chối lịch sự", "Arrange to meet, make calls and decline politely", "约见面、打电话、礼貌地拒绝", "Quedar, llamar por teléfono y rechazar con educación"),
      tx("Nói chuyện thời tiết, các mùa", "Talk about the weather and the seasons", "聊天气和季节", "Hablar del tiempo y de las estaciones"),
      tx("Văn hoá chào hỏi, giờ ăn, lời chúc", "Greeting customs, mealtimes and good wishes", "问候文化、用餐时间、祝福语", "Costumbres al saludar, horarios de comida y felicitaciones"),
    ],
  },
  "ngu-phap-tieng-tay-ban-nha-co-ban": {
    name: tx("Ngữ pháp tiếng Tây Ban Nha cơ bản", "Basic Spanish Grammar", "基础西班牙语语法", "Gramática básica del español"),
    subtitle: tx(
      "Ngữ pháp nền tảng để tự đặt câu: chia động từ -ar, -er, -ir, động từ bất quy tắc, tương lai gần, thì quá khứ, đại từ và por – para.",
      "The core grammar for building your own sentences: -ar, -er, -ir verbs, irregular verbs, the near future, the past tense, pronouns and por vs para.",
      "自己造句所需的基础语法：-ar、-er、-ir 动词变位，不规则动词，最近将来时，过去时，代词以及 por 和 para。",
      "La gramática básica para formar tus propias frases: verbos en -ar, -er, -ir, verbos irregulares, futuro próximo, pasado, pronombres y por y para.",
    ),
    level: ELEMENTARY,
    learn: [
      tx("Chia đủ 6 ngôi động từ -ar, -er, -ir", "Conjugate -ar, -er and -ir verbs in all 6 persons", "-ar、-er、-ir 动词 6 个人称的完整变位", "Conjugar los verbos en -ar, -er e -ir en las 6 personas"),
      tx("Nắm 7 động từ bất quy tắc dùng nhiều nhất", "Master the 7 most common irregular verbs", "掌握最常用的 7 个不规则动词", "Dominar los 7 verbos irregulares más usados"),
      tx("Nói kế hoạch với ir a + động từ", "Talk about plans with ir a + verb", "用 ir a + 动词说计划", "Hablar de planes con ir a + verbo"),
      tx("Nói việc đang làm với estar + gerundio", "Say what you're doing now with estar + gerundio", "用 estar + gerundio 说正在做的事", "Decir lo que estás haciendo con estar + gerundio"),
      tx("Kể chuyện quá khứ với pretérito indefinido", "Tell stories about the past with the pretérito indefinido", "用 pretérito indefinido 讲过去的事", "Contar el pasado con el pretérito indefinido"),
      tx("Dùng đại từ lo, la, le đúng chỗ", "Use the pronouns lo, la and le correctly", "正确使用代词 lo、la、le", "Usar bien los pronombres lo, la y le"),
      tx("Phân biệt por và para", "Tell por and para apart", "分清 por 和 para", "Distinguir por y para"),
    ],
  },
  "tieng-tay-ban-nha-di-du-lich": {
    name: tx("Tiếng Tây Ban Nha đi du lịch", "Spanish for Travel", "旅行西班牙语", "Español para viajar"),
    subtitle: tx(
      "Tự đi Tây Ban Nha hoặc Mỹ Latin: sân bay, khách sạn, tàu xe, tapas và thực đơn, chợ, sự cố và văn hoá địa phương.",
      "Travel in Spain or Latin America on your own: airports, hotels, transport, tapas and menus, markets, problems and local culture.",
      "独自去西班牙或拉丁美洲：机场、酒店、交通、tapas 和菜单、市场、意外和当地文化。",
      "Viaja solo por España o América Latina: aeropuertos, hoteles, transporte, tapas y menús, mercados, imprevistos y cultura local.",
    ),
    level: ELEMENTARY,
    learn: [
      tx("Làm thủ tục sân bay, trả lời nhập cảnh", "Check in at the airport and answer immigration questions", "办理登机手续，回答入境问题", "Facturar en el aeropuerto y responder en inmigración"),
      tx("Nhận phòng, báo sự cố ở khách sạn", "Check in and report problems at the hotel", "办理入住，向酒店反映问题", "Registrarte y avisar de problemas en el hotel"),
      tx("Mua vé tàu xe, đi taxi, metro", "Buy train and bus tickets, take taxis and the metro", "买车票，坐出租车、地铁", "Comprar billetes, tomar taxis y el metro"),
      tx("Gọi tapas, menú del día, báo dị ứng", "Order tapas and the menú del día, and mention allergies", "点 tapas 和 menú del día，说明过敏", "Pedir tapas y el menú del día, y avisar de alergias"),
      tx("Mua sắm ở chợ, hỏi giá, xin bớt", "Shop at markets, ask prices and ask for a discount", "在市场购物、问价、讲价", "Comprar en el mercado, preguntar precios y pedir descuento"),
      tx("Xin giúp đỡ khi bị mất đồ, ốm, khẩn cấp", "Ask for help when you lose something, fall ill or face an emergency", "丢东西、生病、遇到紧急情况时求助", "Pedir ayuda si pierdes algo, te pones enfermo o hay una emergencia"),
    ],
  },
  "geografia-del-mundo-hispanohablante": {
    name: tx("Địa lí thế giới nói tiếng Tây Ban Nha", "Geography of the Spanish-Speaking World", "西语世界地理", "Geografía del mundo hispanohablante"),
    subtitle: tx(
      "Bản đồ các nước nói tiếng Tây Ban Nha: địa lí Tây Ban Nha, Mỹ Latin, Andes, Amazon và Patagonia.",
      "Explore Spain and Latin America through mountains, rivers, regions and landscapes.",
      "西语国家地图：西班牙、拉丁美洲、安第斯山脉、亚马孙和巴塔哥尼亚的地理。",
      "Recorre España y América Latina a través de montañas, ríos, regiones y paisajes.",
    ),
    level: A2B1,
    learn: [
      tx("Thế giới nói tiếng Tây Ban Nha trên bản đồ", "The Spanish-speaking world on the map", "地图上的西语世界", "El mundo hispanohablante en el mapa"),
      tx("Địa lí Tây Ban Nha", "The geography of Spain", "西班牙地理", "La geografía de España"),
      tx("Andes, Amazon và Patagonia", "The Andes, the Amazon and Patagonia", "安第斯山脉、亚马孙和巴塔哥尼亚", "Los Andes, la Amazonia y Patagonia"),
    ],
  },
  "historia-de-los-pueblos-hispanohablantes": {
    name: tx("Lịch sử các dân tộc nói tiếng Tây Ban Nha", "History of the Spanish-Speaking Peoples", "西语民族历史", "Historia de los pueblos hispanohablantes"),
    subtitle: tx(
      "Lịch sử Maya, Aztec, Inca, Al-Ándalus và các cuộc giành độc lập ở châu Mỹ.",
      "Explore the Maya, Aztec and Inca civilizations, Al-Andalus and the independence movements of the Americas.",
      "玛雅、阿兹特克、印加、安达卢斯的历史，以及美洲的独立运动。",
      "Conoce las civilizaciones originarias, Al-Ándalus y las independencias americanas.",
    ),
    level: A2B1,
    learn: [
      tx("Maya, Aztec và Inca", "The Maya, Aztec and Inca civilizations", "玛雅、阿兹特克和印加", "Mayas, aztecas e incas"),
      tx("Al-Ándalus và năm 1492", "Al-Andalus and 1492", "安达卢斯与 1492 年", "Al-Ándalus y 1492"),
      tx("Các cuộc độc lập và nhân vật lịch sử", "Independence movements and their leaders", "独立运动及其历史人物", "Las independencias y sus protagonistas"),
    ],
  },
  "literatura-y-cultura-hispanohablantes": {
    name: tx("Văn học và văn hoá Tây Ban Nha", "Literature and Culture of the Spanish-Speaking World", "西语文学与文化", "Literatura y cultura hispanohablantes"),
    subtitle: tx(
      "Văn học và văn hoá Tây Ban Nha: Don Quijote, thơ, boom Mỹ Latin, lễ hội và di sản.",
      "Read Cervantes, Hispanic poets and the Latin American boom; discover festivals and heritage.",
      "西语文学与文化：《堂吉诃德》、诗歌、拉美文学爆炸、节日和遗产。",
      "Lee a Cervantes, poetas hispanos y autores del boom; descubre fiestas y patrimonio.",
    ),
    level: A2B1,
    learn: [
      tx("Don Quijote và Cervantes", "Don Quixote and Cervantes", "《堂吉诃德》与塞万提斯", "Don Quijote y Cervantes"),
      tx("Thơ văn Mỹ Latin", "Hispanic American poetry", "拉丁美洲诗歌", "Poesía hispanoamericana"),
      tx("Cơn boom văn học và hiện thực huyền ảo", "The literary boom and magical realism", "文学爆炸与魔幻现实主义", "El boom y el realismo mágico"),
      tx("Lễ hội và di sản", "Festivals and heritage", "节日与遗产", "Fiestas y patrimonio"),
    ],
  },
};
