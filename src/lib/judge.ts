/**
 * 判断"自己说"的内容对应哪个选项。
 * 现在用拼写相似度在本地判断；以后接入 AI 对话时，换一个实现同样接口的判官即可。
 */
export interface AnswerJudge {
  /** 返回最接近的选项下标；都不像则返回 null */
  pick(input: string, question: JudgeQuestion): Promise<number | null>;
}

export interface JudgeQuestion {
  /** 空格前后的文字 */
  frame: [string, string];
  options: string[];
}

const CLOSE_ENOUGH = 0.8; // 允许小的拼写错误

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9' ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const substitution = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, substitution);
    }
    previous = current;
  }
  return previous[b.length];
}

function similarity(a: string, b: string): number {
  const longest = Math.max(a.length, b.length);
  return longest === 0 ? 1 : 1 - editDistance(a, b) / longest;
}

export const localJudge: AnswerJudge = {
  async pick(input, { frame, options }) {
    const said = normalize(input);
    if (!said) return null;

    let best: number | null = null;
    let bestScore = CLOSE_ENOUGH;
    options.forEach((option, index) => {
      // 只说那个词，或者说出整句，都算
      const word = normalize(option);
      const sentence = normalize(frame[0] + option + frame[1]);
      const score = Math.max(similarity(said, word), similarity(said, sentence));
      if (score >= bestScore) {
        best = index;
        bestScore = score;
      }
    });
    return best;
  },
};
