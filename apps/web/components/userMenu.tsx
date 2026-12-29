"use client";

import React, { useEffect, useState } from "react";

import { auth } from "@/lib/firebase/client";
import { onAuthStateChanged, User } from "firebase/auth";
import { Button } from "./ui/button";
import Link from "next/link";

const UserMenu = () => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      //   const user = auth.currentUser;
      // if (firebaseUser) {
      //   console.log("ログイン中です。");
      // } else {
      //   console.log("ログインしていないです。");
      // }
    });
    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <>
      {user ? (
        <Button type="button" onClick={() => auth.signOut()}>
          ログアウトする
        </Button>
      ) : (
        <Link
          href="/login"
          className="inline-flex items-center justify-center h-[38px] text-sm font-semibold leading-none  px-4  py-3 md:px-5  border border-base rounded-[8px] hover:bg-base/5 hover:shadow-sm transition duration-200"
        >
          ログイン
        </Link>
      )}
    </>
  );
};

export default UserMenu;
