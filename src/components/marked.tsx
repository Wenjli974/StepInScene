/** 英文里 *星号* 包住的部分高亮显示 */
export function marked(text: string) {
  return text
    .split('*')
    .map((part, index) => (index % 2 === 1 ? <mark key={index}>{part}</mark> : part));
}
