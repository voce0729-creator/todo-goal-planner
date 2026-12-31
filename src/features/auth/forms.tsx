"use client";

import Link from "next/link";
import { useState } from "react";
import { loadPage } from "@/lib/load-page";
import { authClient } from "./auth-client";
import { AuthForm } from "./auth-form";

export function LoginForm() {
  return (
    <AuthForm
      title="로그인"
      fields={["email", "password"]}
      submitLabel="로그인"
      onSubmit={(values) => authClient.signIn.email(values)}
      onSuccess={() => loadPage("/")}
      footer={
        <>
          <Link href="/signup">회원가입</Link>
          <Link href="/reset-password">비밀번호 찾기</Link>
        </>
      }
    />
  );
}

export function SignUpForm() {
  return (
    <AuthForm
      title="회원가입"
      fields={["name", "email", "newPassword"]}
      submitLabel="가입하기"
      onSubmit={({ name, email, newPassword }) => authClient.signUp.email({ name, email, password: newPassword })}
      onSuccess={() => loadPage("/")}
      footer={<Link href="/login">이미 계정이 있어요</Link>}
    />
  );
}

export function RequestResetForm() {
  const [sent, setSent] = useState(false);
  if (sent) {
    return <p role="status">가입된 이메일이라면 재설정 링크를 보냈습니다. 메일함을 확인해 주세요.</p>;
  }
  return (
    <AuthForm
      title="비밀번호 찾기"
      fields={["email"]}
      submitLabel="재설정 링크 받기"
      onSubmit={({ email }) => authClient.requestPasswordReset({ email, redirectTo: "/reset-password" })}
      onSuccess={() => setSent(true)}
      footer={<Link href="/login">로그인으로 돌아가기</Link>}
    />
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  return (
    <AuthForm
      title="새 비밀번호 설정"
      fields={["newPassword"]}
      submitLabel="비밀번호 변경"
      onSubmit={({ newPassword }) => authClient.resetPassword({ newPassword, token })}
      onSuccess={() => loadPage("/login")}
      footer={<Link href="/reset-password">링크 다시 받기</Link>}
    />
  );
}
