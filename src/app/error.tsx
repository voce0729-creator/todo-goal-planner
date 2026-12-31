"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">화면을 불러오지 못했습니다</h1>
      <button className="btn mt-4" onClick={reset}>
        다시 시도
      </button>
    </main>
  );
}
