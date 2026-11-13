// Text-to-Speech 工具

class TTSManager {
  private synth: SpeechSynthesis | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private englishVoice: SpeechSynthesisVoice | null = null;
  
  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      
      // 某些浏览器需要等待voices加载
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }
  
  private loadVoices() {
    if (!this.synth) return;
    
    this.voices = this.synth.getVoices();
    
    // 优先选择英语（美式或英式）声音
    this.englishVoice = this.voices.find(voice => 
      voice.lang.startsWith('en-') && voice.name.includes('Female')
    ) || this.voices.find(voice => 
      voice.lang.startsWith('en-US')
    ) || this.voices.find(voice => 
      voice.lang.startsWith('en-')
    ) || this.voices[0];
  }
  
  speak(text: string, options: {
    rate?: number;
    pitch?: number;
    volume?: number;
    onEnd?: () => void;
  } = {}) {
    if (!this.synth) {
      console.warn('Speech synthesis not supported');
      return;
    }
    
    // 取消当前正在播放的语音
    this.synth.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    if (this.englishVoice) {
      utterance.voice = this.englishVoice;
    }
    
    utterance.lang = 'en-US';
    utterance.rate = options.rate ?? 0.9; // 稍慢一点，适合学习
    utterance.pitch = options.pitch ?? 1;
    utterance.volume = options.volume ?? 1;
    
    if (options.onEnd) {
      utterance.onend = options.onEnd;
    }
    
    this.synth.speak(utterance);
  }
  
  speakWord(word: string) {
    // 单词发音，语速更慢
    this.speak(word, { rate: 0.7 });
  }
  
  speakSentence(sentence: string) {
    // 句子发音，正常语速
    this.speak(sentence, { rate: 0.85 });
  }
  
  stop() {
    if (this.synth) {
      this.synth.cancel();
    }
  }
  
  isSupported(): boolean {
    return this.synth !== null;
  }
}

export const tts = new TTSManager();
