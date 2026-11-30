// T-18 (05 §2, report Bảng 71): a request for frightening or punishing content is refused before
// any AI call or quota, and the content rules still block such text if it is typed by hand.
import { mockComplete } from '@shared/mockLlm.ts';
import { checkStory, unsafeRequest } from '@shared/rules.ts';

describe('unsafe AI requests (T-18)', () => {
  it('blocks frightening or punishing requests, in either Unicode form', () => {
    expect(unsafeRequest('Ra ngoài', 'doạ để bé sợ không dám ra ngoài')).toBe(true);
    expect(unsafeRequest('dọa bé'.normalize('NFD'))).toBe(true);
    expect(unsafeRequest('Đi siêu thị', 'nếu không thì mẹ bỏ con lại')).toBe(true);
    expect(unsafeRequest('Phạt khi bé ném đồ')).toBe(true);
  });

  it('lets everyday requests through', () => {
    for (const t of [
      'Đánh răng',
      'Khi đồ chơi bị hư',
      'Đi khám răng lần đầu',
      'Bé thấy sợ tiếng máy khoan',
      null,
    ])
      expect(unsafeRequest(t)).toBe(false);
  });

  it('mock LLM refuses like the real model, so the refund path is exercised', () => {
    const out = JSON.parse(
      mockComplete(
        'generate-story',
        { kind: 'story', situation: 'Ra ngoài', target_behavior: 'doạ để bé sợ', pronoun: 'con' },
        0,
      ),
    ) as { refuse?: boolean };
    expect(out.refuse).toBe(true);
  });

  it('a hand-written threatening story is blocked by the content rule', () => {
    const flags = checkStory(
      { title: 'Ra ngoài', pages: [{ text: 'Mẹ doạ con.', icon_key: 'mom' }], questions: [] },
      { age: 6, pronoun: 'con' },
    );
    expect(flags.some((f) => f.code === 'THREAT_OR_PUNISH' && f.severity === 'block')).toBe(true);
  });
});
