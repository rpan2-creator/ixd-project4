import { Btn } from "@/components/ui";
export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center text-center">
      <div className="font-display text-7xl">404</div>
      <p className="mt-3 text-muted">没有找到这个页面 —— 可能是案例已被车主删除。</p>
      <div className="mt-6"><Btn href="/">回到发现页</Btn></div>
    </div>
  );
}
