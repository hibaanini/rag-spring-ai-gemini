
export interface Document {
  id: string;
  name: string;
  content: string;
  type: string;
  size: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

export enum FileType {
  TXT = '.txt',
  MD = '.md',
  PDF = '.pdf'
}
