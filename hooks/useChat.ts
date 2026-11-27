import { useState, useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { Message } from "@/types/models";
import { UseChatReturn } from "@/types/chat";

const MESSAGES_SHOWN = 100;

// Combine two lists of messages: each message once, oldest first.
function mergeMessages(current: Message[], added: Message[]): Message[] {
  const byId = new Map(
    [...current, ...added].map((message) => [message.message_id, message])
  );
  return Array.from(byId.values()).sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
  );
}

export function useChat(): UseChatReturn {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );

  const [messages, setMessages] = useState<Message[]>([]);
  const [taskTitles, setTaskTitles] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const removeFromList = (messageId: string) =>
    setMessages((prev) => prev.filter((m) => m.message_id !== messageId));

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(MESSAGES_SHOWN);

    if (error) {
      console.error("Error fetching messages:", error);
      setError(error.message);
    } else {
      setMessages((prev) => mergeMessages(prev, data || []));
      setError(null);
    }
    setIsLoading(false);
  };

  // Fetch the titles of the user's own tasks (for the task drop-down).
  // Row Level Security limits this to the user's own tasks.
  const fetchTaskTitles = async () => {
    const { data, error } = await supabase
      .from("tasks")
      .select("title")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching task titles:", error);
      return;
    }
    const titles = (data || [])
      .map((row) => (row.title as string).slice(0, 200))
      .filter((title) => title !== "");
    setTaskTitles(Array.from(new Set(titles)));
  };

  // Load the chat, then listen for new and deleted messages
  useEffect(() => {
    let active = true;
    // The random part keeps two open chat pages from sharing a channel.
    const channel = supabase.channel(`chat-${Math.random()}`);

    const start = async () => {
      fetchMessages();
      fetchTaskTitles();

      // Realtime applies Row Level Security, so it needs the login token.
      await supabase.realtime.setAuth();
      if (!active) return;

      channel
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages" },
          (payload) =>
            setMessages((prev) => mergeMessages(prev, [payload.new as Message]))
        )
        .on(
          "postgres_changes",
          { event: "DELETE", schema: "public", table: "messages" },
          (payload) => removeFromList(payload.old.message_id)
        )
        .subscribe((status) => {
          // Catch up on messages sent while connecting.
          if (status === "SUBSCRIBED") fetchMessages();
        });
    };

    start();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const sendMessage = async (body: string, taskTitle: string | null) => {
    // The database fills in who sent it and when.
    const { data, error } = await supabase
      .from("messages")
      .insert({ body, task_title: taskTitle })
      .select()
      .single();

    if (error) {
      console.error("Error sending message:", error);
      throw error;
    }
    setMessages((prev) => mergeMessages(prev, [data]));
  };

  const deleteMessage = async (messageId: string) => {
    const { error } = await supabase
      .from("messages")
      .delete()
      .eq("message_id", messageId);

    if (error) {
      console.error("Error deleting message:", error);
      throw error;
    }
    removeFromList(messageId);
  };

  return {
    // State
    messages,
    taskTitles,
    isLoading,
    error,

    // Operations
    sendMessage,
    deleteMessage,
  };
}
