/**
 * Icon catalog: the ONLY keys the LLM may pick (FR-10, FR-54, D8).
 *
 * `glyph` is a temporary emoji placeholder so screens render today.
 * TODO(team): replace with the licensed set (ARASAAC is CC BY-NC-SA — confirm terms first, report §6.1.4)
 * by adding assets under assets/icons/<key>.png and mapping them in src/components/AppIcon.tsx.
 * Keys must stay stable: they are stored in the database.
 */

export interface IconDef {
  key: string;
  vi: string; // meaning shown to the LLM and used as accessibilityLabel
  group: IconGroup;
  keywords: string[]; // extra Vietnamese search terms (no diacritics needed, search normalizes)
  glyph: string;
}

export type IconGroup =
  | 'hygiene'
  | 'food'
  | 'clothes'
  | 'school'
  | 'health'
  | 'transport'
  | 'feelings'
  | 'body'
  | 'places'
  | 'objects'
  | 'actions'
  | 'people';

export const ICON_GROUP_VI: Record<IconGroup, string> = {
  hygiene: 'Vệ sinh',
  food: 'Ăn uống',
  clothes: 'Quần áo',
  school: 'Trường học',
  health: 'Y tế',
  transport: 'Đi lại',
  feelings: 'Cảm xúc',
  body: 'Cơ thể',
  places: 'Nơi chốn',
  objects: 'Đồ vật',
  actions: 'Hành động',
  people: 'Người',
};

const I = (
  key: string,
  vi: string,
  group: IconGroup,
  glyph: string,
  keywords: string[] = [],
): IconDef => ({
  key,
  vi,
  group,
  glyph,
  keywords,
});

export const ICONS: readonly IconDef[] = [
  I('placeholder', 'hình trung tính', 'objects', '⬜'),
  // hygiene
  I('toothbrush', 'bàn chải đánh răng', 'hygiene', '🪥', ['ban chai']),
  I('toothpaste', 'kem đánh răng', 'hygiene', '🧴', ['kem']),
  I('brush_teeth', 'đánh răng', 'hygiene', '🦷', ['chai rang']),
  I('rinse_mouth', 'súc miệng', 'hygiene', '💧', ['suc mieng']),
  I('wash_hands', 'rửa tay', 'hygiene', '🧼', ['xa phong']),
  I('wash_face', 'rửa mặt', 'hygiene', '🚿'),
  I('bath', 'tắm', 'hygiene', '🛁'),
  I('toilet', 'đi vệ sinh', 'hygiene', '🚽', ['nha ve sinh']),
  I('towel', 'khăn tắm', 'hygiene', '🧻', ['lau']),
  I('comb_hair', 'chải tóc', 'hygiene', '💇'),
  // food
  I('breakfast', 'ăn sáng', 'food', '🍳'),
  I('lunch', 'ăn trưa', 'food', '🍱'),
  I('dinner', 'ăn tối', 'food', '🍲', ['com']),
  I('snack', 'ăn nhẹ', 'food', '🍎', ['trai cay']),
  I('drink_water', 'uống nước', 'food', '🥛'),
  I('cup', 'cốc', 'food', '🥤', ['ly']),
  I('spoon', 'thìa', 'food', '🥄', ['muong']),
  // clothes
  I('shirt', 'áo', 'clothes', '👕'),
  I('pants', 'quần', 'clothes', '👖'),
  I('shoes', 'giày', 'clothes', '👟', ['dep']),
  I('socks', 'tất', 'clothes', '🧦', ['vo']),
  I('backpack', 'cặp sách', 'clothes', '🎒', ['ba lo']),
  I('pajamas', 'đồ ngủ', 'clothes', '🩳'),
  // school
  I('school', 'trường học', 'school', '🏫', ['lop']),
  I('teacher', 'cô giáo', 'school', '👩‍🏫', ['thay giao']),
  I('book', 'sách', 'school', '📖', ['doc sach', 'truyen']),
  I('pencil', 'bút chì', 'school', '✏️', ['viet', 've']),
  I('draw', 'vẽ tranh', 'school', '🎨', ['to mau']),
  I('line_up', 'xếp hàng', 'school', '🚶', ['doi luot']),
  // health
  I('doctor', 'bác sĩ', 'health', '🧑‍⚕️'),
  I('dentist', 'nha sĩ', 'health', '🦷', ['kham rang']),
  I('dental_chair', 'ghế khám răng', 'health', '💺'),
  I('hospital', 'bệnh viện', 'health', '🏥', ['phong kham']),
  I('haircut', 'cắt tóc', 'health', '✂️', ['tiem toc']),
  // transport
  I('car', 'ô tô', 'transport', '🚗', ['xe hoi']),
  I('motorbike', 'xe máy', 'transport', '🛵'),
  I('bus', 'xe buýt', 'transport', '🚌'),
  I('walk', 'đi bộ', 'transport', '🚶'),
  // feelings
  I('happy', 'vui', 'feelings', '😊'),
  I('sad', 'buồn', 'feelings', '😢'),
  I('angry', 'giận', 'feelings', '😠'),
  I('scared', 'sợ', 'feelings', '😨'),
  I('calm', 'bình tĩnh', 'feelings', '😌', ['thu gian']),
  // body sensations
  I('too_loud', 'ồn quá', 'body', '🙉', ['tieng on']),
  I('tired', 'mệt', 'body', '🥱', ['buon ngu']),
  I('hungry', 'đói', 'body', '🍽️'),
  I('hurt', 'đau', 'body', '🤕'),
  I('unknown', 'không biết', 'feelings', '🤷', ['khong ro']),
  // places
  I('home', 'nhà', 'places', '🏠'),
  I('park', 'công viên', 'places', '🌳'),
  I('playground', 'sân chơi', 'places', '🛝'),
  I('supermarket', 'siêu thị', 'places', '🛒', ['cho']),
  I('bedroom', 'phòng ngủ', 'places', '🛏️', ['giuong']),
  // objects
  I('toy', 'đồ chơi', 'objects', '🧸'),
  I('tablet', 'máy tính bảng', 'objects', '📱', ['dien thoai']),
  I('tv', 'tivi', 'objects', '📺'),
  I('music', 'âm nhạc', 'objects', '🎵', ['hat']),
  I('clock', 'đồng hồ', 'objects', '⏰', ['gio']),
  I('trash', 'thùng rác', 'objects', '🗑️', ['don dep']),
  // actions
  I('sit', 'ngồi', 'actions', '🪑', ['ngoi yen']),
  I('run', 'chạy', 'actions', '🏃'),
  I('wait', 'chờ', 'actions', '⏳', ['doi']),
  I('sleep', 'ngủ', 'actions', '😴', ['di ngu']),
  I('play', 'chơi', 'actions', '🧩'),
  I('clean_up', 'dọn dẹp', 'actions', '🧹', ['cat do choi']),
  I('open_mouth', 'há miệng', 'actions', '😮'),
  I('listen', 'lắng nghe', 'actions', '👂', ['nghe']),
  I('breathe', 'hít thở', 'actions', '🌬️', ['tho']),
  I('bubbles', 'bong bóng', 'actions', '🫧', ['bong bong']),
  I('wave', 'vẫy tay', 'actions', '👋', ['chao']),
  // people
  I('mom', 'mẹ', 'people', '👩'),
  I('dad', 'bố', 'people', '👨', ['ba']),
  I('grandparent', 'ông bà', 'people', '👵'),
  I('friend', 'bạn', 'people', '🧒', ['ban be']),
  I('adult_helps', 'người lớn giúp', 'people', '🤝', ['giup do']),
];

export const ICON_KEYS = ICONS.map((i) => i.key) as [string, ...string[]];
const BY_KEY = new Map(ICONS.map((i) => [i.key, i]));

export function getIcon(key: string): IconDef {
  return BY_KEY.get(key) ?? BY_KEY.get('placeholder')!;
}

export function isIconKey(key: unknown): key is string {
  return typeof key === 'string' && BY_KEY.has(key);
}

/** Remove Vietnamese diacritics so "ban chai" matches "bàn chải". */
export function foldVi(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function searchIcons(query: string, limit = 40): IconDef[] {
  const q = foldVi(query);
  if (!q) return ICONS.filter((i) => i.key !== 'placeholder').slice(0, limit);
  return ICONS.filter(
    (i) =>
      i.key !== 'placeholder' && [i.vi, i.key, ...i.keywords].some((t) => foldVi(t).includes(q)),
  ).slice(0, limit);
}

/** Lines sent to the LLM: "key: nghĩa", grouped (03 §3.3). */
export function iconPromptLines(): string {
  const groups = new Map<IconGroup, string[]>();
  for (const i of ICONS) {
    if (i.key === 'placeholder') continue;
    const arr = groups.get(i.group) ?? [];
    arr.push(`${i.key}: ${i.vi}`);
    groups.set(i.group, arr);
  }
  return [...groups.entries()]
    .map(([g, lines]) => `# ${ICON_GROUP_VI[g]}\n${lines.join('\n')}`)
    .join('\n');
}
