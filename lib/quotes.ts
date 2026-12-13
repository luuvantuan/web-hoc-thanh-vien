// Câu trích dẫn truyền động lực (trang đăng nhập, đăng ký, trang chào mừng, cuối khoá).
// Chỉ dùng câu có nguồn rõ ràng; câu hay bị gán nhầm tác giả thì không đưa vào.
type T = { vi: string; en: string; zh: string; hant: string; es: string };
export type Quote = { text: T; by: T };

export const QUOTES: Quote[] = [
  {
    text: { vi: "Học mà thường xuyên ôn luyện, chẳng phải vui lắm sao?", en: "Is it not a pleasure to learn and to practise what you have learned?", zh: "学而时习之，不亦说乎？", hant: "學而時習之，不亦說乎？", es: "¿No es un placer aprender y practicar a su tiempo lo aprendido?" },
    by: { vi: "Khổng Tử, Luận ngữ", en: "Confucius, Analects", zh: "孔子《论语》", hant: "孔子《論語》", es: "Confucio, Analectas" },
  },
  {
    text: { vi: "Đi nghìn dặm cũng bắt đầu từ một bước chân.", en: "A journey of a thousand miles begins beneath one's feet.", zh: "千里之行，始于足下。", hant: "千里之行，始於足下。", es: "Un viaje de mil millas comienza bajo tus pies." },
    by: { vi: "Lão Tử, Đạo Đức Kinh", en: "Laozi, Tao Te Ching", zh: "老子《道德经》", hant: "老子《道德經》", es: "Lao-Tse, Tao Te Ching" },
  },
  {
    text: { vi: "Không có việc gì khó, chỉ sợ lòng không bền. Đào núi và lấp biển, quyết chí ắt làm nên.", en: "Nothing is hard; fear only a heart that gives up. Dig mountains, fill seas: with resolve you will succeed.", zh: "没有什么事是难的，只怕心不坚。挖山填海，立志必能成功。", hant: "沒有什麼事是難的，只怕心不堅。挖山填海，立志必能成功。", es: "Nada es difícil; solo hay que temer un corazón que se rinde. Cava montañas, llena mares: con determinación lo lograrás." },
    by: { vi: "Hồ Chí Minh", en: "Ho Chi Minh", zh: "胡志明", hant: "胡志明", es: "Ho Chi Minh" },
  },
  {
    text: { vi: "Giáo dục là vũ khí mạnh nhất mà bạn có thể dùng để thay đổi thế giới.", en: "Education is the most powerful weapon which you can use to change the world.", zh: "教育是你可以用来改变世界的最强大的武器。", hant: "教育是你可以用來改變世界的最強大的武器。", es: "La educación es el arma más poderosa que puedes usar para cambiar el mundo." },
    by: { vi: "Nelson Mandela", en: "Nelson Mandela", zh: "纳尔逊·曼德拉", hant: "納爾遜·曼德拉", es: "Nelson Mandela" },
  },
  {
    text: { vi: "Cuộc sống giống như đi xe đạp. Muốn giữ thăng bằng, bạn phải tiếp tục tiến lên.", en: "Life is like riding a bicycle. To keep your balance you must keep moving.", zh: "人生就像骑自行车，想保持平衡，就得不断前进。", hant: "人生就像騎自行車，想保持平衡，就得不斷前進。", es: "La vida es como montar en bicicleta. Para mantener el equilibrio hay que seguir avanzando." },
    by: { vi: "Albert Einstein", en: "Albert Einstein", zh: "阿尔伯特·爱因斯坦", hant: "阿爾伯特·愛因斯坦", es: "Albert Einstein" },
  },
  {
    text: { vi: "Khi dạy người khác, ta cũng đang học.", en: "While we teach, we learn.", zh: "教人之时，亦在学习。", hant: "教人之時，亦在學習。", es: "Mientras enseñamos, aprendemos." },
    by: { vi: "Seneca", en: "Seneca", zh: "塞涅卡", hant: "塞涅卡", es: "Séneca" },
  },
  {
    text: { vi: "Ta là những gì ta làm lặp đi lặp lại. Vì thế, xuất sắc không phải một hành động mà là một thói quen.", en: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", zh: "我们反复做的事造就了我们。因此，卓越不是一种行为，而是一种习惯。", hant: "我們反覆做的事造就了我們。因此，卓越不是一種行為，而是一種習慣。", es: "Somos lo que hacemos repetidamente. La excelencia, entonces, no es un acto, sino un hábito." },
    by: { vi: "Will Durant, tóm ý Aristotle", en: "Will Durant, summarising Aristotle", zh: "威尔·杜兰特（概括亚里士多德）", hant: "威爾·杜蘭特（概括亞里斯多德）", es: "Will Durant, resumiendo a Aristóteles" },
  },
  {
    text: { vi: "Đi một ngày đàng, học một sàng khôn.", en: "Travel for a day, and you come back with a basketful of wisdom.", zh: "行一天路，长一筐见识。", hant: "行一天路，長一筐見識。", es: "Viaja un día y volverás con un cesto de sabiduría." },
    by: { vi: "Tục ngữ Việt Nam", en: "Vietnamese proverb", zh: "越南谚语", hant: "越南諺語", es: "Proverbio vietnamita" },
  },
  {
    text: { vi: "Ngọc không mài không thành đồ quý; người không học không biết đạo lý.", en: "Uncut jade cannot become a vessel; a person who does not learn cannot know the Way.", zh: "玉不琢，不成器；人不学，不知道。", hant: "玉不琢，不成器；人不學，不知道。", es: "El jade sin tallar no se vuelve joya; quien no estudia no conoce el camino." },
    by: { vi: "Lễ Ký", en: "Book of Rites", zh: "《礼记》", hant: "《禮記》", es: "Libro de los Ritos" },
  },
  {
    text: { vi: "Thiên tài là một phần trăm cảm hứng và chín mươi chín phần trăm mồ hôi.", en: "Genius is one per cent inspiration and ninety-nine per cent perspiration.", zh: "天才是百分之一的灵感加百分之九十九的汗水。", hant: "天才是百分之一的靈感加百分之九十九的汗水。", es: "El genio es un uno por ciento de inspiración y un noventa y nueve por ciento de transpiración." },
    by: { vi: "Thomas Edison", en: "Thomas Edison", zh: "托马斯·爱迪生", hant: "湯瑪斯·愛迪生", es: "Thomas Edison" },
  },
  {
    text: { vi: "Bản thân tri thức là sức mạnh.", en: "Knowledge itself is power.", zh: "知识本身就是力量。", hant: "知識本身就是力量。", es: "El conocimiento en sí mismo es poder." },
    by: { vi: "Francis Bacon", en: "Francis Bacon", zh: "弗朗西斯·培根", hant: "法蘭西斯·培根", es: "Francis Bacon" },
  },
];
