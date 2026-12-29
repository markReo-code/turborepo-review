import Link from "next/link";
import React from "react";
import UserMenu from "./userMenu";

const Header = () => {
  return (
    <header className="w-full bg-white shadow-md">
      <div className="w-full max-w-[1200px] mx-auto  flex items-center justify-between py-3 px-4 md:px-6">
        <div className="">
          <Link
            href="/"
            className="text-[20] font-bold inline-flex items-center justify-center leading-none"
          >
            ロゴダミー
          </Link>
        </div>
        <div className="">
          <UserMenu />
        </div>
      </div>
    </header>
  );
};

export default Header;
