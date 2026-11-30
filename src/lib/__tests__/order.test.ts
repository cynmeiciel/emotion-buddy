import { moveItem } from '../order';

describe('moveItem', () => {
  const l = ['a', 'b', 'c', 'd'];
  it('moves down and up', () => {
    expect(moveItem(l, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(l, 3, 1)).toEqual(['a', 'd', 'b', 'c']);
  });
  it('ignores moves past either end (Lên on the first row, Xuống on the last)', () => {
    expect(moveItem(l, 0, -1)).toEqual(l);
    expect(moveItem(l, 3, 4)).toEqual(l);
  });
  it('never mutates the input', () => {
    moveItem(l, 0, 3);
    expect(l).toEqual(['a', 'b', 'c', 'd']);
  });
});
