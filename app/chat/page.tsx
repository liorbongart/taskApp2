"use client";

import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { ClipboardList, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useChat } from "@/hooks/useChat";
import { cn } from "@/lib/utils";

// Stands for "no task" in the drop-down, whose values can't be empty.
// The other values are positions in the list of titles.
const NO_TASK = "none";

export default function Chat() {
  const { session } = useAuth();
  const { messages, taskTitles, isLoading, error, sendMessage, deleteMessage } =
    useChat();
  const { toast } = useToast();
  const [body, setBody] = useState("");
  const [selectedTask, setSelectedTask] = useState(NO_TASK);
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // Scroll to the newest message
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || sending) return;

    try {
      setSending(true);
      await sendMessage(
        body.trim(),
        selectedTask === NO_TASK ? null : taskTitles[Number(selectedTask)]
      );
      setBody("");
      setSelectedTask(NO_TASK);
    } catch (error: any) {
      toast({
        title: "❌ Message Not Sent",
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (messageId: string) => {
    try {
      await deleteMessage(messageId);
    } catch (error: any) {
      toast({
        title: "❌ Delete Failed",
        description: error.message || "Failed to delete message",
        variant: "destructive",
      });
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold">Team Chat</h1>
      <p className="text-sm text-gray-500 mb-4">
        Everyone with an account can read this chat.
      </p>
      <div
        ref={listRef}
        className="border rounded-md p-4 h-96 overflow-y-auto space-y-4"
      >
        {error && <p className="text-sm text-gray-700">{error}</p>}
        {!error && messages.length === 0 && (
          <p className="text-gray-500">
            {isLoading ? "Loading..." : "No messages yet. Say hello!"}
          </p>
        )}
        {messages.map((message) => {
          const isOwn = message.user_id === session?.user.id;
          return (
            <div
              key={message.message_id}
              className={cn(
                "max-w-[80%] w-fit rounded-md p-3",
                isOwn ? "ml-auto bg-blue-100" : "bg-gray-100"
              )}
            >
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span className="font-semibold">
                  {isOwn ? "You" : message.author_name}
                </span>
                <span>{format(new Date(message.created_at), "MMM d, p")}</span>
                {isOwn && (
                  <button
                    type="button"
                    aria-label="Delete message"
                    onClick={() => handleDelete(message.message_id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
              {message.task_title && (
                <Badge variant="secondary" className="mt-1">
                  <ClipboardList className="mr-1 h-3 w-3 shrink-0" />
                  {message.task_title}
                </Badge>
              )}
              <p className="text-sm whitespace-pre-wrap break-words">
                {message.body}
              </p>
            </div>
          );
        })}
      </div>
      <form onSubmit={handleSubmit} className="space-y-2 mt-4">
        <Select value={selectedTask} onValueChange={setSelectedTask}>
          <SelectTrigger className="w-full" aria-label="Task to discuss">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_TASK}>No task</SelectItem>
            {taskTitles.map((title, index) => (
              <SelectItem key={title} value={String(index)}>
                {title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex space-x-2">
          <Input
            aria-label="Message"
            placeholder="Write a message"
            value={body}
            maxLength={1000}
            onChange={(e) => setBody(e.target.value)}
          />
          <Button type="submit" disabled={sending || !body.trim()}>
            <Send className="mr-2 h-4 w-4" />
            Send
          </Button>
        </div>
      </form>
    </div>
  );
}
