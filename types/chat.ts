import { Message } from "./models";
import { BaseState } from "./auth";

export interface ChatState extends BaseState {
  messages: Message[];
  taskTitles: string[];
}

export interface ChatOperations {
  sendMessage: (body: string, taskTitle: string | null) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
}

export type UseChatReturn = ChatState & ChatOperations;
