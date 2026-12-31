import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">페이지를 찾을 수 없습니다</h1>
      <Link className="mt-4 inline-block text-sm text-teal-800 underline" href="/">
        대시보드로 돌아가기
      </Link>
    </main>
  );
}
