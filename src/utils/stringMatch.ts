// 字符串匹配工具 - 用于检查用户输入是否正确

/**
 * 计算两个字符串的 Levenshtein 距离
 */
export function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,     // 删除
          dp[i][j - 1] + 1,     // 插入
          dp[i - 1][j - 1] + 1  // 替换
        );
      }
    }
  }
  
  return dp[m][n];
}

/**
 * 计算字符串相似度 (0-1)
 */
export function similarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  if (s1 === s2) return 1;
  
  const maxLen = Math.max(s1.length, s2.length);
  if (maxLen === 0) return 1;
  
  const distance = levenshteinDistance(s1, s2);
  return 1 - distance / maxLen;
}

/**
 * 检查用户答案是否正确
 */
export function checkAnswer(
  userAnswer: string, 
  correctAnswer: string, 
  acceptableAnswers: string[] = []
): { isCorrect: boolean; similarity: number } {
  const normalized = userAnswer.toLowerCase().trim();
  const correct = correctAnswer.toLowerCase().trim();
  
  // 完全匹配
  if (normalized === correct) {
    return { isCorrect: true, similarity: 1 };
  }
  
  // 检查可接受的答案变体
  for (const acceptable of acceptableAnswers) {
    if (normalized === acceptable.toLowerCase().trim()) {
      return { isCorrect: true, similarity: 1 };
    }
  }
  
  // 计算相似度
  const sim = similarity(normalized, correct);
  
  // 相似度超过0.8视为正确（允许小拼写错误）
  return { 
    isCorrect: sim >= 0.8, 
    similarity: sim 
  };
}

/**
 * 检查填空答案
 */
export function checkFillBlank(userAnswer: string, correctAnswer: string): {
  isCorrect: boolean;
  feedback: string;
} {
  const result = checkAnswer(userAnswer, correctAnswer);
  
  if (result.isCorrect) {
    if (result.similarity === 1) {
      return { isCorrect: true, feedback: 'Perfect! 🎉' };
    } else {
      return { isCorrect: true, feedback: `Close enough! The exact spelling is "${correctAnswer}"` };
    }
  }
  
  if (result.similarity >= 0.5) {
    return { isCorrect: false, feedback: "Almost there! Try again." };
  }
  
  return { isCorrect: false, feedback: "Not quite right. Check the hint!" };
}
