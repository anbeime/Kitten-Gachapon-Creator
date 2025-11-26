export interface HistoryItem {
  id: string;
  timestamp: number;
  prompt: string;
  imageUrl?: string;
  videoUrl?: string;
  status: 'generating_prompt' | 'ready_for_image' | 'generating_image' | 'ready_for_video' | 'generating_video' | 'complete' | 'failed';
  error?: string;
}

export enum GeneratorStep {
  IDLE = 'IDLE',
  PROMPT = 'PROMPT',
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
}