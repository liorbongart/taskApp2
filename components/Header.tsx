import Link from "next/link";
import { MessageCircle, UserCircle } from "lucide-react";

const Header = () => {
  return (
    <header className="bg-transparent text-white">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <Link href={"/"} className="text-xl font-bold">
          Task App
        </Link>

        <div className="flex items-center space-x-4">
          <Link href="/chat" aria-label="Team chat">
            <MessageCircle className="w-6 h-6" />
          </Link>
          <Link href="/profile">
            <UserCircle className="w-6 h-6" />
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Header;
